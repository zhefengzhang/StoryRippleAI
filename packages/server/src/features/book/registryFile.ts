/** 登记件（`平台登记.json`）里书目段的现盘读写（负责人 2026-11-28 定：旧 `书目.json` 与登记件功能定义重合·并入）。
 *  使用时机：`features/book/register.ts` 的切片／建书／切书／删书，`features/chapter/register.ts` 认当前书那一行，
 *        `features/book/projectScaffold.ts` 的补齐——都从这一处现读现写，别处不再各自拼登记件的路径。
 *  口径：在**件里原物**上只换 `cur`／`books` 两键（不套契约默认值、不重排键序·§8.12）；写前照旧备份；
 *        判 2 的锁＝书目段现值指纹（`digest({cur, books})`·与旧书目件那把尺同形）。
 *  限制：登记件住宿主根（平台侧·由 `init-project` 生成、由负责人维护）；读不出＝抛错（不静默当空·那是第二真相）。 */
import type { BooksFile } from '@contracts';
import { booksFileSchema } from '@contracts';
import { atomicWriteLf, detectJsonStyle, projectFileName, renderJson, type JsonStyle } from '@runtime';
import type { ServerContext } from '@server/context';

/** 一次读齐：`raw`＝登记件件里原物（写回在它上面换键）、`section`＝过契约的书目段（投影与用例吃这一份）、`style`＝件自己的排版。 */
export interface RegistrySection {
    readonly absPath: string;
    readonly relPath: string;
    readonly raw: Record<string, unknown>;
    readonly section: BooksFile;
    readonly style: JsonStyle;
}

export async function readRegistrySection(ctx: ServerContext): Promise<RegistrySection> {
    const absPath = ctx.handle.absOf(projectFileName);
    const text = await ctx.store.readText(absPath);
    const raw = JSON.parse(text) as Record<string, unknown>;
    const parsed = booksFileSchema.safeParse({ cur: raw.cur ?? '', books: raw.books ?? [] });
    if (!parsed.success) {
        throw new Error(
            `${projectFileName} 的书目段不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return { absPath, relPath: ctx.handle.relOf(absPath), raw, section: parsed.data, style: detectJsonStyle(text) };
}

/** 写回书目段：件里原物上换 `cur`/`books` 两键·备份进登记目录（同其余写回口）；写完重读登记件（句柄与盘对齐）。 */
export async function writeRegistrySection(
    ctx: ServerContext,
    read: RegistrySection,
    next: BooksFile
): Promise<{ attempts: number; backupAbs: string | null }> {
    const merged = { ...read.raw, cur: next.cur, books: next.books };
    const backupRaw = read.raw.backup;
    const backupRel = typeof backupRaw === 'string' && backupRaw !== '' ? backupRaw : ctx.handle.file.backup;
    const written = await atomicWriteLf(read.absPath, renderJson(merged, read.style), {
        backupDirAbs: ctx.handle.absOf(backupRel),
        relForBackup: read.relPath,
    });
    ctx.handle.reloadRegistry();
    return written;
}
