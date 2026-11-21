/** 写回留痕：每一笔写回尝试落一行 `<events>/写回.jsonl`（本地诊断件·不进版本库·§九「禁静默」的底座）。
 *  使用时机：写回管道的成功与失败都记一行（失败必带路由、路径与关键入参），界面红字同源。
 *  限制：这一件只追加、不读回（读它靠人·不是靠代码）；写留痕本身失败＝记日志，不得把原操作判成失败。 */
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createLogger, type Logger } from '@runtime/core';

/** 留痕行：时间＋路由＋成败＋状态码＋项目内路径＋错误＋关键入参（不落正文全文）。 */
export interface JournalRecord {
    at: string;
    route: string;
    ok: boolean;
    status?: number;
    relPath?: string;
    error?: string;
    /** 关键入参（不落正文全文·只落身份与长度）。 */
    inputs?: Record<string, string | number | boolean | null>;
}

/** 写回留痕器：往 `<events>/写回.jsonl` 追加一行；留痕自身失败只记日志，不推翻原操作结果。 */
export class WriteJournal {
    private readonly _fileAbs: string;

    private readonly _logger: Logger;

    private _dirReady: boolean;

    public constructor(eventsDirAbs: string, file: string = '写回.jsonl', logger: Logger = createLogger('journal')) {
        this._fileAbs = path.join(eventsDirAbs, file);
        this._logger = logger;
        this._dirReady = false;
    }

    public get fileAbs(): string {
        return this._fileAbs;
    }

    public async append(record: JournalRecord): Promise<void> {
        const line = JSON.stringify(record) + '\n';
        try {
            if (!this._dirReady) {
                await mkdir(path.dirname(this._fileAbs), { recursive: true });
                this._dirReady = true;
            }
            await appendFile(this._fileAbs, line, 'utf8');
        } catch (error) {
            this._logger.error('写回留痕失败', {
                file: this._fileAbs,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }
}
