/** 有界 LRU（§12.2）：条数与字节两条上限，先到为准；冷章节自动淘汰，杜绝「无界 Map 按章累积」。
 *  使用时机：服务端切片缓存（最近 20 章或 30 MB）、资产卡与文本缓存；页面 store 只留当前章＋2 章时也用这一份语义。
 *  限制：字节数由调用方给 `bytesOf`（不猜·不把 JSON 字符串化来估大小）；命中会把条目移到队尾（Map 的插入序当 LRU 序）。 */
export interface BoundedLruOptions<V> {
    maxEntries: number;
    maxBytes: number;
    bytesOf: (value: V) => number;
}

/** 缓存体检读数（条目数·字节·命中／miss·淘汰次数）——内存上限是否够用的唯一可读口（§十七 5）。 */
export interface LruStats {
    entries: number;
    bytes: number;
    hits: number;
    misses: number;
    evictions: number;
}

/** 有界 LRU：条数与字节双上限先到为准，命中移到队尾，超预算从最旧一端淘汰。 */
export class BoundedLru<V> {
    private readonly _maxEntries: number;

    private readonly _maxBytes: number;

    private readonly _bytesOf: (value: V) => number;

    private readonly _store: Map<string, V>;

    private _bytes: number;

    private _hits: number;

    private _misses: number;

    private _evictions: number;

    public constructor(options: BoundedLruOptions<V>) {
        this._maxEntries = options.maxEntries > 0 ? options.maxEntries : 1;
        this._maxBytes = options.maxBytes > 0 ? options.maxBytes : 1;
        this._bytesOf = options.bytesOf;
        this._store = new Map<string, V>();
        this._bytes = 0;
        this._hits = 0;
        this._misses = 0;
        this._evictions = 0;
    }

    public get(key: string): V | undefined {
        const value = this._store.get(key);
        if (value === undefined) {
            this._misses += 1;
            return undefined;
        }
        this._store.delete(key);
        this._store.set(key, value);
        this._hits += 1;
        return value;
    }

    public set(key: string, value: V): void {
        const existing = this._store.get(key);
        if (existing !== undefined) {
            this._bytes -= this._bytesOf(existing);
            this._store.delete(key);
        }
        const size = this._bytesOf(value);
        this._store.set(key, value);
        this._bytes += size;
        this._evictOverBudget();
    }

    public delete(key: string): boolean {
        const existing = this._store.get(key);
        if (existing === undefined) {
            return false;
        }
        this._bytes -= this._bytesOf(existing);
        return this._store.delete(key);
    }

    /** 按前缀淘汰（换项目或某一片数据件整片作废时用）。 */
    public deleteByPrefix(prefix: string): number {
        let removed = 0;
        for (const key of Array.from(this._store.keys())) {
            if (key.startsWith(prefix) && this.delete(key)) {
                removed += 1;
            }
        }
        return removed;
    }

    public has(key: string): boolean {
        return this._store.has(key);
    }

    public stats(): LruStats {
        return {
            entries: this._store.size,
            bytes: this._bytes,
            hits: this._hits,
            misses: this._misses,
            evictions: this._evictions,
        };
    }

    /** 最早插入的键（`Map` 保持插入序）。提成私有方法而不在淘汰循环里造闭包（§十七 6·热路径不产函数对象）。 */
    private _oldestKey(): string | undefined {
        for (const key of this._store.keys()) {
            return key;
        }
        return undefined;
    }

    private _evictOverBudget(): void {
        while (this._store.size > this._maxEntries || (this._bytes > this._maxBytes && this._store.size > 1)) {
            const key = this._oldestKey();
            if (key === undefined) {
                return;
            }
            this.delete(key);
            this._evictions += 1;
        }
    }
}
