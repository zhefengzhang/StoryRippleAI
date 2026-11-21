/** JSON 数据件的读入口：按登记取路径 → 读盘 → `safeParse` → 类型化（§十四 1·不合契约不得进业务）。
 *  使用时机：投影层与用例都经这一件取数；md 载体的种类走只读文本（`readText`），不校形状。
 *  限制：读失败＝抛错带路径与 schema 问题清单（界面显性报错·禁静默）；这里不写盘（写盘归写回管道）。 */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { hasDataFileSchema, schemaOfDataFile, type DataFileValue, type JsonDataFileKind } from '@contracts';
import { createLogger, type Logger } from '@runtime/core';
import { detectJsonStyle, type JsonStyle, type ProjectHandle } from '@runtime/infra';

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

/** JSON 数据件读器：路径由项目句柄给、形状由契约校、失败即抛（这一层不写盘·写盘归写回管道）。 */
export class JsonDataStore {
    private readonly _handle: ProjectHandle;

    private readonly _logger: Logger;

    public constructor(handle: ProjectHandle, logger: Logger = createLogger('data')) {
        this._handle = handle;
        this._logger = logger;
    }

    public exists(kind: JsonDataFileKind, chapter?: string): boolean {
        return existsSync(this._handle.dataFileOf(kind, chapter));
    }

    public async readText(absPath: string): Promise<string> {
        return await readFile(absPath, 'utf8');
    }

    public async readJson(absPath: string): Promise<unknown> {
        const text = await this._readText(absPath);
        try {
            const parsed: unknown = JSON.parse(text);
            return parsed;
        } catch (error) {
            this._logger.error('JSON 解析失败', { path: this._handle.relOf(absPath) });
            throw new DataContractError(this._handle.relOf(absPath), `JSON 解析失败：${String(error)}`);
        }
    }

    /** 读盘（缺件＝`DataFileMissingError`）：回件里文本（排版样式与解析都交给调用侧）。 */
    private async _readText(absPath: string): Promise<string> {
        if (!existsSync(absPath)) {
            this._logger.warn('数据件不存在', { path: this._handle.relOf(absPath) });
            throw new DataFileMissingError(this._handle.relOf(absPath));
        }
        return await readFile(absPath, 'utf8');
    }

    /** 按种类读并过契约：返回值带类型（`DataFileValue<K>`），调用方不再 `as`。 */
    public async readKind<K extends JsonDataFileKind>(
        kind: K,
        chapter?: string
    ): Promise<{ absPath: string; relPath: string; value: DataFileValue<K> }> {
        const read = await this._readChecked(kind, chapter);
        return { absPath: read.absPath, relPath: read.relPath, value: read.parsed as DataFileValue<K> };
    }

    /** 按种类读并过契约，但返回**件里原物**（不套 schema 默认值）。
     *  使用时机：写回口要改写这份件时用这一条——契约只校不改，落盘才不会往旧件里添键
     *  （否则第一次写就给 60 条批注各添上默认字段·版本库 diff 成倍爆量·§8.5）。投影与用例仍走 `readKind`。 */
    public async readKindRaw<K extends JsonDataFileKind>(
        kind: K,
        chapter?: string
    ): Promise<{ absPath: string; relPath: string; value: DataFileValue<K>; style: JsonStyle }> {
        const read = await this._readChecked(kind, chapter);
        return { absPath: read.absPath, relPath: read.relPath, value: read.raw as DataFileValue<K>, style: read.style };
    }

    /** 读盘＋过契约（两个读法共用的那一段）。 */
    private async _readChecked<K extends JsonDataFileKind>(
        kind: K,
        chapter?: string
    ): Promise<{ absPath: string; relPath: string; raw: unknown; parsed: unknown; style: JsonStyle }> {
        if (!hasDataFileSchema(kind)) {
            throw new DataContractError(String(kind), '这一类数据件本期没有 JSON 契约（md 载体走只读文本）');
        }
        const absPath = this._handle.dataFileOf(kind, chapter);
        const relPath = this._handle.relOf(absPath);
        const text = await this._readText(absPath);
        let raw: unknown;
        try {
            raw = JSON.parse(text);
        } catch (error) {
            this._logger.error('JSON 解析失败', { path: relPath });
            throw new DataContractError(relPath, `JSON 解析失败：${String(error)}`);
        }
        const parsed = schemaOfDataFile(kind).safeParse(raw);
        if (!parsed.success) {
            const issues = parsed.error.issues
                .slice(0, 8)
                .map((issue) => issue.path.join('.') + '：' + issue.message)
                .join('；');
            this._logger.error('契约校验失败', { path: relPath, issues });
            throw new DataContractError(relPath, issues);
        }
        return { absPath, relPath, raw, parsed: parsed.data, style: detectJsonStyle(text) };
    }
}
