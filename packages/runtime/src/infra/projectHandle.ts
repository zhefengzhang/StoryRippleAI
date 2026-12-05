/** 项目句柄：`--project <小说项目根>` 在这一处解析，其余地方一律走句柄（§8.5·消 H10 的「ROOT 写死＋拼路径」）。
 *  使用时机：启动壳解析命令行 → `openProject()` → 句柄注入服务端与用例；写回白名单按同一张登记表放行。
 *  限制：缺 `平台登记.json`（宿主根的平台侧登记·旧名 `项目.json` 自动改名一次）或形状不合契约＝启动即抛错并给生成命令，不静默套内置默认（那是第二真相）；
 *        任何越出项目根（或当前书目录）的绝对路径＝抛错（白名单的底座）；句柄只读，不改调用方传进来的对象。
 *        登记件的住处（负责人 2026-11-29 定）：它住在**平台仓自己的根**（`novel-platform/平台登记.json`·不进创作内容目录），
 *        `--project` 就指那一处；书目按绝对目录登记，平台自己的账（事件／会话分区／会话请求／备份）落仓内 `tmp/` 下。 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
    bookProjectFileSchema,
    booksFileSchema,
    projectFileSchema,
    type BookProjectFile,
    type DataFileEntry,
    type DataFileKind,
    type ProjectFile,
} from '@contracts';

export const projectFileName = '平台登记.json';
/** 书级自述件的名字（每本书目录根那一份·`bookProjectFileSchema`）。
 *  两份不共名分（负责人 2026-11-28 补定）：`项目.json` 只指**书**的自述；
 *  平台侧那份登记叫 `平台登记.json`（住宿主根·创作侧不读），再叫 `项目.json` 会和书籍项目侧歧义。
 *  旧名迁移：宿主根只有 `项目.json`（旧写法）没有 `平台登记.json`＝启动时改名一次（内容同一份·不重写）。 */
export const bookProjectFileName = '项目.json';

/** 项目句柄类错误：缺登记件、形状不合契约、路径越界（消息里给生成命令）。 */
export class ProjectHandleError extends Error {
    public constructor(message: string) {
        super(message);
        this.name = 'ProjectHandleError';
    }
}

/** 一个小说项目的句柄：根目录＋登记件＋按登记取路径（其余地方不再拼路径）。
 *  多书（P6）＋书级自述（负责人 2026-11-28 定两道口径）：登记件里书目段的 `cur` 指到哪一本，
 *  平台就换读那一本自己的 `项目.json`（`<书目录>/项目.json`）——**只认身份与项目描述**；
 *  数据件登记（`dataFiles` 那张表＋`writeApi` 这类管理字段）是平台侧的事，只住在宿主根那一份里，
 *  不进书目录（负责人 2026-11-28 补定：创作侧不该在书的 `项目.json` 里读到平台管理信息）。
 *  两类登记行跟着书走：`file` 带 `{chapter}` 占位的章级行，与标了 `book: true` 的书级行（资产库·负责人 2026-11-27 定每本书一份）；
 *  平台级的行（书目、会话分区、会话队列这类跨书账）按宿主根解析，不跟着换。路径只在这一处按当前书拼，别处不得自己拼。 */
