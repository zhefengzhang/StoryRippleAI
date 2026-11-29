/** 文库功能域＝md 载体的清单与单文全文，加一份写回口（条目删除归档）。
 *  插槽＝`register(router, ctx)`。
 *  md 写回已退役（`POST /api/mdedit`·§5 第 10／13 条：md 一律退出读链·写回只开白名单那几类）；
 *  文库读链现在只开世界观一类（开关在契约 `libraryOpenKinds`），世界观屏只列书目录下的 `世界观.json`。
 *  删除口径（统一管道·负责人 2026-11-28 定）：登记里的数据件都走这一条，md／json 载体一视同仁，不再「只删 md」；
 *        只开**可重生资源**那一类（`deletableDataKinds`：资产卡＋建书／建章自动种的章级五件与批注件）——
 *        偏好档、世界观这类全书唯一的真源不给删（要改就在它自己那一屏改）；
 *        归档不销毁（移到备份目录下的 `删除/` 同构路径·按原扩展名·可撤销）·落写回留痕；
 *        已入文区的卡照删（负责人 2026-11-28 定：删除不做「入文不删」的守卫·旧内容从归档那一份拿回）；
 *        资产卡还要过引用闭合（章件里还在指这张名＝拦住）。
 *  限制：单文走有界 LRU（120 份或 8 MB·与资产卡同一把尺·键带 `mtimeMs:size`）；写成功要清这一份的缓存并按登记发事件；
 *        可删范围＝登记里的数据件（`runtime/data/mdIndex.ts` 按登记判·这里不再写死目录）；
 *        路径按当前书解析（`资产库/` 与章级件在库外书里就在那一本目录下）·与读侧同一把尺。 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import {
    fileOpRequestSchema,
    isDeletableDataKind,
    isLibraryKind,
    isLibraryKindOpen,
    isOpenLibraryKind,
    notDeletableReason,
    slicesOfDataFile,
    type FileOpRequest,
    type FileOpResult,
    type LibraryFileView,
    type LibraryRequest,
    type LibrarySlice,
    type LibraryRow,
} from '@contracts';
import {
    absOfGraphDocPath,
    assembleLibrarySlice,
    BoundedLru,
    digest,
    listLibrary,
    isStoryGraphPath,
    worldFileName,
    listStoryGraphRules,
    readLibraryFile,
    readStoryGraphText,
    type LibraryFileRead,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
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

/** 写成功或删掉之后清这一份的缓存（不清＝点开还是旧全文·§8 第 4 条那个缺口）。 */
function dropFileCache(rel: string): void {
    fileCache.delete(rel);
}

function toRequest(query: Record<string, string>): LibraryRequest {
    const kindRaw = query.kind ?? '';
    const offsetRaw = Number(query.offset ?? '0');
    const limitRaw = Number(query.limit ?? '200');
    return {
        ...(isOpenLibraryKind(kindRaw) ? { kind: kindRaw } : {}),
        q: query.q ?? '',
        offset: Number.isInteger(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0,
        limit: Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 1000) : 200,
    };
}

/** 文库清单（只给索引·筛与分页都在服务端）。现在只开世界观一类：
 *  **世界观只列 JSON 那一本**（`实验/storygraph-试点/facts/世界观.json`）：原 md 不再列、不再渲（负责人 2026-11-25：
 *  两套渲染不共存）。规则本体／规则索引／写作标准库整类不进读链（§5 第 11 条·开关在契约 `libraryOpenKinds`）。
 *  停用类硬送 `kind` 参数＝契约层就回 400（`libraryRequestSchema` 只认开着的那几类）。 */
export function librarySlice(ctx: ServerContext, query: Record<string, string>): LibrarySlice {
    const scanned = listLibrary(ctx.registry, ctx.handle)
        .filter((row) => row.kind !== 'worldview')
        .concat(storyGraphRulesRows(ctx));
    return assembleLibrarySlice({ rows: scanned, ...toRequest(query) });
}

/** 规则层的 StoryGraph 档（世界观）→ 文库清单行（`worldview` 一栏）。 */
function storyGraphRulesRows(ctx: ServerContext): LibraryRow[] {
    return listStoryGraphRules(ctx.handle).map((one) => ({
        path: one.path,
        kind: 'worldview' as const,
        name: `${one.title}.json`,
        heads: one.heads,
        size: one.size,
        mtimeMs: one.mtimeMs,
    }));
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

/** 读一份文库 md（命中走有界 LRU·指纹不符就重读）。 */
function readCached(ctx: ServerContext, rel: string): LibraryFileRead {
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
            return cached.read;
        }
    }
    const read = readLibraryFile(ctx.registry, ctx.handle, rel);
    if (read.kind === 'ok' && stamp !== '') {
        fileCache.set(rel, { read, stamp });
    }
    return read;
}

