/** 骨架功能域＝选型评审台的读与写（`GET /api/skeleton` ＋ `POST /api/skeleton`）。
 *  插槽＝`register(router, ctx)`。
 *  限制：选型与撤回只由负责人在页面上做（契约里 `guard: 'rev'`＝同源守卫＋件指纹两道·AI 与脚本不得代写）；
 *        写盘只动 `choice` 与件级 `updatedAt`，候选与批原样不动；原子写 LF＋写前备份＋留痕；
 *        写完按登记发事件（`skeleton`、`chapters` 两片）。 */
import type {
    ChapterSkeletonFile,
    SkeletonChoiceWriteRequest,
    SkeletonChoiceWriteResult,
    SkeletonOptionView,
    SkeletonSlice,
} from '@contracts';
import { slicesOfDataFile, skeletonChoiceWriteRequestSchema, toChapterRef } from '@contracts';
import {
    assembleSkeletonSlice,
    atomicWriteLf,
    digest,
    normalizeSkeletonOption,
    nowStamp,
    planSkeletonChoice,
    renderJson,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 本章骨架切片（缺骨架件＝404·由派发层折）。 */
export async function skeletonSlice(ctx: ServerContext, chapterRaw: string): Promise<SkeletonSlice | null> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        return null;
    }
    // 一次读齐两份基准（D-32 连带）：视图给投影、原物给件级锁。
    const read = await ctx.store.readBoth('skeleton', chapter);
    const slice = assembleSkeletonSlice({ chapter, skeleton: read.view });
    // 锁的取样基准＝件里原物（与写回侧 `digest(current)` 同一份·判 2／D-32）。
    return { ...slice, rev: digest(read.raw) };
}

/** 归一后的候选（写回结果直接回给页面·省一次重取）。 */
function viewOptions(file: ChapterSkeletonFile): SkeletonOptionView[] {
    const rows: SkeletonOptionView[] = [];
    const options = file.options ?? [];
    for (let index = 0; index < options.length; index += 1) {
        const view = normalizeSkeletonOption(options[index], index);
        if (view !== null) {
            rows.push(view);
        }
    }
    return rows;
}

/** 定下或撤回选型（只页面同源·带件指纹）。 */
export async function writeSkeletonChoice(
    ctx: ServerContext,
    request: SkeletonChoiceWriteRequest
): Promise<SkeletonChoiceWriteResult> {
    const absPath = ctx.handle.dataFileOf('skeleton', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('skeleton', request.chapter)) {
        throw new ClientRequestError(404, `这一章还没有骨架件：${relPath}`);
    }
    // 改写这份件时读的是件里原物（不套契约默认值）：不然一次选型就给 4 份候选的 22 拍各添上默认字段。
    const rawSkeleton = await ctx.store.readKindRaw('skeleton', request.chapter);
    const current: ChapterSkeletonFile = rawSkeleton.value;
    const nowHash = digest(current);
    let forced = false;
    if (request.rev !== '' && request.rev !== nowHash) {
        if (!request.force) {
            throw new ClientRequestError(409, '这一章的骨架件在载入后又被别处改过——先重取再选，不盖别人的改动', {
                now: nowHash,
            });
        }
        forced = true;
    }
    const plan = planSkeletonChoice({ current, op: request.op, id: request.id, note: request.note, at: nowStamp() });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file, rawSkeleton.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/skeleton',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter: request.chapter,
            op: request.op,
            id: request.id,
            dropped: plan.dropped,
            attempts: written.attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('skeleton')) {
        ctx.ring.publish({ slice, ids: [request.chapter], kind: 'skeleton', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        chapter: request.chapter,
        choice: plan.choice,
        options: viewOptions(plan.file),
        dropped: plan.dropped,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced,
    };
}

/** 处理器入口：body 再过一次写入契约（拿品牌与窄化·写回口宁可多校一次）。 */
function choiceHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<SkeletonChoiceWriteResult> {
    const parsed = skeletonChoiceWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return writeSkeletonChoice(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/skeleton', (query) => skeletonSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/skeleton', (body) => choiceHandler(ctx, body));
}