export interface ProjectHandle {
    /** 当前书的身份：换了书就是那一本自述里的 id／书名（没带自述＝回宿主登记那一对）。 */
    readonly id: string;
    readonly name: string;
    readonly rootAbs: string;
    /** 宿主登记件（数据件登记＝平台侧管理·不随切书换；书目段也在这一份里）。 */
    readonly file: ProjectFile;
    /** 重读登记件（书目段写回之后调·`features/book/registryFile.ts`）：`file` 与登记索引跟盘上走。 */
    reloadRegistry(): void;
    /** 当前书的自述（`<书目录>/项目.json`·`openBook` 换读）：没带这一份＝ null。 */
    readonly bookFile: BookProjectFile | null;
    /** 项目内相对路径 → 绝对路径（越出项目根且不在当前书目录里＝抛错）。 */
    absOf(rel: string): string;
    /** 书目录 → 绝对路径：项目内相对路径或项目外的绝对路径都行（书可以建在工作区之外·§4 Q(a)·2026-11-26 判）。 */
    absOfBook(rel: string): string;
    /** 绝对路径 → 项目内相对路径（项目内一律正斜杠；项目外回绝对路径本身·日志与留痕照旧看得懂）。 */
    relOf(absPath: string): string;
    entriesOf(kind: DataFileKind): readonly DataFileEntry[];
    /** 章名占位是 `{chapter}`（如 `第18章`／`序章`）·不带占位的 kinds 不传章名。 */
    dataFileOf(kind: DataFileKind, chapter?: string): string;
    /** 当前书目录内的相对路径 → 绝对路径（书级件：`资产库/<库>/<区>/<档>.json` 这种）。
     *  书建在库外时这一处就是那一本自己的边界；越出当前书目录＝抛错。 */
    bookFileOf(rel: string): string;
    /** 登记行落在哪个目录（绝对）：带 `{chapter}` 占位的行与标了 `book` 的书级行按当前书目录解析，其余按项目根。 */
    dataDirAbs(entry: DataFileEntry): string;
    /** 当前书在项目里的目录（`.`＝项目根本身·单书期就是这一种；可以是项目外的绝对路径）。 */
    bookDir(): string;
    /** 当前书目录的绝对路径（书建在库外时就是那个绝对目录）：书级单件（如 `世界观.json`）按这一处解析。 */
    bookDirAbs(): string;
    /** 把句柄指到另一本书（切书＝只改这一处·章级数据件的路径都跟着走）。
     *  只指目录不换登记件——切书要连那一本的 `项目.json` 一起换读走 `openBook`。 */
    useBook(dir: string): void;
    /** 切书＋换读那一本的自述（负责人 2026-11-28 定：平台只读目标书籍的 `项目.json`）：
     *  `<书目录>/项目.json` 在位＝过契约换上（id／name 就是那一本的）·回了有没有换上；
     *  不在位＝只指目录（自述回 null·下一句 `ensureBookProjectFile` 会补）。
     *  在位但不合契约＝抛错（不静默沿用上一本的·那是第二真相）。数据件登记不动（平台侧住在宿主那一份）。 */
    openBook(dir: string): boolean;
}

function toPosix(rel: string): string {
    return rel.split(path.sep).join('/');
}

function sameOrInside(candidate: string, base: string): boolean {
    const normalizedBase = base.toLowerCase().replace(/[\\/]+$/, '');
    const normalizedCandidate = candidate.toLowerCase();
    return normalizedCandidate === normalizedBase || normalizedCandidate.startsWith(normalizedBase + path.sep);
}

/** 登记件的迁移（负责人 2026-11-28 定：`书目.json` 与登记件功能定义重合·并入）：
 *  1) 书目段并入——旧件里 `books` 还是字符串（指 `可视化/数据/书目.json`）＝读那一份把 `cur`/`books` 并进登记件，
 *     旧件挪进 `<backup>/删除/` 归档（不销毁·可撑销）；
 *  2) 管理行退役——`dataFiles` 里 `kind:'books'`（已并入本体）与 `kind:'prefs'`（偏好档归书侧·平台不持有·负责人 2026-11-28 定）两行删掉；
 *     `kind:'review'` 也删（负责人 2026-11-29 定：验收判定不住单独一张件，内联进剧情件与正文件的实体上·旧件由 `scripts/migrate-review-inline.mts` 搬完归档）。
 *  真出了事才重写（两空格＋LF：登记件是平台生成的件·不是创作件）·日志走 stdout（启动壳本来就往那儿报）。 */
