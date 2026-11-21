/** 有界事件环（§12.2）：变更流只留最近 `eventRingCap` 条，写入 O(1)、断线按 `seq` 补、订阅者必须注销。
 *  使用时机：写回管道与 watcher 各调一次 `publish`；SSE 与 `GET /api/events` 读 `since`／`subscribe`。
 *  限制：环外的旧事件被覆盖后不可补（客户端要整片重取）；订阅闭包不注销＝泄漏，SSE 在 `close` 里强制注销。
 *        本文件环境无关（不碰 `node:`），页面侧要复用同一份语义时可直接引。 */
import { eventRingCap, type ChangeEvent } from '@contracts';

export type EventListener = (event: ChangeEvent) => void;
export type Unsubscribe = () => void;

/** 固定容量的环形缓冲：槽位在构造时一次写全，运行期不增删属性（§十七 6）。 */
export class ChangeRing {
    private readonly _slots: (ChangeEvent | null)[];

    private readonly _capacity: number;

    private readonly _listeners: Set<EventListener>;

    private _writeAt: number;

    private _filled: number;

    private _total: number;

    public constructor(capacity: number = eventRingCap) {
        this._capacity = capacity > 0 ? capacity : eventRingCap;
        this._slots = new Array<ChangeEvent | null>(this._capacity).fill(null);
        this._listeners = new Set<EventListener>();
        this._writeAt = 0;
        this._filled = 0;
        this._total = 0;
    }

    /** 发一条事件（`seq` 由环颁发·调用方不自己编号）。 */
    public publish(event: Omit<ChangeEvent, 'seq'>): ChangeEvent {
        this._total += 1;
        const full: ChangeEvent = { ...event, seq: this._total };
        this._slots[this._writeAt] = full;
        this._writeAt = (this._writeAt + 1) % this._capacity;
        if (this._filled < this._capacity) {
            this._filled += 1;
        }
        for (const listener of this._listeners) {
            listener(full);
        }
        return full;
    }

    /** 取 `seq` 之后的事件；环里已经放不下时回 `gap: true`（客户端据此整片重取）。 */
    public since(seq: number): { events: ChangeEvent[]; gap: boolean } {
        const oldest = this._total - this._filled;
        const gap = seq < oldest;
        const events: ChangeEvent[] = [];
        this._collectFrom(this._filled - 1, gap ? 0 : seq, events);
        return { events, gap };
    }

    /** 从环尾往前收集 `seq` 之后的事件（环槽位可能为空·逐槽判）。 */
    private _collectFrom(fromIndex: number, seq: number, into: ChangeEvent[]): void {
        for (let i = fromIndex; i >= 0; i--) {
            const slot = this._slots[(this._writeAt - 1 - i + this._capacity * 2) % this._capacity];
            if (slot !== null && slot !== undefined && slot.seq > seq) {
                into.push(slot);
            }
        }
    }

    public subscribe(listener: EventListener): Unsubscribe {
        this._listeners.add(listener);
        return () => {
            this._listeners.delete(listener);
        };
    }

    public get listenerCount(): number {
        return this._listeners.size;
    }

    public get lastSeq(): number {
        return this._total;
    }

    public get size(): number {
        return this._filled;
    }
}
