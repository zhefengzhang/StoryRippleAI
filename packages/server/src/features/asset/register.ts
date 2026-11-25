/** 资产功能域＝五库清单、单档全文，以及一张卡的写回（`GET /api/assets`、`GET /api/asset`、`POST /api/assetfile`）。
 *  插槽＝`register(router, ctx)`。
 *  写回口径（判 2）：一件一实体——这张卡的全文就是那个实体；锁＝`GET /api/asset` 给的 `rev`（当前全文现算），
 *        不符且无 `force`＝409；写前备份·写完清这一张的卡面缓存并按登记发事件（不清＝点开还是旧全文·§8 第 4 条）。
 *  限制：整文件删除归档走 `POST /api/fileop`（在文库那一侧·同一道白名单口径）；
 *        清单每次现扫盘（1,500 量级·一次几十毫秒·常驻索引与增量归 P4 的 watch）；
 *        卡面走有界 LRU（120 张或 8 MB 先到为准·§12.2）；越界与不在资产库前缀＝拒读拒写（403）；
 *        资产库按**当前书目录**解析（每本书一份·负责人 2026-11-27 定）：卡面路径是书目录内的相对写法。 */
import type {
    AssetCardView,
    AssetCreateResult,
    AssetListSlice,
    AssetRetypeResult,
    AssetWriteRequest,
    AssetWriteResult,
    FactDocWriteResult,
} from '@contracts';
import {
    assetCreateRequestSchema,
    assetRetypeRequestSchema,
    assetWriteRequestSchema,
    chapterDocSchema,
    docTypeOf,
    factDocSchema,
    factDocWriteRequestSchema,
    isAssetArea,
    isAssetLib,
    slicesOfDataFile,
} from '@contracts';
import {
    absOfGraphDocPath,
    atomicWriteLf,
    BoundedLru,
    digest,
    isStoryGraphPath,
    listAssetIndex,
    listStoryGraphIndex,
    readAssetCard,
    readStoryGraphText,
    type AssetCardRead,
} from '@runtime';
import { statSync } from 'node:fs';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';
import { writeFactDoc } from '@server/features/asset/factDoc';
import { createAssetCard } from '@server/features/asset/create';
import { retypeAssetDoc } from '@server/features/asset/retype';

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

