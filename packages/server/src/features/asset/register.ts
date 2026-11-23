/** 资产功能域＝五库清单、单档全文，以及一张卡的写回（`GET /api/assets`、`GET /api/asset`、`POST /api/assetfile`）。
 *  插槽＝`register(router, ctx)`。
 *  写回口径（判 2）：一件一实体——这张卡的全文就是那个实体；锁＝`GET /api/asset` 给的 `rev`（当前全文现算），
 *        不符且无 `force`＝409；写前备份·写完清这一张的卡面缓存并按登记发事件（不清＝点开还是旧全文·§8 第 4 条）。
 *  限制：整文件删除归档走 `POST /api/fileop`（在文库那一侧·同一道白名单口径）；
 *        清单每次现扫盘（1,500 量级·一次几十毫秒·常驻索引与增量归 P4 的 watch）；
 *        卡面走有界 LRU（120 张或 8 MB 先到为准·§12.2）；越界与不在资产库前缀＝拒读拒写（403）。 */
import type { AssetCardView, AssetListSlice, AssetWriteRequest, AssetWriteResult } from '@contracts';
import { assetWriteRequestSchema, isAssetArea, isAssetLib, slicesOfDataFile } from '@contracts';
import { atomicWriteLf, BoundedLru, digest, listAssetIndex, readAssetCard, type AssetCardRead } from '@runtime';
import { statSync } from 'node:fs';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 卡面缓存（一个进程一个服务·模块级一份就够·上限写死在这里·§十七 5）。
 *  键带 `mtimeMs:size` 拼串·只缓存 `kind === 'ok'` 的结果（B-02）：把 `missing`／`forbidden` 也缓存下去，
 *  平台外新建的档就会在淘汰或重启前永远回 404；在平台外改了档也会读到旧全文。 */
interface CachedCard {
    read: AssetCardRead;
    stamp: string;
}

const cardCache = new BoundedLru<CachedCard>({
    maxEntries: 120,
    maxBytes: 8 * 1024 * 1024,
    bytesOf: (entry) =>
        entry.read.kind === 'ok' ? (entry.read.card.text.length + entry.read.card.path.length) * 2 : 96,
});

/** 件在不在项目根内（越界的路径不缓存·也不 stat）。 */
function absInsideRoot(ctx: ServerContext, rel: string): string | null {
    try {
        return ctx.handle.absOf(rel);
    } catch {
        return null;
    }
}

/** 件指纹（与 `JsonDataStore.stampOf` 同一把尺：`mtimeMs:size`）·读不到＝空串（不进缓存）。 */
function stampOfFile(abs: string): string {
    try {
        const stat = statSync(abs);
        return stat.isFile() ? `${Math.round(stat.mtimeMs)}:${stat.size}` : '';
    } catch {
        return '';
    }
}

/** 旧基线的分页口径：`limit` 默认 300、上限 4000（`_get_api_studio_assets`）。 */
const defaultLimit = 300;
const maxLimit = 4000;

/** 五库三区清单（筛与分页都在服务端·旧基线 `/api/studio/assets` 同口径）。 */
export function assetList(ctx: ServerContext, query: Record<string, string>): AssetListSlice {
    const libRaw = query.lib ?? '';
    const areaRaw = query.area ?? '';
    const offsetRaw = Number(query.offset ?? '0');
    const limitRaw = Number(query.limit ?? String(defaultLimit));
    const offset = Number.isInteger(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0;
    const limit = Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, maxLimit) : defaultLimit;
    const scanned = listAssetIndex(ctx.handle, {
        lib: isAssetLib(libRaw) ? libRaw : undefined,
        area: isAssetArea(areaRaw) ? areaRaw : undefined,
        name: query.name ?? '',
        offset,
        limit,
    });
    return { libs: scanned.libs, items: scanned.rows, total: scanned.total, offset, limit };
}

/** 一份资产档的全文（点开才读·命中走有界 LRU·指纹不符就重读）。 */
export function assetCard(ctx: ServerContext, rel: string): AssetCardView {
    const abs = absInsideRoot(ctx, rel);
    const stamp = abs === null ? '' : stampOfFile(abs);
    if (stamp !== '') {
        const cached = cardCache.get(rel);
        if (cached !== undefined && cached.stamp === stamp) {
            return unwrapCard(cached.read);
        }
    }
    const read = readAssetCard(ctx.handle, rel);
    if (read.kind === 'ok' && stamp !== '') {
        cardCache.set(rel, { read, stamp });
    }
    return unwrapCard(read);
}

/** 三种结果各自折成界面要的东西（拒读 403／缺件 404 的原话只在这一处）。 */
function unwrapCard(read: AssetCardRead): AssetCardView {
    if (read.kind === 'forbidden') {
        throw new ClientRequestError(403, `这一份不在可读范围（只读 资产库/ 下的档）：${read.path}`);
    }
    if (read.kind === 'missing') {
        throw new ClientRequestError(404, `文件不存在：${read.path}`);
    }
    return read.card;
}

/** 卡面缓存体检读数（自检面呈读数用·不是验收结论）。 */
export function cardCacheStats(): { entries: number; bytes: number; hits: number; misses: number; evictions: number } {
    return cardCache.stats();
}

/** 写一张资产卡（旧 `POST /api/assetfile` 同口径·但带上这一张卡的现值指纹·见文件头）。 */
export async function writeAssetFile(ctx: ServerContext, request: AssetWriteRequest): Promise<AssetWriteResult> {
    const read = readAssetCard(ctx.handle, request.path);
    if (read.kind === 'forbidden') {
        throw new ClientRequestError(403, `只允许写 资产库/ 下已存在的 .md 档：${read.path}`);
    }
    if (read.kind === 'missing') {
        throw new ClientRequestError(404, `文件不存在：${read.path}`);
    }
    const card = read.card;
    if (!card.path.endsWith('.md')) {
        throw new ClientRequestError(400, `只允许 .md：${card.path}`);
    }
    const nowHash = card.rev;
    const forced = guardRev(`这张卡（${card.path}）`, request.rev, nowHash, request.force);
    if (request.rev !== '' && request.rev !== nowHash && !forced) {
        throw new ClientRequestError(409, `${card.path} 在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: nowHash,
        });
    }
    const abs = ctx.handle.absOf(card.path);
    const written = await atomicWriteLf(abs, request.text, {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: card.path,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/assetfile',
        ok: true,
        status: 200,
        relPath: card.path,
        inputs: {
            chars: Array.from(request.text).length,
            attempts: written.attempts,
            ...(request.force && request.rev !== '' && request.rev !== nowHash ? { force: 'rev-mismatch' } : {}),
        },
    });
    cardCache.delete(card.path);
    for (const slice of slicesOfDataFile('asset')) {
        ctx.ring.publish({ slice, ids: [card.path], kind: 'asset', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        path: card.path,
        rev: digest(request.text),
        size: Buffer.byteLength(request.text, 'utf8'),
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: request.force && request.rev !== '' && request.rev !== nowHash,
    };
}

function assetWriteHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<AssetWriteResult> {
    const parsed = assetWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeAssetFile(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/assets', (query) => assetList(ctx, query));
    router.get('GET /api/asset', (query) => assetCard(ctx, query.path ?? ''));
    router.post('POST /api/assetfile', (body) => assetWriteHandler(ctx, body));
}
