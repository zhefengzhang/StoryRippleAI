/** 资产功能域＝五库清单与单档全文（`GET /api/assets`、`GET /api/asset`）。
 *  插槽＝`register(router, ctx)`。
 *  限制：本期只读——资产档的写回与整文件删除归档（旧 `move_to_delete`）归 P3 后半；
 *        清单每次现扫盘（1,500 量级·一次几十毫秒·常驻索引与增量归 P4 的 watch）；
 *        卡面走有界 LRU（120 张或 8 MB 先到为准·§12.2）；越界与不在资产库前缀＝拒读（403）。 */
import type { AssetCardView, AssetListSlice } from '@contracts';
import { isAssetArea, isAssetLib } from '@contracts';
import { BoundedLru, listAssetIndex, readAssetCard, type AssetCardRead } from '@runtime';
import { statSync } from 'node:fs';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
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

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/assets', (query) => assetList(ctx, query));
    router.get('GET /api/asset', (query) => assetCard(ctx, query.path ?? ''));
}
