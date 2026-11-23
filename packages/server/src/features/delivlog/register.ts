/** 投递现场日志功能域＝`POST /api/delivlog`：插件每一笔「交给会话」的尝试落一行到 `可视化/事件/投递.jsonl`
 *  （旧基线 `viz_server.py:506 _post_api_delivlog` 同口径·本地诊断件·不进版本库）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  使用时机：会话侧插件不直发平台（判 3 的同源守卫会把 DSH 宿主页发来的请求拒掉），这一笔由页面同源代发。
 *  限制：追加型·不读回；`kind`／`askId`／`sid` 至少要有一样（跨字段条件在这一处校·§8.3 不在形状里嵌 custom）；
 *        文本字段截 300 字（旧基线同尺）；每笔同时往 `写回.jsonl` 落一行留痕（§九「禁静默」）；
 *        时刻用完整 ISO（诊断留痕的口径·不走 `nowStamp()` 的分钟精度）。 */
import { mkdir, appendFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { DelivLogRequest, DelivLogResult } from '@contracts';
import { delivLogRequestSchema } from '@contracts';
import { digest } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 这一份日志的件名与文本字段上限（旧基线同尺）。 */
const logFileName = '投递.jsonl';
const textMax = 300;
/** 现末行指纹只读尾部这么多字节（日志会长·不整份读）。 */
const tailBytes = 8192;

/** 这份日志的现末行指纹（没有＝空串·`guardRev` 遇空 `rev` 本来也不校，这里只是把「有没有」如实给出去）。 */
function tailDigest(fileAbs: string): string {
    let text = '';
    try {
        text = readFileSync(fileAbs, 'utf8');
    } catch {
        return '';
    }
    const tail = text.length > tailBytes ? text.slice(-tailBytes) : text;
    const lines = tail.split('\n').filter((line) => line.trim() !== '');
    const last = lines[lines.length - 1] ?? '';
    return last === '' ? '' : digest(last);
}

/** 落一行投递记录（成／败都记·这一行要能指回那一笔投递）。 */
export async function appendDelivLog(ctx: ServerContext, request: DelivLogRequest): Promise<DelivLogResult> {
    if (request.kind === '' && request.askId === '' && request.sid === '') {
        throw new ClientRequestError(400, 'kind／askId／sid 至少要有一样（这一行要能指回那一笔投递）');
    }
    const fileAbs = path.join(ctx.handle.absOf(ctx.handle.file.events), logFileName);
    const relPath = ctx.handle.relOf(fileAbs);
    const forced = guardRev('这份投递日志', request.rev, tailDigest(fileAbs), request.force);
    const record: Record<string, string | number | boolean> = { t: new Date().toISOString() };
    const texts: readonly (readonly [string, string])[] = [
        ['kind', request.kind],
        ['askId', request.askId],
        ['sid', request.sid],
        ['via', request.via],
        ['reason', request.reason],
        ['note', request.note],
    ];
    for (const [key, value] of texts) {
        const trimmed = String(value ?? '').trim();
        if (trimmed !== '') {
            record[key] = trimmed.slice(0, textMax);
        }
    }
    if (request.ok !== undefined) {
        record.ok = request.ok;
    }
    if (request.words !== undefined) {
        record.words = request.words;
    }
    if (request.got !== undefined) {
        record.got = request.got;
    }
    const line = `${JSON.stringify(record)}\n`;
    try {
        await mkdir(path.dirname(fileAbs), { recursive: true });
        await appendFile(fileAbs, line, 'utf8');
    } catch (error) {
        throw new ClientRequestError(
            500,
            `投递日志落不下去：${error instanceof Error ? error.message : String(error)}`
        );
    }
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/delivlog',
        ok: true,
        status: 200,
        relPath,
        inputs: { kind: record['kind'] ?? '', sid: record['sid'] ?? '', askId: record['askId'] ?? '', force: forced },
    });
    return { ok: true, file: relPath, rev: digest(line), forced };
}

/** 处理器入口：body 再过一次契约（写回口宁可多校一次）。 */
function delivLogHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<DelivLogResult> {
    const parsed = delivLogRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => `${issue.path.join('.')}：${issue.message}`).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return appendDelivLog(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.post('POST /api/delivlog', (body) => delivLogHandler(ctx, body));
}
