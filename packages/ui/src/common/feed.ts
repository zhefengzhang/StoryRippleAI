/** 变更流客户端＝SSE 长连接＋断线补流（`GET /api/stream`＋`GET /api/events`·环只留最近 500 条）。
 *  使用时机：`ui.ts` 启动时 `start()`；面板不直接碰这里，只通过 store 的订阅感知变化。
 *  限制：`gap: true`＝环里已经放不下，必须整片重取（`onGap` 回调里重取当前章全部切片）；
 *        页面卸载（`beforeunload`／热替换）时调 `stop()` 关掉连接。 */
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

    public constructor(handlers: FeedHandlers) {
        this._handlers = handlers;
    }

    public get lastSeq(): number {
        return this._lastSeq;
    }

    /** 先补 `lastSeq` 之后的事件（覆盖断线窗口），再开 SSE 长连接。 */
    public async start(): Promise<void> {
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
        };
        this._source = source;
    }

    public stop(): void {
        if (this._source !== null) {
            this._source.close();
            this._source = null;
        }
    }
}
