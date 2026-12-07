/** 写回状态机（`runtime` 层·规划见 `docs/架构优化定案.md` §二.2）：
 *  把「一次写回」的生命周期收成一个可观察的状态，让壳与面板都能看见「正在存／已存／撞了别人的改动／出错」。
 *
 *  ## 为什么要这一层
 *  以前每个写回点是各写各的：`disabled = true` → `await requestApi` → 成功自己 notify、失败自己调
 *  `handleWriteFailure`。实测散的代价：29 个调用点、19 个文件，`disabled = true` 10 处而
 *  `disabled = false` 只有 8 处（两处在异常路径上没恢复，钮会一直灰着）——这类漏掉没人会报。
 *
 *  ## 状态与流转（与定案原文同一套名字）
 *  ```
 *  idle ──run──▶ saving ──成功──▶ synced ──(短暂)──▶ idle
 *                   │
 *                   ├── 409 ──▶ conflict（记下服务端现值指纹·等「仍要写入」或「先重取」）
 *                   └── 其余错 ─▶ error（显性报错·绝不清默）
 *  ```
 *  409 的处理**仍在 `common/conflictBar.ts`**（那里管「插到哪一行、按钮怎么排」）；
 *  这里只管状态与订阅，两者不重复：状态机不认识 DOM。
 *
 *  ## 与「切片仓库」的关系
 *  与 `SliceStore` 同一层、同一个出口（`@ui/runtime/store`）：一个管「读到的读数」，一个管「写出去的动作」。
 *  写成功后的重取由调用侧给（`onSettled`），本模块不去猜该刷哪一片。
 *
 *  ## 闭包与开销（负责人 2026-12-07 问过·结论：不用优化）
 *  `run(key, action, options)` 的 `action`／`options` 只是调用栈上的形参，不存进任何字段——
 *  `_states` 里存的是 `{ phase: … }` 纯数据（不持 action、不持 handlers、不持 DOM），
 *  写完 `_clear()` 直接 `delete`，所以闭包的生命周期就是这个 `await` 本身。
 *  `settledHoldMs` 是唯一会产生 `setTimeout` 的路径，而全仓暂无一处传它。
 *  **写回全部是用户点击触发**（实测：`input`／`keyup`／`scroll` 里调写回 0 处；
 *  也无 autosave／debounce 机制），频率是人类点击级，多一层闭包与一次 `Map.set` 不可测。
 *  将来若真出现高频写回（输入即存），该改的是在这里加节流，而不是拆闭包。
 *
 *  限制：状态是「按写回键」分开记的（`key` 由调用侧给，如 `'POST /api/para'` 或带实体 id），
 *        这样「同一屏同时有两条写回」不会互相盖状态；读侧只拿到自己关心的那一个键。
 *        不持有 Promise（调用侧自己 await），不吞异常（`run` 一律把错误原样抛回）。 */

/** 一次写回的状态。`conflict` 带上服务端回的现值指纹（`detail.now`·空串＝服务端没回）。 */
export type WriteState =
    | { readonly phase: 'idle' }
    | { readonly phase: 'saving' }
    | { readonly phase: 'synced' }
    | { readonly phase: 'conflict'; readonly nowHash: string; readonly label: string }
    | { readonly phase: 'error'; readonly message: string };

/** 一次写回的结果分类（调用侧据此决定「弹什么提示／要不要拉冲突条」）。 */
export interface WriteOutcome<T> {
    readonly ok: boolean;
    readonly value: T | null;
    /** 失败时的错误原样带回（本模块不消费它的结构，除判 409 外不看别的）。 */
    readonly error: unknown;
}

const idleState: WriteState = { phase: 'idle' };

/** 写回状态仓库：按 `key` 记状态，可订阅。与 `SliceStore` 并列，不合并（读与写是两件事）。 */
export class WriteStore {
    private readonly _states = new Map<string, WriteState>();

    private readonly _listeners = new Map<string, Set<(state: WriteState) => void>>();

    /** 某一写回键的当前状态（没跑过＝`idle`）。 */
    public stateOf(key: string): WriteState {
        return this._states.get(key) ?? idleState;
    }

    /** 订阅某一写回键的状态变化；返回注销函数（面板卸载时必须调·§十七 5）。 */
    public subscribe(key: string, listener: (state: WriteState) => void): () => void {
        const existing = this._listeners.get(key);
        if (existing === undefined) {
            this._listeners.set(key, new Set([listener]));
        } else {
            existing.add(listener);
        }
        return () => {
            const set = this._listeners.get(key);
            if (set !== undefined) {
                set.delete(listener);
            }
        };
    }

    /** 跑一次写回并把状态推到位。
     *
     *  - 成功 → `synced`，随后 `onSettled`（重取用的）跑完再回 `idle`；
     *  - `isConflict(error)` 为真 → `conflict`（带服务端现值指纹与一句落点说明）；
     *  - 其余 → `error`（消息原样取 `error.message`）。
     *
     *  错误一律原样抛回：调用侧仍要按老办法调 `handleWriteFailure`（插冲突条），
     *  本模块不替它决定「弹什么」。这样两边职责不重叠。 */
    public async run<T>(
        key: string,
        action: () => Promise<T>,
        options: {
            /** 判定「这一笔是撞了别人的改动」并取出服务端现值指纹与落点说明。 */
            onConflict?: ((error: unknown) => { nowHash: string; label: string } | null) | undefined;
            /** 成功之后（页面重取、清选区这类）；它的异常不影响写回状态（写已经成了）。 */
            onSettled?: ((value: T) => void) | undefined;
            /** 回 `idle` 前的停留（默认 0＝立刻；要「已保存」提示可见就传几毫秒）。 */
            settledHoldMs?: number | undefined;
        } = {}
    ): Promise<T> {
        this._set(key, { phase: 'saving' });
        try {
            const value = await action();
            this._set(key, { phase: 'synced' });
            if (options.onSettled !== undefined) {
                try {
                    options.onSettled(value);
                } catch {
                    // 重取的异常不影响「写成了」这件事：状态已经是 synced。
                }
            }
            const hold = options.settledHoldMs ?? 0;
            if (hold > 0) {
                setTimeout(() => this._clear(key), hold);
            } else {
                this._clear(key);
            }
            return value;
        } catch (error) {
            const conflict = options.onConflict?.(error) ?? null;
            if (conflict !== null) {
                this._set(key, { phase: 'conflict', nowHash: conflict.nowHash, label: conflict.label });
            } else {
                this._set(key, { phase: 'error', message: error instanceof Error ? error.message : String(error) });
            }
            throw error;
        }
    }

    /** 所有在跑的写回键（壳可据此显示一个总的「正在保存」）。 */
    public savingKeys(): string[] {
        return [...this._states.entries()].filter(([, one]) => one.phase === 'saving').map(([key]) => key);
    }

    private _clear(key: string): void {
        if (this._states.delete(key)) {
            this._emit(key, idleState);
        }
    }

    private _set(key: string, state: WriteState): void {
        this._states.set(key, state);
        this._emit(key, state);
    }

    private _emit(key: string, state: WriteState): void {
        const set = this._listeners.get(key);
        if (set === undefined) {
            return;
        }
        for (const listener of set) {
            listener(state);
        }
    }
}
