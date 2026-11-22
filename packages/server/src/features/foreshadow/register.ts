/** 伏笔功能域＝伏笔账（md 表是本体）的切片与写回：`GET /api/foreshadow`、`POST /api/foreshadow`。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：载体是 md（不是 json）——按 `项目.json` 的行拿到路径后按字节读，解析与排写只在 `@runtime` 的 `foreshadowTable` 一处；
 *        写回只页面同源＋行指纹（旧基线 403「伏笔状态只由负责人在页面上翻（AI 会话不改）」·派发层按契约 `guard: 'rev'` 挡同源）；
 *        落盘只换那一行、写前先备份（备份目录与命名同其余写回口）·每笔尝试落 `写回.jsonl`；
 *        缺登记件＝404（旧基线同句「伏笔账读不出：…」）。 */
import { existsSync, readFileSync } from 'node:fs';
import type { ForeshadowSlice, ForeshadowState, ForeshadowWriteRequest, ForeshadowWriteResult } from '@contracts';
import { foreshadowWriteRequestSchema, slicesOfDataFile } from '@contracts';
import { atomicWriteLf, digest, parseForeshadowTable, planForeshadowWrite } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

interface ForeshadowFile {
    readonly abs: string;
    readonly rel: string;
    readonly text: string;
}

/** 按字节读伏笔账原文（md·BOM 原样留着：写回要除那一行外一字不动·旧基线 `read_text`/`write_lf` 也不改 BOM）。 */
function readForeshadow(ctx: ServerContext): ForeshadowFile {
    const abs = ctx.handle.dataFileOf('foreshadow');
    const rel = ctx.handle.relOf(abs);
    if (!existsSync(abs)) {
        throw new ClientRequestError(404, `伏笔账读不出：${rel}`);
    }
    return { abs, rel, text: readFileSync(abs, 'utf8') };
}

/** 伏笔切片：按列位解析的行＋四态计数＋整件指纹（计数只算一次·不落第二份）。 */
export function foreshadowSlice(ctx: ServerContext): ForeshadowSlice {
    const file = readForeshadow(ctx);
    const table = parseForeshadowTable(file.text);
    const countOf = (state: ForeshadowState): number => table.rows.filter((row) => row.state === state).length;
    return {
        file: file.rel,
        rows: table.rows,
        open: countOf('open'),
        advancing: countOf('advancing'),
        closed: countOf('closed'),
        voided: countOf('voided'),
        skippedLines: table.skippedLines,
        rev: digest(file.text),
    };
}

/** 翻标记／改条目文本／删一行：只动那一行，其余字节原样（旧基线 `_post_api_foresh` 三个分支的对应实现）。 */
export async function writeForeshadow(
    ctx: ServerContext,
    request: ForeshadowWriteRequest
): Promise<ForeshadowWriteResult> {
    const file = readForeshadow(ctx);
    const plan = planForeshadowWrite({
        text: file.text,
        id: request.id,
        op: request.op,
        ...(request.state === undefined ? {} : { state: request.state }),
        content: request.text,
        rev: request.rev,
    });
    if (plan.conflict && !request.force) {
        throw new ClientRequestError(409, `伏笔 ${request.id} 那一行在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowHash,
        });
    }
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(file.abs, plan.newText, {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: file.rel,
    });
    const forced = plan.conflict && request.force;
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/foreshadow',
        ok: true,
        status: 200,
        relPath: file.rel,
        inputs: {
            id: request.id,
            op: request.op,
            ...(request.state === undefined ? {} : { state: request.state }),
            ...(forced ? { force: 'rev-mismatch' } : {}),
            attempts: written.attempts,
        },
    });
    for (const slice of slicesOfDataFile('foreshadow')) {
        ctx.ring.publish({ slice, ids: [request.id], kind: 'foreshadow', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        file: file.rel,
        id: request.id,
        row: plan.row,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced,
    };
}

/** 处理器入口：body 再过一次写入契约（写回口宁可多校一次）。 */
function foreshadowHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<ForeshadowWriteResult> {
    const parsed = foreshadowWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeForeshadow(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/foreshadow', () => foreshadowSlice(ctx));
    router.post('POST /api/foreshadow', (body) => foreshadowHandler(ctx, body));
}
