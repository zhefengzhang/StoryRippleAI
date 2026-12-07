/** 页面切片仓库＝按切片取数与订阅的唯一真相（`runtime` 层：只管「已取到的读数与它的订阅」，不认业务）；
 *  面板不各自 fetch（§十七 1）；只留最近若干片，超预算从最旧淘汰（§十七 5）。
 *  使用时机：面板取一片调 `loadAs<T>(slice, { chapter })`；订阅变化调 `subscribe(slice, fn)`；
 *            「这一片按不按章」不在面板里写，由契约表里那一行的 `scope` 决定（判 1·D-02 的根）。
 *  限制：这里只存「已取到的读数」，不存派生态（派生由服务端投影·页面不再算一遍）；
 *        切片→端点的对照不在这里手写，调 `sliceSourceOf()` 由契约表派生（§十七 2）；
 *        缓存键含章号与其他 query 维度（`kind`、分页参数），换章不会读到别章的读数。 */
import type { SliceKey, SliceTypeMap } from '@contracts';
import { sliceSourceOf } from '@contracts';
import { requestGetByRoute } from '@ui/common/requestApi';

/** 写回状态机与切片仓库同层同出口（一个管「读到的读数」、一个管「写出去的动作」·见定案 §二.2）。 */
export { WriteStore } from '@ui/runtime/writeStore';
export type { WriteState, WriteOutcome } from '@ui/runtime/writeStore';

interface SliceEntry {
    slice: SliceKey;
    value: unknown;
    at: number;
}

/** 取一片的参数：按章片必须给 `chapter`；其余契约里的 query 维度走 `params`（如资产清单的分页）。 */
export interface LoadOptions {
    chapter?: string;
    params?: Record<string, string>;
    force?: boolean;
}

function keyOf(slice: SliceKey, options: LoadOptions): string {
    const parts: string[] = [slice];
    if (options.chapter !== undefined && options.chapter !== '') {
        parts.push(`c:${options.chapter}`);
    }
    if (options.params !== undefined) {
        for (const name of Object.keys(options.params).sort()) {
            parts.push(`${name}:${options.params[name]}`);
        }
    }
    return parts.join('|');
}

/** 有界切片缓存（默认 40 片·页面用量级＝当前章＋2 章·§12.2）。 */
export class SliceStore {
    private readonly _entries = new Map<string, SliceEntry>();

    private readonly _listeners = new Map<SliceKey, Set<() => void>>();

    private readonly _maxEntries: number;

    public constructor(maxEntries: number = 40) {
        this._maxEntries = maxEntries;
    }

    /** 取一片（有缓存即用·`force` 强制重取）。没有取数端点的切片＝抛错（登记缺行＝显性报错）。 */
    public async load(slice: SliceKey, options: LoadOptions = {}): Promise<unknown> {
        const cacheKey = keyOf(slice, options);
        if (options.force !== true) {
            const cached = this._entries.get(cacheKey);
            if (cached !== undefined) {
                return cached.value;
            }
        }
        const source = sliceSourceOf(slice);
        if (source === null) {
            throw new Error(`切片 ${slice} 没有登记取数端点（先在契约表加一行）`);
        }
        const query: Record<string, string> = {};
        if (source.scope === 'chapter') {
            if (options.chapter === undefined || options.chapter === '') {
                throw new Error(`切片 ${slice} 按章取数（契约登记 scope='chapter'）·没给章号＝不静默取错片`);
            }
            query['chapter'] = options.chapter;
        }
        if (options.params !== undefined) {
            for (const [name, value] of Object.entries(options.params)) {
                query[name] = value;
            }
        }
        const value = await requestGetByRoute(source.key, query);
        this._entries.set(cacheKey, { slice, value, at: Date.now() });
        this._evictOverBudget();
        return value;
    }

    /** 类型化取一片（形状由契约侧 `SliceTypeMap` 给·切片没在那里点到形状＝调用处编译期红·判 1）。 */
    public loadAs<S extends SliceKey & keyof SliceTypeMap>(
        slice: S,
        options: LoadOptions = {}
    ): Promise<SliceTypeMap[S]> {
        return this.load(slice, options) as Promise<SliceTypeMap[S]>;
    }

    public peek<S extends SliceKey & keyof SliceTypeMap>(
        slice: S,
        options: LoadOptions = {}
    ): SliceTypeMap[S] | undefined {
        const entry = this._entries.get(keyOf(slice, options));
        return entry === undefined ? undefined : (entry.value as SliceTypeMap[S]);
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

    /** 事件到达：丢掉该片的缓存（所有章号与分页维度）并通知订阅者（字段级 patch 在 P4 补·本期整片重取）。 */
    public invalidate(slices: readonly SliceKey[]): void {
        for (const slice of slices) {
            for (const cacheKey of [...this._entries.keys()]) {
                const entry = this._entries.get(cacheKey);
                if (entry !== undefined && entry.slice === slice) {
                    this._entries.delete(cacheKey);
                }
            }
            const set = this._listeners.get(slice);
            if (set !== undefined) {
                for (const listener of set) {
                    listener();
                }
            }
        }
    }

    /** 丢掉全部已取到的读数（换书／删当前书时用：缓存键只带章号·换书后同名章会串到上一本的读数）。 */
    public reset(): void {
        this._entries.clear();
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
