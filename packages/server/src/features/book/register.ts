/** 书目功能域＝书目切片＋建书（`GET /api/books`、`POST /api/book`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：建书只页面同源（旧基线 403「建书只由负责人在页面上发起（AI 会话不得代建）」·派发层按契约 `guard: 'pageOrigin'` 挡）；
 *        `op: 'switch'` 照旧回 400「切书需要每本书一个项目会话·这一版暂未开放（书目与骨架已登记）」；
 *        首章四件按旧基线排版落盘（`indent: 1`＋末尾换行·`renderJson(value, style)`）；书目登记件写前先备份；
 *        每本章数扫盘现算（`bookRows`·不落第二份计数）。 */
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { BooksFile, BooksSlice, BookWriteRequest, BookWriteResult } from '@contracts';
import { bookWriteRequestSchema } from '@contracts';
import { atomicWriteLf, bookRows, defaultJsonStyle, digest, nowStamp, planBookCreate, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 这份登记件的现值指纹（写回锁·判 2）：缺件时按空壳算，与写侧同一把尺。 */
async function booksRevOf(ctx: ServerContext): Promise<string> {
    if (!ctx.store.exists('books')) {
        return digest({ cur: 'main', books: [] });
    }
    return digest((await ctx.store.readKindRaw('books')).value);
}

/** 书目切片：登记里的每一本＋当前书指针＋每本章数（扫盘现算）。 */
export async function booksSlice(ctx: ServerContext): Promise<BooksSlice> {
    const file = await ctx.store.readKind('books');
    return {
        cur: file.value.cur,
        file: file.relPath,
        rows: bookRows(ctx.handle, file.value),
        rev: await booksRevOf(ctx),
    };
}

/** 建一本书：首章四件先落，再把登记追加进去并写前备份（旧基线 `_post_api_studio_book` 同口径）。 */
export async function writeBook(ctx: ServerContext, request: BookWriteRequest): Promise<BookWriteResult> {
    if (request.op === 'switch') {
        throw new ClientRequestError(400, '切书需要每本书一个项目会话·这一版暂未开放（书目与骨架已登记）');
    }
    const at = nowStamp();
    const raw = ctx.store.exists('books') ? await ctx.store.readKindRaw('books') : null;
    const current: BooksFile = raw === null ? { cur: 'main', books: [] } : raw.value;
    // 判 2：建书是往登记里追加·锁＝这份登记件的现值指纹（`GET /api/books` 切片上的 `rev`）。
    const forcedBook = guardRev('这份书目登记', request.rev, digest(current), request.force);
    const plan = planBookCreate({
        current,
        title: request.title,
        ...(request.meta === undefined ? {} : { meta: request.meta }),
        at,
    });
    if (plan.error !== '') {
        throw new ClientRequestError(plan.error.startsWith('这本书的目录已存在') ? 409 : 400, plan.error);
    }
    // 盘上已有同名书目录＝409（旧基线校的是盘，不是登记）。
    const bookRootAbs = ctx.handle.absOf(plan.dir);
    if (existsSync(bookRootAbs) && statSync(bookRootAbs).isDirectory()) {
        throw new ClientRequestError(409, `这本书的目录已存在（${plan.dir}）`);
    }
    const seeded: string[] = [];
    for (const seed of plan.seeds) {
        const abs = ctx.handle.absOf(seed.relPath);
        mkdirSync(path.dirname(abs), { recursive: true });
        await atomicWriteLf(abs, renderJson(seed.value, { indent: 1, trailingNewline: true, eol: '\n' }));
        seeded.push(seed.relPath);
    }
    const regAbs = ctx.handle.dataFileOf('books');
    const regRel = ctx.handle.relOf(regAbs);
    const written = await atomicWriteLf(regAbs, renderJson(plan.next, raw === null ? defaultJsonStyle : raw.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: regRel,
    });
    const title = request.title.trim();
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
        id: plan.id,
        dir: plan.dir,
        firstChapter: plan.firstChapter,
        seeded,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: forcedBook,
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
