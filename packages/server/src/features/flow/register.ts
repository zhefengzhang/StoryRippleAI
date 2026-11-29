/** 流程功能域＝本章十一歩切片与事务翻状态（`GET /api/flow` ＋ `POST /api/flowstep`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：翻状态只页面同源（契约里 `guard: 'rev'`＝同源守卫＋实体指纹检查两道）；
 *        写回带 `rev`＝页面拿到的事务指纹，与现值不符＝409（把现值一并回给页面·不默吞别处的改动），
 *        页面已提醒过仍要写才带 `force`（强写也在留痕里记一笔）；
 *        写盘走原子写 LF＋写前备份，成败都落 `写回.jsonl`；写完按登记发事件（带被改的事务 id）。 */
import type { ChapterFlowFile, FlowSlice, FlowWriteRequest, FlowWriteResult } from '@contracts';
import { flowWriteRequestSchema, slicesOfDataFile } from '@contracts';
import {
    assembleFlowSlice,
    atomicWriteLf,
    defaultJsonStyle,
    flowTaskHash,
    nowStamp,
    planFlowWrite,
    renderJson,
} from '@runtime';
import { toChapterRef } from '@contracts';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 本章流程切片（缺流程件＝404·由派发层折）。 */
export async function flowSlice(ctx: ServerContext, chapterRaw: string): Promise<FlowSlice | null> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        return null;
    }
    // 一次读齐两份基准（D-32 连带）：视图给投影、原物给锁——同一份件不读两遍。
    const read = await ctx.store.readBoth('flow', chapter);
    const slice = assembleFlowSlice({ chapter, flow: read.view });
    // 锁的取样基准＝件里原物（与写回侧同一份·判 2／D-32）：视图套过契约默认值，
    // 件里缺可选字段时两份指纹不同，页面带来的 `rev` 会永远 409。
    // 原物可能整格缺（老件没写 `steps`／某步没写 `tasks`）：缺格按空表算，否则一次读切片就 500。
    const rawTasks = new Map(
        (read.raw.steps ?? []).flatMap((step) => step.tasks ?? []).map((task) => [task.tid, task] as const)
    );
    return {
        ...slice,
        steps: slice.steps.map((step) => ({
            ...step,
            tasks: step.tasks.map((task) => ({ ...task, h: flowTaskHash(rawTasks.get(task.tid) ?? task) })),
        })),
    };
}

/** 翻一条事务状态（旧基线 `set_flowstep` 同口径·守卫与写盘在这里）。 */
export async function writeFlowStep(ctx: ServerContext, request: FlowWriteRequest): Promise<FlowWriteResult> {
    const absPath = ctx.handle.dataFileOf('flow', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    const raw = ctx.store.exists('flow', request.chapter) ? await ctx.store.readKindRaw('flow', request.chapter) : null;
    const current: ChapterFlowFile | null = raw === null ? null : raw.value;
    const style = raw === null ? defaultJsonStyle : raw.style;

    // 实体级乐观锁：页面带来的 `rev` 与现值不符＝409（没带＝不校·兼容只读调用方）。
    let forced = false;
    if (current !== null && request.rev !== '') {
        const hit = (current.steps ?? []).flatMap((step) => step.tasks ?? []).find((task) => task.tid === request.tid);
        const now = hit === undefined ? '' : flowTaskHash(hit);
        if (now !== '' && request.rev !== now) {
            if (!request.force) {
                throw new ClientRequestError(
                    409,
                    `事务 ${request.tid} 在载入后又被别处改过——先重取再改，不盖别人的改动`,
                    {
                        now,
                    }
                );
            }
            forced = true;
        }
    }

    const plan = planFlowWrite({
        relPath,
        current,
        tid: request.tid,
        state: request.state,
        evidence: request.evidence ?? null,
        at: nowStamp(),
    });
    if (plan.ok === false) {
        throw new ClientRequestError(400, plan.reason);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file, style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/flowstep',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter: request.chapter,
            tid: request.tid,
            state: request.state,
            // 证据写了多少字（不带这个字段＝本次没动证据·清空记 0）
            ...(request.evidence !== undefined ? { evidenceChars: request.evidence.length } : {}),
            attempts: written.attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('flow')) {
        ctx.ring.publish({ slice, ids: [request.tid], kind: 'flow', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        rel: relPath,
        chapter: request.chapter,
        tid: request.tid,
        state: request.state,
        task: { ...plan.task, h: flowTaskHash(plan.task) },
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? null : ctx.handle.relOf(written.backupAbs),
        forced,
    };
}

/** 处理器入口：body 再过一次写入契约（拿品牌与窄化·写回口宁可多校一次）。 */
export function flowWriteHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<FlowWriteResult> {
    const parsed = flowWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return writeFlowStep(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/flow', (query) => flowSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/flowstep', (body) => flowWriteHandler(ctx, body));
}
