/** 文库功能域＝md 载体的清单与单文全文（`GET /api/library`、`GET /api/libraryfile`）。
 *  插槽＝`register(router, ctx)`。
 *  限制：本期只读——写一份 md（旧 `/api/mdedit`、`/api/assetfile` POST）与整文件删除归档（旧 `/api/fileop`）
 *        在下一批：要先定「按段写＋实体指纹」的形状，别把旧基线那套「整文件重写无守卫」搬过来（计划 §九）；
 *        单文走有界 LRU（120 份或 8 MB·与资产卡同一把尺·键带 `mtimeMs:size`）；
 *        不在登记 md 范围内的路径＝拒读（403·范围由 `runtime/data/mdIndex.ts` 按登记判·这里不再写死目录）。 */
import { isLibraryKind, type LibraryFileView, type LibraryRequest, type LibrarySlice } from '@contracts';
import { assembleLibrarySlice, BoundedLru, listLibrary, readLibraryFile, type LibraryFileRead } from '@runtime';
import { statSync } from 'node:fs';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 单文缓存（只缓存读成功的·键带指纹·平台外改过立刻重读·与资产卡同一口径）。 */
interface CachedFile {
    read: LibraryFileRead;
    stamp: string;
}

const fileCache = new BoundedLru<CachedFile>({
    maxEntries: 120,
    maxBytes: 8 * 1024 * 1024,
    bytesOf: (entry) => (entry.read.kind === 'ok' ? (entry.read.text.length + entry.read.path.length) * 2 : 96),
});

function toRequest(query: Record<string, string>): LibraryRequest {
    const kindRaw = query.kind ?? '';
    const offsetRaw = Number(query.offset ?? '0');
    const limitRaw = Number(query.limit ?? '200');
    return {
        ...(isLibraryKind(kindRaw) ? { kind: kindRaw } : {}),
        q: query.q ?? '',
        offset: Number.isInteger(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0,
        limit: Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 1000) : 200,
    };
}

/** 文库清单（世界观设定／四份规则本体／规则索引／写作标准库·只给索引·筛与分页都在服务端）。 */
export function librarySlice(ctx: ServerContext, query: Record<string, string>): LibrarySlice {
    return assembleLibrarySlice({ rows: listLibrary(ctx.registry, ctx.handle), ...toRequest(query) });
}

/** 件指纹（与 `JsonDataStore.stampOf`、`mdIndex.stampOf` 同一把尺：`mtimeMs:size`）。 */
function stampOf(abs: string): string {
    try {
        const stat = statSync(abs);
        return stat.isFile() ? `${Math.round(stat.mtimeMs)}:${stat.size}` : '';
    } catch {
        return '';
    }
}

/** 一份 md 的全文（点开才读·命中走有界 LRU·指纹不符就重读）。 */
export function libraryFile(ctx: ServerContext, rel: string): LibraryFileView {
    let abs: string;
    try {
        abs = ctx.handle.absOf(rel);
    } catch {
        throw new ClientRequestError(403, `这一份不在可读范围（只读登记里的 md 载体）：${rel}`);
    }
    const stamp = stampOf(abs);
    if (stamp !== '') {
        const cached = fileCache.get(rel);
        if (cached !== undefined && cached.stamp === stamp) {
            return unwrap(cached.read);
        }
    }
    const read = readLibraryFile(ctx.registry, ctx.handle, rel);
    if (read.kind === 'ok' && stamp !== '') {
        fileCache.set(rel, { read, stamp });
    }
    return unwrap(read);
}

/** 三种结果各自折成界面要的东西（拒读 403／缺件 404 的原话只在这一处）。 */
function unwrap(read: LibraryFileRead): LibraryFileView {
    if (read.kind === 'forbidden') {
        throw new ClientRequestError(
            403,
            `这一份不在可读范围（只读登记里的 md 载体：世界观设定/、写作标准库/、根目录规则本体）：${read.path}`
        );
    }
    if (read.kind === 'missing') {
        throw new ClientRequestError(404, `文件不存在：${read.path}`);
    }
    return {
        path: read.path,
        kind: read.libraryKind,
        text: read.text,
        lines: read.lines,
        size: read.size,
        bom: read.bom,
        rev: read.rev,
    };
}

/** 单文缓存体检读数（自检面呈读数用·不是验收结论）。 */
export function fileCacheStats(): { entries: number; bytes: number; hits: number; misses: number; evictions: number } {
    return fileCache.stats();
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/library', (query) => librarySlice(ctx, query));
    router.get('GET /api/libraryfile', (query) => libraryFile(ctx, query.path ?? ''));
}