/** 一份 md 的全文（点开才读·三种结果各自折成界面要的东西）。
 *  StoryGraph 试点里的世界观档（`实验/storygraph-试点/facts/世界观.json`）也走这一口：
 *  它跟 md 世界观同一屏，只是载体是 JSON——`doc` 给整份契约形状，`text` 给原始 JSON 文本（原文页签用）。 */
export function libraryFile(ctx: ServerContext, rel: string): LibraryFileView {
    if (isStoryGraphPath(rel)) {
        return storyGraphFile(ctx, rel);
    }
    return unwrap(readCached(ctx, rel));
}

/** 试点世界观档的读数（`doc` ＝ JSON 解出来的整份对象）。
 *  限制：件坏了解不出 JSON ＝ **显性报错**（不能静默回 `doc: null` 让屏上说「还不是结构化档」）：
 *        真机 2026-11-28 报的是「世界观页面没内容」，根因就是这一份多了一个尾逗号、整屏只剩「条目 0」。 */
function storyGraphFile(ctx: ServerContext, rel: string): LibraryFileView {
    const text = readStoryGraphText(ctx.handle, rel);
    if (text === null) {
        throw new ClientRequestError(404, `文件不存在：${rel}`);
    }
    let doc: Record<string, unknown> | null = null;
    try {
        const parsed: unknown = JSON.parse(text);
        doc = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
    } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        throw new ClientRequestError(500, `这一份 JSON 解析不了（文件坏了，不是没内容）：${rel}｜${why}`);
    }
    const lines = text.endsWith('\n') ? text.slice(0, -1).split('\n').length : text.split('\n').length;
    return {
        path: rel,
        kind: 'worldview',
        text,
        lines,
        size: Buffer.byteLength(text, 'utf8'),
        bom: text.charCodeAt(0) === 0xfeff,
        doc,
        rev: digest(text),
    };
}