function migrateRegistryFile(projectFileAbs: string, rootAbs: string): string[] {
    const raw = JSON.parse(readFileSync(projectFileAbs, 'utf8')) as Record<string, unknown>;
    const notes: string[] = [];
    if (Array.isArray(raw.dataFiles)) {
        const rows = raw.dataFiles as { kind?: string }[];
        const kept = rows.filter(
            (entry) => entry.kind !== 'books' && entry.kind !== 'prefs' && entry.kind !== 'review'
        );
        if (kept.length !== rows.length) {
            raw.dataFiles = kept;
            notes.push('登记里 `books`/`prefs`/`review` 三行已退役');
        }
    }
    if (Array.isArray(raw.books)) {
        // 创作模式改写中文（负责人 2026-11-28 定：`original`/`derivative` → `原创`/`二创`）。
        let legacyMode = 0;
        for (const book of raw.books as Record<string, unknown>[]) {
            if (book.creationMode === 'original' || book.creationMode === 'derivative') {
                book.creationMode = book.creationMode === 'original' ? '原创' : '二创';
                legacyMode += 1;
            }
        }
        if (legacyMode > 0) {
            notes.push(`书目段的 ${legacyMode} 行创作模式改写成中文字符串`);
        }
    }
    if (typeof raw.books === 'string') {
        const pointerRel = raw.books;
        const pointerAbs = path.join(rootAbs, pointerRel);
        if (existsSync(pointerAbs)) {
            try {
                const bf = booksFileSchema.parse(JSON.parse(readFileSync(pointerAbs, 'utf8')));
                raw.cur = bf.cur;
                raw.books = bf.books;
            } catch {
                raw.cur = '';
                raw.books = [];
            }
            const backupRel = typeof raw.backup === 'string' && raw.backup !== '' ? raw.backup : 'tmp/备份';
            let archiveAbs = path.join(rootAbs, backupRel, '删除', pointerRel);
            if (existsSync(archiveAbs)) {
                archiveAbs = `${archiveAbs}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
            }
            try {
                mkdirSync(path.dirname(archiveAbs), { recursive: true });
                renameSync(pointerAbs, archiveAbs);
            } catch {
                // 旧件搬不动（正被看锁）：留在盘上也不拦·登记件已不再指它。
            }
            notes.push(`书目已并入登记件（旧件归档 ${path.posix.join(backupRel, '删除', pointerRel)}）`);
        } else {
            raw.cur = '';
            raw.books = [];
            notes.push('书目指针的件不在盘上·书目段从空开始');
        }
    }
    if (notes.length === 0) {
        return [];
    }
    writeFileSync(projectFileAbs, `${JSON.stringify(raw, null, 2)}\n`, 'utf8');
    return notes;
}

/** 读 `平台登记.json` 并过契约；缺件或不合契约＝抛错（不内置默认·那是第二真相）。
 *  旧名迁移（负责人 2026-11-28 补定：平台侧那份不再叫 `项目.json`·与书级自述分清）：
 *  根上只有旧名 `项目.json`＝改名一次（内容同一份登记·不重写不套默认），日志走 stdout（启动壳本来就往那儿报）。 */
export function openProject(rootArg: string): ProjectHandle {
    const rootAbs = path.resolve(rootArg);
    const projectFileAbs = path.join(rootAbs, projectFileName);
    if (!existsSync(projectFileAbs)) {
        const legacyAbs = path.join(rootAbs, bookProjectFileName);
        if (existsSync(legacyAbs)) {
            try {
                renameSync(legacyAbs, projectFileAbs);
                console.log(
                    `[启动] 宿主根的旧名 ${bookProjectFileName} 已改名为 ${projectFileName}（平台侧登记与书级自述分清·内容同一份）`
                );
            } catch (error) {
                throw new ProjectHandleError(
                    `旧名 ${bookProjectFileName} 改名 ${projectFileName} 失败：${error instanceof Error ? error.message : String(error)}`
                );
            }
        }
    }
    if (!existsSync(projectFileAbs)) {
        throw new ProjectHandleError(
            `项目根没有 ${projectFileName}：${rootAbs}\n生成它：node scripts/init-project.mts --project ${rootArg}`
        );
    }
    const raw: unknown = JSON.parse(readFileSync(projectFileAbs, 'utf8'));
    // 迁移（书目并入·books/prefs 行退役）：真动了就重读一份·日志往启动壳的 stdout 报。
    const notes = migrateRegistryFile(projectFileAbs, rootAbs);
    for (const note of notes) {
        console.log(`[启动] ${projectFileName} 迁移：${note}`);
    }
    const rawAfter = notes.length === 0 ? raw : (JSON.parse(readFileSync(projectFileAbs, 'utf8')) as unknown);
    const parsed = projectFileSchema.safeParse(rawAfter);
    if (!parsed.success) {
        const issues = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ProjectHandleError(`${projectFileName} 不合契约（${projectFileName} schema）：${issues}`);
    }
    const byKind = new Map<DataFileKind, DataFileEntry[]>();
    const indexFile = (f: ProjectFile): void => {
        byKind.clear();
        for (const entry of f.dataFiles) {
            const list = byKind.get(entry.kind);
            if (list) {
                list.push(entry);
            } else {
                byKind.set(entry.kind, [entry]);
            }
        }
    };
    let fileSnapshot: ProjectFile = parsed.data;
    indexFile(fileSnapshot);
    /** 当前书的自述（`openBook` 换读）：null＝没带这一份或当前是主书。 */
    let bookFile: BookProjectFile | null = null;

    const absOfBook = (rel: string): string => {
        const clean = rel.trim();
        if (clean === '') {
            throw new ProjectHandleError('书目录是空串');
        }
        // 项目外的绝对路径：负责人 2026-11-26 判（书可以建在工作区之外）——这一本自己选的·放行。
        if (isAbsDir(clean)) {
            return path.resolve(clean);
        }
        const abs = path.resolve(rootAbs, clean);
        if (!sameOrInside(abs, rootAbs)) {
            throw new ProjectHandleError(`路径越出项目根：${clean}`);
        }
        return abs;
    };

    const absOf = (rel: string): string => {
        const abs = path.resolve(rootAbs, rel);
        // 项目内一律放行；项目外只放行当前书目录里的路径（负责人 2026-11-26 判：书可以建在工作区之外·
        // 那一本自己的章级数据件就在那儿·除它之外仍不许写出项目根）。
        if (!sameOrInside(abs, rootAbs) && !sameOrInside(abs, bookAbsRoot)) {
            throw new ProjectHandleError(`路径越出项目根：${rel}`);
        }
        return abs;
    };

    /** 当前书目录（`.`＝项目根）。只有章级行跟着走，所以这一处就是多书的唯一开关。
     *  `bookAbsRoot`＝当前书的绝对目录（书可以建在工作区之外·§4 Q(a)·2026-11-26 判）。 */
    let bookRel = '.';
    let bookAbsRoot = rootAbs;
    /** 登记件在盘上的指纹（mtime＋字节数）：走平台写回路径会更新它，手工修档／外部工具写回也会。
     *  实测到的坑：手工改了 `平台登记.json` 的 `cur`／`books` 后，`GET /api/books`（现读盘）显示新值，
     *  而数据层读的是句柄里的 `fileSnapshot`·还是旧那本·于是章列表回空——两边不一致、现场看不出来。 */
    const registryStamp = (): string => {
        const st = statSync(projectFileAbs);
        return `${st.mtimeMs}|${st.size}`;
    };
    let lastStamp = registryStamp();
    /** 登记件在库外被改过就重读一份：`file` 快照、按 kind 的索引、还有 `cur` 指到的那一本（目录＋自述）
     *  都跟着盘上走。不合契约当场抛错（不静默沿用旧快照·§11.5）。 */
    function syncRegistryFromDisk(): void {
        let stamp: string;
        try {
            stamp = registryStamp();
        } catch {
            return; // 件这一刻读不到（正在被写）：留着上一份，下一次读再试。
        }
        if (stamp === lastStamp) {
            return;
        }
        lastStamp = stamp;
        const again = projectFileSchema.safeParse(JSON.parse(readFileSync(projectFileAbs, 'utf8')));
        if (!again.success) {
            const issues = again.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
            throw new ProjectHandleError(`${projectFileName} 在库外被改过·重读不合契约：${issues}`);
        }
        fileSnapshot = again.data;
        indexFile(fileSnapshot);
        // `cur` 换了书就把那一本的目录与自述一起换读（与切书走同一个 `openBook` 口径）。
        const row = fileSnapshot.books.find((book) => book.id === fileSnapshot.cur);
        openBook(row?.dir ?? '.');
    }
    const isAbsDir = (dir: string): boolean => /^[A-Za-z]:[\\/]/.test(dir) || dir.startsWith('/');
    const bookPrefix = (): string => {
        if (bookRel === '' || bookRel === '.') {
            return '';
        }
        if (isAbsDir(bookRel)) {
            return `${bookAbsRoot}${path.sep}`;
        }
        return `${bookRel.replace(/\/+$/, '').replace(/^\/+/, '')}/`;
    };
    const dataDirAbs = (entry: DataFileEntry): string =>
        entry.file.includes('{chapter}') || entry.book ? absOf(`${bookPrefix()}${entry.dir}`) : absOf(entry.dir);

    /** 当前书目录内的相对路径（书级件走这一条：资产库每本书一份）·越出当前书目录＝抛错。 */
    const bookFileOf = (rel: string): string => {
        const clean = rel.trim().split('\\').join('/');
        if (clean === '' || clean.startsWith('/') || /^[A-Za-z]:/.test(clean)) {
            throw new ProjectHandleError(`书级件要写当前书目录内的相对路径：${rel}`);
        }
        const abs = path.resolve(bookAbsRoot, clean);
        if (!sameOrInside(abs, bookAbsRoot)) {
            throw new ProjectHandleError(`路径越出当前书目录：${rel}`);
        }
        return abs;
    };

    const useBook = (dir: string): void => {
        const clean = dir.trim();
        if (clean === '') {
            throw new ProjectHandleError('书目录是空串（书目登记里这一本的 dir 没写）');
        }
        // 项目外的绝对路径：负责人 2026-11-26 判（书可以建在工作区之外）——这一本是负责人自己选的·放行。
        if (isAbsDir(clean)) {
            bookAbsRoot = path.resolve(clean);
            bookRel = bookAbsRoot;
            return;
        }
        const abs = absOfBook(clean);
        bookRel = clean.replace(/\/+$/, '');
        bookAbsRoot = abs;
    };

    /** 切书＋换读那一本的 `项目.json`（书级自述·见接口上 `openBook` 那段口径）。 */
    const openBook = (dir: string): boolean => {
        useBook(dir);
        bookFile = null;
        if (bookRel === '' || bookRel === '.') {
            // 主书（`dir: '.'`）：根上那一份就是它的登记·不另摆自述（回根不能留着上一本的）。
            return false;
        }
        const bookProjectAbs = path.join(bookAbsRoot, bookProjectFileName);
        if (!existsSync(bookProjectAbs)) {
            // 那一本还没带自己的自述（旧书）：身份回宿主那一对顶着，server 侧 `ensureBookProjectFile` 补好后再换读。
            return false;
        }
        let raw: unknown;
        try {
            raw = JSON.parse(readFileSync(bookProjectAbs, 'utf8'));
        } catch (error) {
            throw new ProjectHandleError(
                `${bookProjectFileName} 读不出（${bookProjectAbs}）：${error instanceof Error ? error.message : String(error)}`
            );
        }
        const parsedBook = bookProjectFileSchema.safeParse(raw);
        if (!parsedBook.success) {
            const issues = parsedBook.error.issues
                .map((issue) => issue.path.join('.') + '：' + issue.message)
                .join('；');
            throw new ProjectHandleError(`书级 ${bookProjectFileName} 不合契约（${bookProjectAbs}）：${issues}`);
        }
        bookFile = parsedBook.data;
        return true;
    };

    return {
        get id(): string {
            syncRegistryFromDisk();
            return bookFile?.id ?? parsed.data.id;
        },
        get name(): string {
            syncRegistryFromDisk();
            return bookFile?.name ?? parsed.data.name;
        },
        rootAbs,
        get file(): ProjectFile {
            syncRegistryFromDisk();
            return fileSnapshot;
        },
        reloadRegistry(): void {
            lastStamp = registryStamp();
            const again = projectFileSchema.safeParse(JSON.parse(readFileSync(projectFileAbs, 'utf8')));
            if (!again.success) {
                const issues = again.error.issues
                    .map((issue) => issue.path.join('.') + '：' + issue.message)
                    .join('；');
                throw new ProjectHandleError(`${projectFileName} 写回后重读不合契约：${issues}`);
            }
            fileSnapshot = again.data;
            indexFile(fileSnapshot);
        },
        get bookFile(): BookProjectFile | null {
            return bookFile;
        },
        absOf,
        absOfBook,
        relOf: (absPath: string): string => {
            const abs = path.resolve(absPath);
            // 项目外（＝当前书建在工作区之外）的绝对路径：回它自己·不折成 `../../..`（那一串看不出是哪）。
            if (!sameOrInside(abs, rootAbs) && abs !== rootAbs) {
                return abs;
            }
            return toPosix(path.relative(rootAbs, abs));
        },
        entriesOf: (kind: DataFileKind): readonly DataFileEntry[] => {
            syncRegistryFromDisk();
            return byKind.get(kind) ?? [];
        },
        dataFileOf: (kind: DataFileKind, chapter?: string): string => {
            syncRegistryFromDisk();
            const entries = byKind.get(kind);
            if (!entries || entries.length === 0) {
                throw new ProjectHandleError(`数据件未登记：${kind}`);
            }
            const entry = entries.length === 1 ? entries[0]! : pickChapterEntry(entries, kind, chapter);
            const fileName = entry.file.replace('{chapter}', chapter ?? '');
            return path.join(dataDirAbs(entry), fileName);
        },
        dataDirAbs,
        bookFileOf,
        bookDir: (): string => {
            syncRegistryFromDisk();
            return bookRel;
        },
        bookDirAbs: (): string => {
            syncRegistryFromDisk();
            return bookAbsRoot;
        },
        useBook,
        openBook,
    };
}

/** 按登记件里的书目段（`cur`＋`books`·负责人 2026-11-28 定：旧 `书目.json` 已并入）把句柄指到当前书，
 *  并换读那一本自己的 `项目.json`（书级自述·P6 启动侧的入口）。
 *  认不出 `cur` 那一本、或那一本没登记目录＝留在项目根回空串（单书期口径·不拦启动）。 */
export function applyCurrentBook(handle: ProjectHandle): string {
    const section = handle.file;
    const hit = section.books.find((book) => book.id === section.cur);
    const dir = hit?.dir ?? '';
    if (dir === '' || dir === '.') {
        return '';
    }
    try {
        handle.openBook(dir);
    } catch {
        return '';
    }
    return dir;
}

function pickChapterEntry(entries: readonly DataFileEntry[], kind: DataFileKind, chapter?: string): DataFileEntry {
    const withChapter = entries.filter((entry) => entry.file.includes('{chapter}'));
    if (withChapter.length === 0) {
        return entries[0]!;
    }
    if (chapter === undefined) {
        throw new ProjectHandleError(`数据件 ${kind} 需要章名（登记里有带 {chapter} 占位的行）`);
    }
    return withChapter[0]!;
}
