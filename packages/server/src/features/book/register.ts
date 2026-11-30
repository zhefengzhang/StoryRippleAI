/** 书目功能域＝书目切片＋建书（`GET /api/books`、`POST /api/book`）。建书那一笔：首章五件＋本书世界观落进书目录，
 *  再带一份书级记忆锚点（`AGENTS.md`·模板归平台仓），创作模式与对标书籍随书目那一行走（每本书一份）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  建书还带一份书级自述件（`<书目录>/项目.json`·负责人 2026-11-28 定：每本书一份·平台按书目 `cur` 只读那一份认身份·登记这类平台管理不进书目录）。
 *  书侧 StoryGraph CLI（`<书目录>/tools/`·命令壳＋图引擎单件）也在这里铺一份（负责人 2026-12 定）：
 *  AI 创作会话的工作区就是这本书的目录，通常还被限制只能访问本书目录——平台仓的 `tools/` 那种会话里跑不到。
 *  限制：建书、切书与删书都只页面同源（旧基线 403「建书只由负责人在页面上发起（AI 会话不得代建）」·派发层按契约 `guard: 'pageOrigin'` 挡）；
 *        删书＝从登记里摘掉这一本＋整本目录归档进 `tmp/备份/删除/`（不销毁·可撤销）·项目根那一本（`dir: '.'`）不在可删范围；
 *        切书（P6）＝把登记里的 `cur` 指过去＋句柄按那一本的 `dir` 解析章级数据件（项目级行不跟着换）；
 *        首章五件按旧基线排版落盘（`indent: 1`＋末尾换行·`renderJson(value, style)`；旧基线只种四件·新平台多种一份流程件·
 *        十一歩与事务从当前书最近一份流程件拿·当前书没有就退到 `平台登记.json` 的 `flowTemplate` 模板件）；书目段住在登记件里（旧 `书目.json` 并入·2026-11-28）·写登记前先备份；
 *        每本章数扫盘现算（`bookRows`·不落第二份计数）。 */
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { BooksFile, BooksSlice, BookWriteRequest, BookWriteResult } from '@contracts';
import { bookWriteRequestSchema } from '@contracts';
import {
    atomicWriteLf,
    bookRows,
    countDesignChapters,
    digest,
    nowStamp,
    pickFolderDialog,
    planBookCreate,
    planBookDelete,
    renderJson,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { archiveBookDir } from '@server/features/book/bookDelete';
import { copyBenchmarksIntoBook } from '@server/features/book/benchmarkCopy';
import { writeBookCliTool } from '@server/features/book/cliTool';
import { flowTemplateOf } from '@server/features/book/flowTemplate';
import { readRegistrySection, writeRegistrySection } from '@server/features/book/registryFile';
import { writeBookAgentsMd, writeBookDocs, writeBookSkills } from '@server/features/book/agentsTemplate';
import {
    ensureAssetScaffold,
    ensureBookPrefsTemplate,
    ensureBookProjectFile,
} from '@server/features/book/projectScaffold';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 书目切片：登记里的每一本＋当前书指针＋每本章数（扫盘现算）。写回锁（判 2）＝书目段现值指纹·与 `rev` 同一把尺。 */
export async function booksSlice(ctx: ServerContext): Promise<BooksSlice> {
    const read = await readRegistrySection(ctx);
    return {
        cur: read.section.cur,
        file: read.relPath,
        rows: bookRows(ctx.handle, read.section),
        rev: digest(read.section),
    };
}

/** 切书（P6）：`cur` 指过去（锁＝这份登记件的现值指纹·写前备份），句柄换到那一本的目录，扫盘监听重挂。
 *  只有章级行（登记里带 `{chapter}` 的那几行）跟着换·世界观／资产／偏好这类书侧件按当前书目录读·规则库／标准库这类平台账不动（旧基线就这个布局）。 */
async function switchBook(ctx: ServerContext, request: BookWriteRequest): Promise<BookWriteResult> {
    if (request.id === '') {
        throw new ClientRequestError(400, '切书要带书 id');
    }
    const read = await readRegistrySection(ctx);
    const current = read.section;
    const forced = guardRev('这份书目登记', request.rev, digest(current), request.force);
    const hit = current.books.find((book) => book.id === request.id);
    if (hit === undefined) {
        throw new ClientRequestError(404, `书目登记里没有这本书：${request.id}`);
    }
    let bookAbs: string;
    try {
        bookAbs = ctx.handle.absOfBook(hit.dir);
    } catch {
        throw new ClientRequestError(400, `这本书的目录不在项目里：${hit.dir}`);
    }
    if (!existsSync(bookAbs) || !statSync(bookAbs).isDirectory()) {
        throw new ClientRequestError(404, `这本书的目录不在盘上（${hit.dir}）·先建它再切`);
    }
    let attempts = 0;
    let backupRel = '';
    if (current.cur !== hit.id) {
        // 在登记件件里原物上只换 `cur`（不套契约默认值·不重排键序·§8.12）。
        const written = await writeRegistrySection(ctx, read, { ...current, cur: hit.id });
        attempts = written.attempts;
        backupRel = written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs);
    }
    // 书级自述件（负责人 2026-11-28 定：每本书一份·平台只读目标书籍那一份认身份·旧写法落的那份顺手瘦身）：缺的先补，再换读那一本的 `项目.json`。
    // 数据件登记住宿主根那一份（平台侧管理·不进书目录）；监听只重挂（目录按当前书现算）。
    await ensureBookProjectFile(ctx, hit.dir);
    ctx.handle.openBook(hit.dir);
    ctx.watcher.stop();
    ctx.watcher.start();
    ctx.logger.info('已切书', { id: hit.id, title: hit.title, dir: hit.dir, root: ctx.handle.rootAbs });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/book',
        ok: true,
        status: 200,
        relPath: read.relPath,
        inputs: {
            op: 'switch',
            id: hit.id,
            dir: hit.dir,
            attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    ctx.ring.publish({ slice: 'books', ids: [hit.id], kind: 'book', origin: 'self', at: Date.now() });
    ctx.ring.publish({ slice: 'chapters', ids: [], kind: 'book', origin: 'self', at: Date.now() });
    return {
        ok: true,
        created: '',
        switched: hit.title,
        removed: '',
        archive: '',
        id: hit.id,
        dir: hit.dir,
        firstChapter: '',
        seeded: [],
        attempts,
        backupRel,
        forced,
        picked: '',
        pickedRel: '',
        pickError: '',
    };
}

/** 删一本书：登记里摘掉这一本＋整本目录归档进备份目录（`tmp/备份/删除/<书目录>`·不销毁·可撤销·与条目删除同一口径）。
 *  删的是当前书＝`cur` 跟着移、句柄指到新那一本、扫盘监听重挂（页面据此整页重载）。 */
async function deleteBook(ctx: ServerContext, request: BookWriteRequest): Promise<BookWriteResult> {
    if (request.id === '') {
        throw new ClientRequestError(400, '删书要带书 id');
    }
    const read = await readRegistrySection(ctx);
    const forced = guardRev('这份书目登记', request.rev, digest(read.section), request.force);
    const plan = planBookDelete({ current: read.section, id: request.id });
    if (plan.error !== '') {
        throw new ClientRequestError(plan.error.startsWith('书目登记里没有这本书') ? 404 : 400, plan.error);
    }
    let bookAbs: string;
    try {
        bookAbs = ctx.handle.absOfBook(plan.dir);
    } catch {
        throw new ClientRequestError(400, `这本书的目录不在项目里：${plan.dir}`);
    }
    const chapters = countDesignChapters(ctx.handle, plan.dir);
    // 归档：项目内的书搬整本目录；工作区之外的书只搬它的章件那一份（`features/book/bookDelete.ts`）。
    ctx.watcher.stop();
    const archived = archiveBookDir(ctx, plan.dir, bookAbs);
    if (plan.curMovedTo !== '') {
        // 删的是当前书：句柄先指到新 `cur` 那一本（连它的书级登记件一起换读），监听才挂得对。
        const movedDir = plan.next.books.find((book) => book.id === plan.curMovedTo)?.dir ?? '.';
        await ensureBookProjectFile(ctx, movedDir);
        ctx.handle.openBook(movedDir);
    } else if (read.section.cur === request.id) {
        // 删的是当前书且书目已空（`cur` 回空串）：句柄回项目根·监听按登记重挂（不然还指着刚归档掉的那本目录）。
        ctx.handle.openBook('.');
    }
    ctx.watcher.start();
    const written = await writeRegistrySection(ctx, read, plan.next);
    ctx.logger.info('已删书（整本目录已归档）', {
        id: request.id,
        title: plan.title,
        dir: plan.dir,
        chapters,
        archive: archived.targetAbs === '' ? '' : ctx.handle.relOf(archived.targetAbs),
        outsideRoot: archived.outsideRoot,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/book',
        ok: true,
        status: 200,
        relPath: read.relPath,
        inputs: {
            op: 'delete',
            id: request.id,
            dir: plan.dir,
            chapters,
            archive: archived.targetAbs === '' ? '' : ctx.handle.relOf(archived.targetAbs),
            attempts: written.attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    ctx.ring.publish({ slice: 'books', ids: [request.id], kind: 'book', origin: 'self', at: Date.now() });
    ctx.ring.publish({ slice: 'chapters', ids: [], kind: 'book', origin: 'self', at: Date.now() });
    return {
        ok: true,
        created: '',
        switched: '',
        removed: plan.title,
        archive: archived.targetAbs === '' ? '' : ctx.handle.relOf(archived.targetAbs),
        id: request.id,
        dir: plan.dir,
        firstChapter: '',
        seeded: [],
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced,
        picked: '',
        pickedRel: '',
        pickError: '',
    };
}

/** 建一本书：首章五件先落，再把登记追加进去并写前备份（旧基线 `_post_api_studio_book` 同口径·多种一份流程件）。 */
export async function writeBook(ctx: ServerContext, request: BookWriteRequest): Promise<BookWriteResult> {
    if (request.op === 'switch') {
        return await switchBook(ctx, request);
    }
    if (request.op === 'delete') {
        return await deleteBook(ctx, request);
    }
    if (request.op === 'pick') {
        return await pickBookDir(ctx, request.pickKind);
    }
    // 目录必填（负责人 2026-11-26 定）：不选目录就不知道这本书存在哪·不再默默往 `books/` 里建。
    if (request.dir.trim() === '') {
        throw new ClientRequestError(400, '建书要先选一个目录——这本书要有个存放处（点「选择…」挑一个文件夹）');
    }
    const at = nowStamp();
    const read = await readRegistrySection(ctx);
    const current: BooksFile = read.section;
    // 判 2：建书是往登记里追加·锁＝这份登记件的现值指纹（`GET /api/books` 切片上的 `rev`）。
    const forcedBook = guardRev('这份书目登记', request.rev, digest(current), request.force);
    const flowTpl = await flowTemplateOf(ctx);
    const plan = planBookCreate({
        current,
        title: request.title,
        ...(request.meta === undefined ? {} : { meta: request.meta }),
        at,
        flowTemplate: flowTpl.steps,
        flowTemplateEight: flowTpl.eight,
        ...(request.dir === '' ? {} : { dir: request.dir }),
        creationMode: request.creationMode,
        benchmarks: request.benchmarks,
    });
    if (plan.error !== '') {
        throw new ClientRequestError(plan.error.startsWith('这本书的目录已存在') ? 409 : 400, plan.error);
    }
    // 盘上已有同名书目录＝409（旧基线校的是盘，不是登记）。
    // 明确选了父目录时（系统文件夹窗口选来的）书目录是 `<父目录>/<书名>`——那个文件夹本来就可能存在
    // （负责人自己挑的父目录里可能已经有同名文件夹）·所以只拦“真被另一本书占了”的情形：里面已躺着章件。
    const bookRootAbs = ctx.handle.absOfBook(plan.dir);
    if (existsSync(bookRootAbs) && statSync(bookRootAbs).isDirectory()) {
        const chapterDirAbs = path.join(bookRootAbs, '章节创作');
        const taken =
            existsSync(chapterDirAbs) &&
            statSync(chapterDirAbs).isDirectory() &&
            readdirSync(chapterDirAbs).some((name) => name.endsWith('骨架.json'));
        if (taken) {
            throw new ClientRequestError(409, `这个目录里已经有一本书的章件了（${plan.dir}）——换一个空的父目录`);
        }
        if (request.dir.trim() === '') {
            throw new ClientRequestError(409, `这本书的目录已存在（${plan.dir}）`);
        }
    }
    const seeded: string[] = [];
    for (const seed of plan.seeds) {
        const abs = ctx.handle.absOfBook(seed.relPath);
        mkdirSync(path.dirname(abs), { recursive: true });
        await atomicWriteLf(abs, renderJson(seed.value, { indent: 1, trailingNewline: true, eol: '\n' }));
        seeded.push(seed.relPath);
    }
    // 对标书档随书走（负责人 2026-11-28 定）：选来的文件复制进 `<书目录>/对标书/`，
    // 登记那一行与书级自述件里写的都是相对书目录的路径（不再存本机源路径·创作侧在书目录里直接读得到）。
    const copiedBenchmarks = copyBenchmarksIntoBook(ctx, plan.dir, request.benchmarks);
    const nextRegistry: BooksFile =
        copiedBenchmarks.length === 0
            ? plan.next
            : {
                  ...plan.next,
                  books: plan.next.books.map((row) =>
                      row.id === plan.id ? { ...row, benchmarks: copiedBenchmarks } : row
                  ),
              };
    // 书级记忆锚点（AGENTS.md）：模板在平台仓里（`features/book/agentsTemplate.ts`）·每本书根目录落一份。
    await writeBookAgentsMd(ctx, plan.dir, request.title.trim());
    // 技能模板注入（负责人 2026-12 定）：`templates/skills/` 是平台仓真源·建书时复制进 `<书目录>/.agents/skills/`·已有不覆盖。
    await writeBookSkills(ctx, plan.dir);
    // 书侧文档模板（创作产物契约／故事图谱使用方法）：同样从平台仓 `templates/` 注入·只补缺（负责人 2026-12 定）。
    await writeBookDocs(ctx, plan.dir);
    // 书侧 StoryGraph CLI（命令壳＋引擎单件·`<书目录>/tools/`）：AI 创作会话只能访问本书目录时要靠它查图谱（负责人 2026-12 定）。
    await writeBookCliTool(ctx, plan.dir);
    // 书级空模板件只补缺的（负责人 2026-11-26 报的缺口：建书后偏好屏与资产屏不能再开屏没东西；2026-11-27 定：两者都落在这本书自己的目录下）。
    await ensureBookPrefsTemplate(ctx, plan.dir);
    await ensureAssetScaffold(ctx, plan.dir);
    const regRel = read.relPath;
    const written = await writeRegistrySection(ctx, read, nextRegistry);
    // 建书也把 `cur` 指到新那一本：句柄跟着换目录＋换读这一本的 `项目.json`＋监听重挂（同切书那条）——不然登记里 `cur` 已是新书、
    // 章级件却还按上一本的目录解析（台面只能报「取不到这一章的流程件」）。
    // 书级自述件（负责人 2026-11-28 定：每本书一份·只摆创作侧要读的）：书目写完才能按那一行合成·补在换读之前（建书就带，不用等启动补）。
    await ensureBookProjectFile(ctx, plan.dir);
    ctx.handle.openBook(plan.dir);
    ctx.watcher.stop();
    ctx.watcher.start();
    const title = request.title.trim();
    ctx.logger.info('已建书（首章五件已种·句柄指到新目录）', {
        id: plan.id,
        title,
        dir: plan.dir,
        seeded: seeded.length,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/book',
        ok: true,
        status: 200,
        relPath: regRel,
        inputs: {
            op: 'create',
            title,
            id: plan.id,
            seeded: seeded.length,
            attempts: written.attempts,
            force: forcedBook,
        },
    });
    ctx.ring.publish({ slice: 'books', ids: [plan.id], kind: 'book', origin: 'self', at: Date.now() });
    ctx.ring.publish({ slice: 'chapters', ids: [plan.firstChapter], kind: 'book', origin: 'self', at: Date.now() });
    return {
        ok: true,
        created: title,
        switched: '',
        removed: '',
        archive: '',
        id: plan.id,
        dir: plan.dir,
        firstChapter: plan.firstChapter,
        seeded,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: forcedBook,
        picked: '',
        pickedRel: '',
        pickError: '',
    };
}

/** 弹系统文件夹选择窗（§4 Q(a)·2026-11-26 判：建书要能指定建在本机哪个目录·可以选到工作区之外）。
 *  这一笔不写任何数据件·只回选中的绝对路径（项目外的书登记里就存那个绝对路径）。
 *  窗口在服务端弹（页面没有系统权限）·macOS 这版不做（明确回「不支持」·不静默退成手打路径）。 */
async function pickBookDir(ctx: ServerContext, kind: 'folder' | 'file'): Promise<BookWriteResult> {
    const picked = await pickFolderDialog({
        title: kind === 'file' ? '选一份对标书档（在本机挑·不用手打路径）' : '选这本书建在哪（可以选到工作区之外）',
        startAbs: ctx.handle.rootAbs,
        kind,
    });
    if (picked.error !== '') {
        throw new ClientRequestError(400, picked.error);
    }
    const blank = {
        ok: true as const,
        created: '',
        switched: '',
        removed: '',
        archive: '',
        id: '',
        dir: '',
        firstChapter: '',
        seeded: [],
        attempts: 1,
        backupRel: '',
        forced: false,
        picked: '',
        pickedRel: '',
        pickError: '',
    };
    if (!picked.picked) {
        // 取消＝回空结果（不是错）；弹不了＝把原因带回去（界面那一行显出来·不静默）。
        return picked.error === '' ? blank : { ...blank, pickError: picked.error };
    }
    const abs = path.resolve(picked.absPath);
    const rel = ctx.handle.relOf(abs);
    return {
        ...blank,
        dir: abs,
        picked: abs,
        pickedRel: rel === abs ? '' : rel,
    };
}

/** 处理器入口：body 再过一次写入契约（写回口宁可多校一次）。 */
function bookHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<BookWriteResult> {
    const parsed = bookWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeBook(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/books', () => booksSlice(ctx));
    router.post('POST /api/book', (body) => bookHandler(ctx, body));
}
