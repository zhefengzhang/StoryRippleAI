/** 页面切片仓库＝按切片订阅的唯一真相（面板不各自 fetch·§十七 1）；只留最近若干片，超预算从最旧淘汰（§十七 5）。
 *  使用时机：面板 `mount` 时声明要哪几片，store 负责取并按事件通知；换章时调 `dropChapterSlices` 淘汰旧章读数。
 *  限制：这里只存「已取到的读数」，不存派生态（派生由服务端投影·页面不再算一遍）；
 *        切片→端点的对照不在这里手写，调 `routeKeyForSlice()` 由契约表派生（§十七 2）。 */
import type { SliceKey } from '@contracts';
import { routeKeyForSlice } from '@contracts';
import { requestApi } from '@ui/common/requestApi';

interface SliceEntry {
    value: unknown;
    at: number;
}

/** 有界切片缓存（默认 40 片·页面用量级＝当前章＋2 章·§12.2）。 */
export class SliceStore {
    private readonly _entries = new Map<SliceKey, SliceEntry>();

    private readonly _listeners = new Map<SliceKey, Set<() => void>>();

    private readonly _maxEntries: number;

    public constructor(maxEntries: number = 40) {
        this._maxEntries = maxEntries;
    }

    /** 取一片（有缓存即用·`force` 强制重取）。没有取数端点的切片＝抛错（登记缺行＝显性报错）。 */
    public async load(slice: SliceKey, force: boolean = false): Promise<unknown> {
        const cached = this._entries.get(slice);
        if (!force && cached !== undefined) {
            return cached.value;
        }
        const routeKey = routeKeyForSlice(slice);
        if (routeKey === null) {
            throw new Error(`切片 ${slice} 没有登记取数端点（先在契约表加一行）`);
        }
        const value = await requestApi(routeKey);
        this._entries.set(slice, { value, at: Date.now() });
        this._evictOverBudget();
        return value;
    }

    public peek(slice: SliceKey): unknown {
        return this._entries.get(slice)?.value;
    }

    /** 面板订阅某片变化；返回注销函数（不注销＝泄漏·面板卸载时必须调）。 */
    public subscribe(slice: SliceKey, listener: () => void): () => void {
        const existing = this._listeners.get(slice);
        if (existing === undefined) {
            this._listeners.set(slice, new Set([listener]));
        } else {
            existing.add(listener);
        }
        return () => {
            const set = this._listeners.get(slice);
            if (set !== undefined) {
                set.delete(listener);
            }
        };
    }

    /** 事件到达：丢掉该片的缓存并通知订阅者（字段级 patch 在 P4 补·本期整片重取）。 */
    public invalidate(slices: readonly SliceKey[]): void {
        for (const slice of slices) {
            this._entries.delete(slice);
            const set = this._listeners.get(slice);
            if (set !== undefined) {
                for (const listener of set) {
                    listener();
                }
            }
        }
    }

    public stats(): { entries: number; max: number } {
        return { entries: this._entries.size, max: this._maxEntries };
    }

    private _evictOverBudget(): void {
        while (this._entries.size > this._maxEntries) {
            const oldest = this._entries.keys().next();
            if (oldest.done === true) {
                return;
            }
            this._entries.delete(oldest.value);
        }
    }
}