/** 三种结果各自折成界面要的东西（拒读 403／缺件 404 的原话只在这一处）。 */
function unwrap(read: LibraryFileRead): LibraryFileView {
    if (read.kind === 'forbidden') {
        throw new ClientRequestError(
            403,
            `这一份不在可读范围（只读登记里开着的 md 载体：世界观设定/·规则库／标准库本期停用·§5 第 11 条）：${read.path}`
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
        doc: null,
        rev: read.rev,
    };
}

/** 单文缓存体检读数（自检面呈读数用·不是验收结论）。 */
export function fileCacheStats(): { entries: number; bytes: number; hits: number; misses: number; evictions: number } {
    return fileCache.stats();
}

/** 这一张卡还被哪些章件指着（旧基线 `asset_referenced` 同口径：章件原文里出现这张卡的文件名·不带扩展）。
 *  章件路径走句柄按当前书现算（`dataFileOf`）——书建在库外时章件在那一本目录下，按项目根拼就扫到空处。 */
function assetReferencedHits(ctx: ServerContext, name: string): string[] {
    const hits: string[] = [];
    if (name === '') {
        return hits;
    }
    for (const entry of ctx.registry.entries) {
        if (entry.file.includes('{chapter}') === false) {
            continue;
        }
        for (const chapter of ctx.registry.chaptersOf(entry.kind)) {
            try {
                const abs = ctx.handle.dataFileOf(entry.kind, chapter);
                if (statSync(abs).isFile() && readFileSync(abs, 'utf8').includes(name)) {
                    hits.push(`${entry.dir}/${entry.file.replace('{chapter}', chapter)}`);
                }
            } catch {
                // 这一份取不到就当没指（不静默放行：还有一整条引用闭合在端口这一处）。
            }
        }
    }
    return hits;
}

/** 这一份删落在哪个绝对路径（与读侧同一把尺）：`资产库/` 按当前书；其余先在当前书目录里找
 *  （书建在库外时章级件就在那一本目录下），找不到再按项目句柄找。越出这两条边界＝拒。 */
function insideOrSame(candidate: string, base: string): boolean {
    const rel = path.relative(base, candidate);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function resolveDataFileAbs(ctx: ServerContext, rel: string): string {
    if (rel.startsWith('资产库/')) {
        try {
            return absOfGraphDocPath(ctx.handle, rel);
        } catch {
            throw new ClientRequestError(403, `这一份不在当前书目录里（资产库按当前书解析）：${rel}`);
        }
    }
    if (/^[A-Za-z]:[\\/]/.test(rel) || rel.startsWith('/')) {
        const abs = path.resolve(rel);
        if (!insideOrSame(abs, ctx.handle.bookDirAbs()) && !insideOrSame(abs, ctx.handle.rootAbs)) {
            throw new ClientRequestError(403, `这一份不在这个项目（或这本书）里：${rel}`);
        }
        return abs;
    }
    try {
        const bookAbs = ctx.handle.bookFileOf(rel);
        if (existsSync(bookAbs)) {
            return bookAbs;
        }
    } catch {
        // 没定当前书（句柄还在项目根）：往下按项目句柄找。
    }
    try {
        return ctx.handle.absOf(rel);
    } catch {
        throw new ClientRequestError(403, `这一份不在这个项目里：${rel}`);
    }
}

/** 条目删除＝归档（统一管道·旧 `/api/fileop` 同口径）：登记里的数据件都走这一条，md／json 载体一视同仁，
 *  原件移进备份目录下的 `删除/`（可撤销）。只开可重生资源（契约 `deletableDataKinds`·负责人 2026-11-28 定）。 */
export function fileOpDelete(ctx: ServerContext, request: FileOpRequest): FileOpResult {
    const rel = request.path
        .split('\\')
        .join('/')
        .replace(/^[./]+/, '');
    if (!/\.(json|md)$/.test(rel)) {
        throw new ClientRequestError(400, `要删的得是数据件（json 或 md）：${request.path}`);
    }
    const abs = resolveDataFileAbs(ctx, rel);
    if (path.basename(rel) === worldFileName) {
        // 世界观档不在登记行里（按当前书目录读）·同样属于唯一的真源·不给删。
        throw new ClientRequestError(403, `${notDeletableReason()}：${rel}`);
    }
    const kind = ctx.registry.kindOf(abs);
    if (kind === null) {
        throw new ClientRequestError(403, `这一份不在登记的数据件里，不给删：${rel}`);
    }
    if (!isDeletableDataKind(kind)) {
        throw new ClientRequestError(403, `${notDeletableReason()}：${rel}`);
    }
    if (isLibraryKind(kind) && !isLibraryKindOpen(kind)) {
        throw new ClientRequestError(403, `规则库／标准库本期停用（§5 第 11 条·要恢复走「先补数据再放开」）：${rel}`);
    }
    if (!existsSync(abs) || !statSync(abs).isFile()) {
        throw new ClientRequestError(404, `文件不存在：${rel}`);
    }
    let currentText = '';
    try {
        currentText = readFileSync(abs, 'utf8');
    } catch {
        throw new ClientRequestError(404, `读不到这一份：${rel}`);
    }
    const forced = guardRev(`这一份（${rel}）`, request.rev, digest(currentText), request.force);
    if (request.rev !== '' && request.rev !== digest(currentText) && !forced) {
        throw new ClientRequestError(409, `${rel} 在载入后又被别处改过——先重取再删，不盖别人的改动`, {
            now: digest(currentText),
        });
    }
    const ext = path.extname(rel);
    const base = path.basename(rel, ext);
    if (kind === 'asset') {
        const hits = assetReferencedHits(ctx, base);
        if (hits.length > 0) {
            throw new ClientRequestError(403, `引用未闭合：${hits.slice(0, 4).join('、')} 还在指这张卡`, { hits });
        }
    }
    const archiveRel = `${ctx.handle.file.backup}/删除/${rel}`;
    let targetAbs = ctx.handle.absOf(archiveRel);
    if (existsSync(targetAbs)) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        targetAbs = `${targetAbs.slice(0, -ext.length)}-${stamp}${ext}`;
    }
    mkdirSync(path.dirname(targetAbs), { recursive: true });
    renameSync(abs, targetAbs);
    const archive = ctx.handle.relOf(targetAbs);
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/fileop',
        ok: true,
        status: 200,
        relPath: rel,
        inputs: {
            op: 'delete',
            kind,
            archive,
            ...(request.force ? { force: 'rev-mismatch' } : {}),
        },
    });
    dropFileCache(rel);
    for (const slice of slicesOfDataFile(kind)) {
        ctx.ring.publish({ slice, ids: [rel], kind, origin: 'self', at: Date.now() });
    }
    return { ok: true, op: 'delete', path: rel, archive, forced: request.force };
}

/** 处理器入口：body 再过一次写入契约（写回口宁可多校一次）。 */
function fileOpHandler(ctx: ServerContext, body: Record<string, unknown>): FileOpResult {
    const parsed = fileOpRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return fileOpDelete(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/library', (query) => librarySlice(ctx, query));
    router.get('GET /api/libraryfile', (query) => libraryFile(ctx, query.path ?? ''));
    router.post('POST /api/fileop', (body) => fileOpHandler(ctx, body));
}
