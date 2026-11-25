/** 伏笔功能域＝本章伏笔件（`章节创作/{chapter}伏笔.json`）的切片与写回：`GET /api/foreshadow`、`POST /api/foreshadow`。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：载体是 json（负责人 2026-11-26 定·§5 第 10—12 条）——按登记取路径、由 `ctx.store` 读并过契约，
 *        解析与排写只在 `@runtime` 的 `assembleForeshadowSlice`／`planForeshadowWrite` 一处；
 *        读侧与写侧同一份取样基准（判 2）：两边的行指纹都按**件里原物**算，所以读切片也走 `readKindRaw`（契约照校·不套默认值）；
 *        写回只页面同源＋行指纹（派发层按契约 `guard: 'rev'` 挡同源）·落盘只改那一条条目、写前先备份（备份目录与命名同其余写回口）
 *        ·每笔落 `可视化/事件/写回.jsonl`（字段与其余写回口同形：章号／id／op／state／force／attempts）；
 *        缺件＝`DataFileMissingError` → 404（派发层折状态码·不再自己按字节读 md）。 */
import type { ForeshadowRowView, ForeshadowSlice, ForeshadowWriteRequest, ForeshadowWriteResult } from '@contracts';
import { foreshadowWriteRequestSchema, slicesOfDataFile, toChapterRef } from '@contracts';
import { assembleForeshadowSlice, atomicWriteLf, foreshadowRowHash, planForeshadowWrite, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 本章伏笔切片（章号认不出＝400·缺件由派发层回 404）。 */
export async function foreshadowSlice(ctx: ServerContext, chapterRaw: string): Promise<ForeshadowSlice> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        throw new ClientRequestError(400, `章号认不出：${chapterRaw}（要「第N章」或裸章号）`);
    }
    const read = await ctx.store.readKindRaw('foreshadow', chapter);
    return assembleForeshadowSlice({ chapter, relPath: read.relPath, file: read.value });
}

/** 翻状态／改条目文本／删一行：只改那一条条目，其余原样（旧基线 `_post_api_foresh` 三个分支的对应实现）。 */
export async function writeForeshadow(
    ctx: ServerContext,
    request: ForeshadowWriteRequest
): Promise<ForeshadowWriteResult> {
    const chapter = toChapterRef(request.chapter);
    if (chapter === null) {
        throw new ClientRequestError(400, `章号认不出：${request.chapter}（要「第N章」或裸章号）`);
    }
    const read = await ctx.store.readKindRaw('foreshadow', chapter);
    const plan = planForeshadowWrite({
        file: read.value,
        id: request.id,
        op: request.op,
        ...(request.state === undefined ? {} : { state: request.state }),
        content: request.text,
        rev: request.rev,
    });
    if (plan.conflict && !request.force) {
        throw new ClientRequestError(409, `伏笔 ${request.id} 在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowHash,
        });
    }
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(read.absPath, renderJson(plan.file, read.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: read.relPath,
    });
    const forced = plan.conflict && request.force;
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/foreshadow',
        ok: true,
        status: 200,
        relPath: read.relPath,
        inputs: {
            chapter,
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
    const row: ForeshadowRowView | null = plan.row === null ? null : { ...plan.row, h: foreshadowRowHash(plan.row) };
    return {
        ok: true,
        file: read.relPath,
        id: request.id,
        row,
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
            `入参不合契约：${parsed.error.issues
                .map((issue) => issue.path.join('.') + '：' + issue.message)
                .join('；')}`
        );
    }
    return writeForeshadow(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/foreshadow', (query) => foreshadowSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/foreshadow', (body) => foreshadowHandler(ctx, body));
}
