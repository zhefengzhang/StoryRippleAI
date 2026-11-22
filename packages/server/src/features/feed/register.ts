/** 变更流功能域＝断线补事件（`GET /api/events`）与 SSE 长连接（`GET /api/stream`）。
 *  插槽＝`register(router, ctx)`。
 *  限制：环只留最近 `eventRingCap` 条，补不到时回 `gap: true`（客户端整片重取）；
 *        SSE 在 `req.on('close')` 里必须注销订阅＋清心跳（订阅闭包不注销＝泄漏·§十七 5）。 */
import type { ChangeEvent } from '@contracts';
import type { ServerContext } from '@server/context';
import type { GetHandler, Router } from '@server/http/router';

interface EventsFeed {
    ok: true;
    seq: number;
    gap: boolean;
    events: ChangeEvent[];
}

const heartbeatMs = 25000;

/** 取 `since` 之后的事件（`seq`＝服务端当前最新序号·客户端据此续订）。 */
export function eventsSince(ctx: ServerContext, since: number): EventsFeed {
    const picked = ctx.ring.since(since);
    return { ok: true, seq: ctx.ring.lastSeq, gap: picked.gap, events: picked.events };
}

/** SSE：每一帧一个 `changeEvent`；返回 undefined＝处理器已接管响应（路由不再写 JSON）。 */
/** 事件流长连接（SSE）：导出来是为了契约表的 `usecase: 'subscribeFeed'` 能真对上（闸门 D-21）。 */
export const subscribeFeed: GetHandler = (query, req, res, ctx) => {
    res.statusCode = 200;
    res.setHeader('content-type', 'text/event-stream; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('connection', 'keep-alive');
    res.setHeader('x-accel-buffering', 'no');
    res.write('retry: 3000\n\n');
    const unsubscribe = ctx.ring.subscribe((event) => {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
    });
    const heartbeat = setInterval(() => {
        res.write(': ping\n\n');
    }, heartbeatMs);
    req.on('close', () => {
        clearInterval(heartbeat);
        unsubscribe();
        ctx.logger.info('SSE 已注销', { listeners: ctx.ring.listenerCount });
    });
    ctx.logger.info('SSE 建立', { since: query.since ?? '0', listeners: ctx.ring.listenerCount });
    return undefined;
};

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/events', (query) => eventsSince(ctx, Number(query.since ?? 0)));
    router.get('GET /api/stream', subscribeFeed);
}