/** 这一份在不在可读范围（按当前书目录解析·越界的路径不缓存·也不 stat）。 */
function absOfAssetPath(ctx: ServerContext, rel: string): string | null {
    try {
        return absOfGraphDocPath(ctx.handle, rel);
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
    /* 序章试点那 9 份档与五库三区同屏但要隔开（`故事图谱 · 序章试点`）：清单不分页地并进尾部——
     * 试点是固定的一小批，不参与 1,600 多份那套分页预算（否则筛到一页尽头的试点行会被截掉）。 */
    const pilot = listStoryGraphIndex(ctx.handle).filter((row) => {
        const name = (query.name ?? '').toLowerCase();
        return (
            (isAssetLib(libRaw) ? libRaw === row.lib : true) &&
            (isAssetArea(areaRaw) ? areaRaw === row.area : true) &&
            (name === '' || row.path.toLowerCase().includes(name))
        );
    });
    return {
        libs: scanned.libs,
        items: offset === 0 ? [...pilot, ...scanned.rows] : scanned.rows,
        total: scanned.total + pilot.length,
        offset,
        limit,
    };
}

/** 一份资产档的全文（点开才读·命中走有界 LRU·指纹不符就重读）。
 *  五库三区的 json 走这一条（带缓存与 `verifiedFields`）；只有试点目录那几棵走 `readStoryGraphCard`。 */
export function assetCard(ctx: ServerContext, rel: string): AssetCardView {
    if (
        isStoryGraphPath(rel) &&
        !rel
            .split('\\')
            .join('/')
            .replace(/^[./]+/, '')
            .startsWith('资产库/')
    ) {
        return unwrapCard(readStoryGraphCard(ctx, rel));
    }
    const abs = absOfAssetPath(ctx, rel);
    const stamp = abs === null ? '' : stampOfFile(abs);
    if (stamp !== '') {
        const cached = cardCache.get(rel);
        if (cached !== undefined && cached.stamp === stamp) {
            return verifiedFields(unwrapCard(cached.read));
        }
    }
    const read = readAssetCard(ctx.handle, rel);
    if (read.kind === 'ok' && stamp !== '') {
        cardCache.set(rel, { read, stamp });
    }
    return verifiedFields(unwrapCard(read));
}

/** 试点档的卡面读数（与 `readAssetCard` 同形：`fields` 是解出来的整个对象·文本载体没有）。 */
function readStoryGraphCard(ctx: ServerContext, rel: string): AssetCardRead {
    const text = readStoryGraphText(ctx.handle, rel);
    if (text === null) {
        return { kind: 'missing', path: rel };
    }
    let fields: Record<string, unknown> = {};
    try {
        const parsed: unknown = JSON.parse(text);
        fields = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
    } catch {
        fields = { 读不出: text.slice(0, 400) };
    }
    return { kind: 'ok', card: { path: rel, carrier: 'json', text: '', fields, rev: digest(text) } };
}

/** json 载体且 `docType` 认得出来时，把 `fields` 换成**过 schema 后的 doc**（不校就等于没契约：
 *  后端给什么前端画什么，形状歪了要到屏上才看得见）。`docType` 认不出（旧 `assetDocSchema` 那 122 份）
 *  或校验不过就原样给 `fields`——旧档还在写回链上，不因为试点形状把它整卡拦死。 */
function verifiedFields(card: AssetCardView): AssetCardView {
    if (card.carrier !== 'json' || card.fields === null) {
        return card;
    }
    const kind = docTypeOf(card.fields);
    if (kind === null) {
        return card;
    }
    const parsed = kind === 'fact' ? factDocSchema.safeParse(card.fields) : chapterDocSchema.safeParse(card.fields);
    if (!parsed.success) {
        return card;
    }
    return { ...card, fields: parsed.data };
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

/** 这份档的卡面缓存删掉（写回成功后调：不删＝点开还是旧内容·§8 第 4 条）。 */
export function dropCardCache(rel: string): void {
    cardCache.delete(rel);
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
    let abs: string;
    try {
        abs = absOfGraphDocPath(ctx.handle, card.path);
    } catch {
        throw new ClientRequestError(403, `这一份不在当前书目录里（资产库按当前书解析）：${card.path}`);
    }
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

/** 按条改的处理器入口：body 再过一次契约（写回口宁可多校一次）。 */
export function factDocHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<FactDocWriteResult> {
    const parsed = factDocWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeFactDoc(ctx, parsed.data);
}

/** 建卡的处理器入口：body 再过一次契约（写回口宁可多校一次）。 */
export function assetCreateHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<AssetCreateResult> {
    const parsed = assetCreateRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return createAssetCard(ctx, parsed.data);
}

/** 切类型的处理器入口：body 再过一次契约；两张卡面缓存都要清（旧路径没了·新路径是另一份）。 */
export async function assetRetypeHandler(
    ctx: ServerContext,
    body: Record<string, unknown>
): Promise<AssetRetypeResult> {
    const parsed = assetRetypeRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    const out = await retypeAssetDoc(ctx, parsed.data);
    dropCardCache(parsed.data.path);
    dropCardCache(out.path);
    return out;
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/assets', (query) => assetList(ctx, query));
    router.get('GET /api/asset', (query) => assetCard(ctx, query.path ?? ''));
    router.post('POST /api/assetfile', (body) => assetWriteHandler(ctx, body));
    router.post('POST /api/factdoc', (body) => factDocHandler(ctx, body));
    router.post('POST /api/assetnew', (body) => assetCreateHandler(ctx, body));
    router.post('POST /api/assetretype', (body) => assetRetypeHandler(ctx, body));
}
