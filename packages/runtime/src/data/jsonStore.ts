/** JSON 数据件的读入口：按登记取路径 → 读盘 → `safeParse` → 类型化（§十四 1·不合契约不得进业务）。
 *  使用时机：投影层与用例都经这一件取数；md 载体的种类走只读文本（`readText`），不校形状。
 *  限制：读失败＝抛错带路径与 schema 问题清单（界面显性报错·禁静默）；这里不写盘（写盘归写回管道）；
 *        解析结果按「绝对路径＋mtime＋size」进有界 LRU（§十七 5：换盘即换键·不需要手工失效），
 *        缓存里的对象只给读侧用（投影不改它）；写回口一律走 `readKindRaw`＝不缓存、每次现读件里原物。
 *        读入口对「JSON 解析失败」等 120 ms 重读重试一次（扫盘 watcher 可能在大件写一半时读到半截件·§4 B）。 */
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { hasDataFileSchema, schemaOfDataFile, type DataFileValue, type JsonDataFileKind } from '@contracts';
import { BoundedLru, createLogger, type Logger } from '@runtime/core';
import { detectJsonStyle, type JsonStyle, type ProjectHandle } from '@runtime/infra';

/** 解析失败后重读重试的等待（毫秒）：大件写到一半被读到·几毫秒后那份件就是好的。 */
const parseRetryDelayMs = 120;

/** 数据件不合契约时报的错：带项目内相对路径与 schema 问题清单（界面显性报错·禁静默）。 */
export class DataContractError extends Error {
    public readonly relPath: string;

    public constructor(relPath: string, detail: string) {
        super(`数据件不合契约：${relPath}｜${detail}`);
        this.name = 'DataContractError';
        this.relPath = relPath;
    }
}

/** 登记里的路径在盘上不存在（区别于「不合契约」：这一类回 404·不是 500）。 */
export class DataFileMissingError extends Error {
    public readonly relPath: string;

    public constructor(relPath: string) {
        super(`数据件不存在：${relPath}`);
        this.relPath = relPath;
        this.name = 'DataFileMissingError';
    }
}

/** 缓存的一条：解析后（过契约）与件里原物两份＋排版样式＋按原文字节计费。 */
interface ParsedEntry {
    readonly raw: unknown;
    readonly parsed: unknown;
    readonly style: JsonStyle;
    readonly bytes: number;
}

/** 一次读的结果（两个读法共同的返回形状）。 */
interface ReadResult {
    readonly absPath: string;
    readonly relPath: string;
    readonly raw: unknown;
    readonly parsed: unknown;
    readonly style: JsonStyle;
}

/** JSON 数据件读器：路径由项目句柄给、形状由契约校、失败即抛（这一层不写盘·写盘归写回管道）。 */
export class JsonDataStore {
    private readonly _handle: ProjectHandle;

    private readonly _logger: Logger;

    /** 常驻的解析缓存：条数与字节双限（章件一份最多几百 KB·全书六件不会全常驻）。 */
    private readonly _cache: BoundedLru<ParsedEntry>;

    public constructor(handle: ProjectHandle, logger: Logger = createLogger('data')) {
        this._handle = handle;
        this._logger = logger;
        this._cache = new BoundedLru<ParsedEntry>({
            maxEntries: 300,
            // 堆内一个解析过的对象图比原文大得多（本书实测 82 份件≈原文字节的 13 倍），
            // 所以按原文字节×12 计费，上限 18 MB 计费≈真实堆占用（§十七 5：有界、可预测）。
            maxBytes: 18 * 1024 * 1024,
            bytesOf: (entry) => entry.bytes * 12,
        });
    }

    public exists(kind: JsonDataFileKind, chapter?: string): boolean {
        return existsSync(this._handle.dataFileOf(kind, chapter));
    }

    public async readText(absPath: string): Promise<string> {
        return await readFile(absPath, 'utf8');
    }

    public async readJson(absPath: string): Promise<unknown> {
        return (await this._readParsed(absPath)).raw;
    }

    /** 缓存读数（给 `readKind` 用·只读侧）。 */
    public cacheStats(): { entries: number; bytes: number; hits: number; misses: number; evictions: number } {
        return this._cache.stats();
    }

    /** 读盘（缺件＝`DataFileMissingError`）：回件里文本（排版样式与解析都交给调用侧）。 */
    private async _readText(absPath: string): Promise<string> {
        if (!existsSync(absPath)) {
            this._logger.warn('数据件不存在', { path: this._handle.relOf(absPath) });
            throw new DataFileMissingError(this._handle.relOf(absPath));
        }
        return await readFile(absPath, 'utf8');
    }

    /** 读盘＋解析：解析失败时等 120 ms **重读文件**再解析一次·仍失败才抛（watcher 在写一半时读到半截件的场景）。
     *  使用时机：所有需拿件里原物的读口都经这一条（`readJson`／`readKind`／`readKindRaw`／`readBoth`）。
     *  限制：只重试「JSON 解析失败」这一种——契约不合是数据真错、重试没意义（`_validated` 在调用侧、不在这里重试）；
     *        重试必须重读文件文本（同一份半截文本再 `JSON.parse` 一遍必然还失败）；
     *        等待走 `setTimeout` 不阻塞事件循环（同步睡会卡死整个 Node 进程）。 */
    private async _readParsed(absPath: string): Promise<{ text: string; raw: unknown }> {
        const relPath = this._handle.relOf(absPath);
        const text = await this._readText(absPath);
        try {
            return { text, raw: this._parse(relPath, text) };
        } catch (error) {
            if (!(error instanceof DataContractError)) {
                throw error;
            }
            this._logger.warn('JSON 解析失败·重读重试一次', { path: relPath, delayMs: parseRetryDelayMs });
            await new Promise((resolve) => setTimeout(resolve, parseRetryDelayMs));
            const again = await this._readText(absPath);
            return { text: again, raw: this._parse(relPath, again) };
        }
    }

