/** 系统功能域＝进程读数（含常驻内存·§十七 5 的现场证据入口）与「切片→端点」对照（对照由契约表派生）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：只呈读数不作结论（内存是否够用由负责人判）；对照表不在这里手写，调 `sliceRouteRows()` 由契约表生成。 */
import type { HealthSlice, SliceRoutesSlice } from '@contracts';
import { sliceRouteRows } from '@contracts';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 进程读数：版本、Node 版本、启动时刻、运行时长、常驻内存。 */
export function systemHealth(ctx: ServerContext): HealthSlice {
    return {
        ok: true,
        version: ctx.platformVersion,
        node: process.version,
        startedAt: ctx.startedAt,
        uptimeMs: Math.round(process.uptime() * 1000),
        rssBytes: process.memoryUsage.rss(),
    };
}

/** 切片→端点对照（页面 store 据此取数，不另写一份表）。 */
export function sliceRoutes(): SliceRoutesSlice {
    return { ok: true, slices: [...sliceRouteRows()] };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/health', () => systemHealth(ctx));
    router.get('GET /api/slices', () => sliceRoutes());
}
