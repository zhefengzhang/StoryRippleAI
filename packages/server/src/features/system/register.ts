/** 系统功能域＝进程读数（含常驻内存·§十七 5 的现场证据入口）与「切片→端点」对照（对照由契约表派生）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：只呈读数不作结论（内存是否够用由负责人判）；对照表不在这里手写，调 `sliceRouteRows()` 由契约表生成。 */
import type { ContractRowView, ContractTableSlice, HealthSlice, SliceRoutesSlice } from '@contracts';
import { apiRowsByRoute, sliceRouteRows } from '@contracts';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ServerContext } from '@server/context';
import { gzipCacheStats } from '@server/http/gzipBody';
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
        watcher: ctx.watcher.stats(),
        staticGzip: gzipCacheStats(),
        dataCache: ctx.store.cacheStats(),
    };
}

/** 切片→端点对照（页面 store 据此取数，不另写一份表）。 */
export function sliceRoutes(): SliceRoutesSlice {
    return { ok: true, slices: [...sliceRouteRows()] };
}

/** 全链路契约表原样外呈：路由·守卫·写哪些数据件·刷哪些切片·处理器（并现场核对在不在盘上）·用例。
     调用链可读只靠这一份（页面不另写一份表）·与 `ci:arch` 的处理器存在性核对同一项。 */
export function contractTable(ctx: ServerContext): ContractTableSlice {
    const rows: ContractRowView[] = [];
    for (const row of apiRowsByRoute) {
        rows.push({
            key: row.key,
            route: row.route,
            method: row.method,
            guard: row.guard,
            writes: [...row.writes],
            slices: [...row.slices],
            handler: row.handler,
            handlerExists: existsSync(path.join(ctx.platformRootAbs, row.handler)),
            usecase: row.usecase,
            note: row.note ?? '',
        });
    }
    return { ok: true, rows };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/health', () => systemHealth(ctx));
    router.get('GET /api/slices', () => sliceRoutes());
    router.get('GET /api/contract', () => contractTable(ctx));
}