    /** 只做 `JSON.parse`：同步纯函数·不含等待、不重读（重试归上层的 `_readParsed`）。 */
    private _parse(relPath: string, text: string): unknown {
        try {
            const parsed: unknown = JSON.parse(text);
            return parsed;
        } catch (error) {
            this._logger.error('JSON 解析失败', { path: relPath });
            throw new DataContractError(relPath, `JSON 解析失败：${String(error)}`);
        }
    }

    private _validated(kind: JsonDataFileKind, relPath: string, raw: unknown): unknown {
        const parsed = schemaOfDataFile(kind).safeParse(raw);
        if (!parsed.success) {
            const issues = parsed.error.issues
                .slice(0, 8)
                .map((issue) => issue.path.join('.') + '：' + issue.message)
                .join('；');
            this._logger.error('契约校验失败', { path: relPath, issues });
            throw new DataContractError(relPath, issues);
        }
        return parsed.data;
    }

    /** 按种类读并过契约：返回值带类型（`DataFileValue<K>`），调用方不再 `as`。走解析缓存。 */
    public async readKind<K extends JsonDataFileKind>(
        kind: K,
        chapter?: string
    ): Promise<{ absPath: string; relPath: string; value: DataFileValue<K> }> {
        const read = await this._readCached(kind, chapter);
        return { absPath: read.absPath, relPath: read.relPath, value: read.parsed as DataFileValue<K> };
    }

    /** 按种类读并过契约，但返回**件里原物**（不套 schema 默认值）。
     *  使用时机：写回口要改写这份件时用这一条——契约只校不改，落盘才不会往旧件里添键
     *  （否则第一次写就给 60 条批注各添上默认字段·版本库 diff 成倍爆量·§8.5）。投影与用例仍走 `readKind`。
     *  这一条**不走缓存**：调用侧会改这份对象，缓存里的东西必须保持只读。 */
    public async readKindRaw<K extends JsonDataFileKind>(
        kind: K,
        chapter?: string
    ): Promise<{ absPath: string; relPath: string; value: DataFileValue<K>; style: JsonStyle }> {
        const read = await this._readFresh(kind, chapter);
        return { absPath: read.absPath, relPath: read.relPath, value: read.raw as DataFileValue<K>, style: read.style };
    }

    /** 一次读齐两份取样基准：`raw`＝件里原物（写回落盘用·不套契约默认值）、`view`＝过契约后的视图（投影用）。
     *  读侧与写侧同时需要两份时走这一条，不要把同一份件读两遍、解析两遍（D-32 连带的那处浪费）。
     *  返回里带 `raw`，调用侧会改它，所以这一条也**不走缓存**。 */
    public async readBoth<K extends JsonDataFileKind>(
        kind: K,
        chapter?: string
    ): Promise<{
        absPath: string;
        relPath: string;
        raw: DataFileValue<K>;
        view: DataFileValue<K>;
        style: JsonStyle;
    }> {
        const read = await this._readFresh(kind, chapter);
        return {
            absPath: read.absPath,
            relPath: read.relPath,
            raw: read.raw as DataFileValue<K>,
            view: read.parsed as DataFileValue<K>,
            style: read.style,
        };
    }

    private _requireKind(kind: JsonDataFileKind): void {
        if (!hasDataFileSchema(kind)) {
            throw new DataContractError(String(kind), '这一类数据件本期没有 JSON 契约（md 载体走只读文本）');
        }
    }

    /** 走缓存的一次读：键含 mtime 与 size，写盘后自然换键（不需要手工失效）。 */
    private async _readCached<K extends JsonDataFileKind>(kind: K, chapter?: string): Promise<ReadResult> {
        this._requireKind(kind);
        const absPath = this._handle.dataFileOf(kind, chapter);
        const relPath = this._handle.relOf(absPath);
        const stamp = await this._stampOf(absPath);
        const key = `${absPath}|${stamp}`;
        const hit = this._cache.get(key);
        if (hit !== undefined) {
            return { absPath, relPath, raw: hit.raw, parsed: hit.parsed, style: hit.style };
        }
        const { text, raw } = await this._readParsed(absPath);
        const parsed = this._validated(kind, relPath, raw);
        const style = detectJsonStyle(text);
        this._cache.set(key, { raw, parsed, style, bytes: Buffer.byteLength(text) });
        return { absPath, relPath, raw, parsed, style };
    }

    /** 不走缓存的一次读（写回口用）。 */
    private async _readFresh<K extends JsonDataFileKind>(kind: K, chapter?: string): Promise<ReadResult> {
        this._requireKind(kind);
        const absPath = this._handle.dataFileOf(kind, chapter);
        const relPath = this._handle.relOf(absPath);
        const { text, raw } = await this._readParsed(absPath);
        const parsed = this._validated(kind, relPath, raw);
        return { absPath, relPath, raw, parsed, style: detectJsonStyle(text) };
    }

    /** 件的「改过没有」标记（`mtimeMs:size`·缺件＝'missing'）：跨请求的现算结果缓存拿它做键（判 9）。 */
    public stampOf(kind: JsonDataFileKind, chapter?: string): Promise<string> {
        return this._stampOf(this._handle.dataFileOf(kind, chapter));
    }

    private async _stampOf(absPath: string): Promise<string> {
        try {
            const info = await stat(absPath);
            return `${info.mtimeMs}:${info.size}`;
        } catch {
            return 'missing';
        }
    }
}
