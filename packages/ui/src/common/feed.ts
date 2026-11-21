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

    public constructor(handlers: FeedHandlers) {
        this._handlers = handlers;
    }

    public get lastSeq(): number {
        return this._lastSeq;
    }

    /** 先补 `lastSeq` 之后的事件（覆盖断线窗口），再开 SSE 长连接。 */
    public async start(): Promise<void> {
        this._stopped = false;
        const feed = await requestApi('GET /api/events', { since: this._lastSeq });
        this._lastSeq = feed.seq;
        if (feed.gap) {
            this._handlers.onGap();
        } else if (feed.events.length > 0) {
            this._handlers.onEvents(feed.events);
        }
        this.stop();
        const source = new EventSource('/api/stream');
        source.onmessage = (message: MessageEvent<string>) => {
            const event = JSON.parse(message.data) as ChangeEvent;
            if (event.seq > this._lastSeq) {
                this._lastSeq = event.seq;
            }
            this._handlers.onEvents([event]);
        };
        source.onerror = () => {
            source.close();
            this._source = null;
            if (this._stopped) {
                return;
            }
            // 断线不能静默：关掉旧连接、定时重连（重连会先补流再续订·中间的事件不丢）。
            window.setTimeout(() => {
                void this.start().catch(() => undefined);
            }, FeedClient._retryMs);
        };
        this._source = source;
    }

    public stop(): void {
        this._stopped = true;
        if (this._source !== null) {
            this._source.close();
            this._source = null;
        }
    }
}
