/** 图查询端点（`GET /api/graph`）＝`GET /api/assets` 之外的第二条读口：面向上层查询的图切片。
 *  插槽＝`register(router, ctx)`。
 *  口径：`asOf` 必须带（空串＝全书·时间切片在调用侧强制）；`depth` 硬上限 2、邻域预算在 `buildGraph`
 *        里定死（每跳每父 20／硬上限 400／枢纽只标记不展开）；`includeVisibility` 默认 `written`；
 *        世界观（ruleset）不进载荷，切片只给 `worldview` 指针（边界见 `docs/storygraph-scope.md`）；
 *        多余的查询参数静默忽略（与 CLI 同一口径·退役参数不留提示）。
 *  限制：图从盘上现读现建（试点那 11 份事实档 + 3 份章件 + 角色库「已入文」那 18 份旧形状档·
 *        读链只在 `runtime/data/storyGraphIndex.ts` 一处）；这一版不缓存——缓存键要带
 *        「哪些档改过」，等其余章节也转 JSON 之后再说。折叠成切片的逻辑不在这一层（`queryGraph` 那份与 CLI 共用）。 */
import type { GraphSlice } from '@contracts';
import { graphRequestSchema } from '@contracts';
import { loadStoryGraphInputs, queryGraph } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 一次查询的入口（入参先过契约：`depth` 越界与 `mode` 拼错都在这里折成 400）。 */
export function graphSlice(ctx: ServerContext, query: Record<string, string>): GraphSlice {
    const parsed = graphRequestSchema.safeParse(query);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return queryGraph(loadStoryGraphInputs(ctx.handle.rootAbs, ctx.handle.bookDirAbs()), parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/graph', (query) => graphSlice(ctx, query));
}
