/** 变更流客户端＝SSE 长连接＋断线补流与重连（`GET /api/stream`＋`GET /api/events`·环只留最近 500 条）。
 *  使用时机：`ui.ts` 启动时 `start()`；面板不直接碰这里，只通过 store 的订阅感知变化。
 *  限制：`gap: true`＝环里已经放不下，必须整片重取（`onGap` 回调里重取当前章全部切片）；
 *        连接出错不能只关掉就算——那会静默失去实时（旧基线的轮询至少还会再跑）：这里关掉后定时重连、
 *        重连先补流再续订；`stop()`（页面卸载）才是真的停。 */
import type { ChangeEvent } from '@contracts';
import { requestApi } from '@ui/common/requestApi';

export interface FeedHandlers {
    onEvents: (events: ChangeEvent[]) => void;
    onGap: () => void;
}

/** SSE 客户端：维护最后序号、断线重连后先补流再续订。 */
export class FeedClient {
    private _lastSeq = 0;

    private _source: EventSource | null = null;

    private readonly _handlers: FeedHandlers;

    /** 重连间隔（服务端 SSE 帧里写的 `retry: 3000` 同一量级）。 */
    private static readonly _retryMs = 3000;

    /** 真的停了（页面卸载）＝不再重连。 */
    private _stopped = false;

    /** 已排的重连定时器（一个就够·不堆）。 */
    private _retryTimer: number | null = null;

    public constructor(handlers: FeedHandlers) {
        this._handlers = handlers;
    }

    public get lastSeq(): number {
        return this._lastSeq;
    }

    /** 先补 `lastSeq` 之后的事件（覆盖断线窗口），再开 SSE 长连接。
     *  补流失败（服务端还没起）也要排重连，不能只报错一次就永久不连（B-01 同源的那一半）。 */
    public async start(): Promise<void> {
        this._stopped = false;
        try {
            const feed = await requestApi('GET /api/events', { since: this._lastSeq });
            this._lastSeq = feed.seq;
            if (feed.gap) {
                this._handlers.onGap();
            } else if (feed.events.length > 0) {
                this._handlers.onEvents(feed.events);
            }
        } catch (error) {
            this._scheduleRetry();
            throw error;
        }
        // 只关旧连接：拿 `stop()` 关会顺手把 `_stopped` 置 true，`onerror` 里的重连就永远走不到（B-01·9016507 引入以来就是死代码）。
        this._closeSource();
        const source = new EventSource('/api/stream');
        source.onmessage = (message: MessageEvent<string>) => {
            const event = JSON.parse(message.data) as ChangeEvent;
            if (event.seq > this._lastSeq) {
                this._lastSeq = event.seq;
            }
            this._handlers.onEvents([event]);
        };
        source.onerror = () => {
            this._closeSource();
            if (this._stopped) {
                return;
            }
            // 断线不能静默：关掉旧连接、定时重连（重连会先补流再续订·中间的事件不丢）。
            this._scheduleRetry();
        };
        this._source = source;
    }

    /** 真的停（页面卸载）：不再重连，并拆掉已排的重连定时器。 */
    public stop(): void {
        this._stopped = true;
        this._closeSource();
        if (this._retryTimer !== null) {
            window.clearTimeout(this._retryTimer);
            this._retryTimer = null;
        }
    }

    /** 只关连接、不动 `_stopped`（`start()` 换连接与 `onerror` 都走这一份）。 */
    private _closeSource(): void {
        if (this._source !== null) {
            this._source.close();
            this._source = null;
        }
    }

    /** 排一次重连（已停或已排过就不堆）。失败再回这一处，直到连上或页面卸载。 */
    private _scheduleRetry(): void {
        if (this._stopped || this._retryTimer !== null) {
            return;
        }
        this._retryTimer = window.setTimeout(() => {
            this._retryTimer = null;
            void this.start().catch(() => {
                this._scheduleRetry();
            });
        }, FeedClient._retryMs);
    }
}
