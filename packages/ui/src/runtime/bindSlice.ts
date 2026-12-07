/** 切片绑定＝「这一屏依赖哪一片、变了怎么画」的唯一写法（定案 §二.2 的落地面）。
 *
 *  ## 它替掉了什么
 *  以前每个屏自己三段式：`await ctx.store.loadAs(slice, { chapter, force: true })` → 算 → `body.replaceChildren(…)`，
 *  另一些屏再手写 `store.subscribe(slice, repaint)`。三段散在 17 个屏里，每屏都要自己记得
 *  「取数要带章号」「重取要 force」「卸载要退订」。漏一样就是幽灵 bug（切回来还是旧数据／监听越积越多）。
 *
 *  现在一个屏只说一句：**我要这一片，变了就画**。
 *
 *  ## 口径
 *  - **取数、失效、重取、销毁都归这里**：`bind()` 建一个 effect 挂在切片版本信号上；版本一变就重取并重画。
 *  - **首次同步不画**：建的时候那次运行只登记依赖（与 `store.subscribe` 同一取舍——否则挂载时会多画一次，
 *    实测会把「卡片／列表」这类视图开关重置回默认）。
 *  - **过期响应丢弃**：连点两次重取时，先回来的那一次若已被后来的顶替就不画（`seq` 计数），
 *    避免「慢请求盖掉新数据」这种看不见的错序。
 *  - **`render` 里拿到的永远是这一片的最新值**：不给面板留「自己存一份快照」的口子（那正是两份真源的来源）。
 *  - 生命周期交给 `Scope`：`scope.own(binding)` 一次收干净。
 *
 *  ## 限制
 *  只管「一片 → 一次重画」。要「只改那一行」的细粒度更新，`render` 内部自己按 key 做差量
 *  （`assets/assetsGrid.ts` 的虚拟画布就是这么写的：窗口没变就直接返回、不重建 DOM）。
 *
 *  使用时机：面板 `mount()` 里 `scope.own(bindSlice(ctx, 'notes', { chapter: () => chapter }, paint))`。 */

import type { SliceKey, SliceTypeMap } from '@contracts';
import type { LoadOptions } from '@ui/runtime/store';
import type { SliceStore } from '@ui/runtime/store';
import { effect, type Effect } from '@ui/runtime/effect';

/** 一次绑定的句柄：`refresh()` 手动重取一次，`dispose()` 收掉（通常交给 `scope.own`）。 */
export interface SliceBinding {
    /** 手动重取一次并按 `force` 决定要不要绕过缓存。 */
    refresh(force?: boolean): Promise<void>;
    /** 收掉（退订 + 丢弃在飞的响应）。 */
    dispose(): void;
}

/** 绑定的参数：`render` 与 `onInvalidate` 二选一（前者取值来画，后者只当失效钩子）。 */
export interface BindSliceOptions<S extends SliceKey & keyof SliceTypeMap> {
    /** 取数参数（可给函数：每次重取现算，章号变了自然带上新章号）。 */
    readonly options?: LoadOptions | (() => LoadOptions);
    /** 拿到最新值之后怎么画。**同步**；异常不吞（报到控制台并保留上一帧）。 */
    readonly render: (value: SliceTypeMap[S]) => void;
    /** 取数失败怎么报（默认静默到控制台）。面板一般给 `failure.show`。 */
    readonly onError?: (error: unknown) => void;
    /** 失效后等多久再重取（毫秒）。默认 0＝立刻。
     *
     *  〔当前无人使用·保留为通用能力〕本来为「一次事件会连发好几条」的场景准备，但实测**服务端已有防抖**：
     *  `runtime/data/watcher.ts` 的 `defaultDebounceMs = 150`，扫盘认到改动会先合一轮再 `publish`。
     *  所以屏里再叠一层就是重复防抖，只会让那一屏比其他屏慢半拍（文库曾经叠了 250ms·已拿掉）。
     *  将来真出现服务端合不了的连发（如客户端自己连发），再用这个。 */
    readonly debounceMs?: number;
    /** 只当「失效钩子」用的模式：给它就**不取数**，失效时只叫它（与 `render` 二选一）。
     *  给「一片名其实是多份聚合」的屏用（如文库：同一片名按 `kind` 拉好几趟再拼，
     *  它自己的 `load()` 已经把取数写完整了；绑定再取一次就是白拉一轮）。
     *  为什么不用一个布尔开关 + 可缺参数的 `render`：那会把 `undefined` 的检查逼到每个屏，
     *  而只有聚合屏需要这个模式——独立一个回调，两边的类型都是准的。 */
    readonly onInvalidate?: () => void;
}

/** 多片绑定（台面那种「一次外部改动会连着推好几条事件」的场景）。
 *
 *  ## 为什么与单片的 `bindSlice` 分开
 *  台面读的是好几片（`prose`／`beats`／`notes`／`check`／`chapters`／`chapterstatus`），一次落盘会推四、五条。
 *  逐条重取就是同一帧里取五遍、画五下（闪五下）。所以这里的语义不是「一片变了就取」，而是
 *  「这一组里任意一片变了 → 先合并成一笔 → 再叫 `onInvalidate`」。
 *
 *  ## 口径
 *  - 建的时候**只登记依赖**（与 `bindSlice` 同）；
 *  - 一串事件在 `coalesceMs` 内合并成一笔（默认 220ms：比 watcher 的 150ms 去抖窗口略长，够它把同一次落盘推完）；
 *  - 已经在等就不把等待往后推（外部一直在写也要落一次，不能无限延）。
 *
 *  限制：合并与「手上有没落的字先让住」是两件事——后者是业务判断，留在 `desk/deskLive.ts`，本件不管。
 */
export interface BindSlicesOptions {
    /** 这几片里任意一片变了就跑 `onInvalidate`。 */
    readonly slices: readonly SliceKey[];
    /** 合并成一笔之后做什么（面板自己取数重画）。 */
    readonly onInvalidate: () => void;
    /** 合并窗口（毫秒）。默认 220。 */
    readonly coalesceMs?: number;
}

/** 建一个多片绑定。 */
export function bindSlices(store: SliceStore, options: BindSlicesOptions): SliceBinding {
    const coalesce = options.coalesceMs ?? 220;
    let timer: ReturnType<typeof globalThis.setTimeout> | null = null;
    let disposed = false;
    let firstRun = true;

    const clear = (): void => {
        if (timer !== null) {
            globalThis.clearTimeout(timer);
            timer = null;
        }
    };

    const handle: Effect = effect(() => {
        for (const slice of options.slices) {
            store.versionOf(slice)();
        }
        if (firstRun) {
            firstRun = false;
            return;
        }
        // 已经在等就不把等待往后推（外部一直在写也要落一次）。
        if (timer !== null) {
            return;
        }
        timer = globalThis.setTimeout(() => {
            timer = null;
            if (disposed) {
                return;
            }
            options.onInvalidate();
        }, coalesce);
    });

    return {
        refresh(): Promise<void> {
            // 多片绑定的「手动重取」就是立刻结掉这一笔（取数在 onInvalidate 里）。
            clear();
            options.onInvalidate();
            return Promise.resolve();
        },
        dispose(): void {
            disposed = true;
            clear();
            handle.dispose();
        },
    };
}

export function bindSlice<S extends SliceKey & keyof SliceTypeMap>(
    store: SliceStore,
    slice: S,
    bind: BindSliceOptions<S>
): SliceBinding {
    const optionsOf = (): LoadOptions => (typeof bind.options === 'function' ? bind.options() : (bind.options ?? {}));

    /** 每一次取数／重画带一个序号：只认最新的那一次（慢请求不许盖新数据）。 */
    let seq = 0;
    let disposed = false;
    let firstRun = true;
    let timer: ReturnType<typeof globalThis.setTimeout> | null = null;

    const run = (force: boolean): Promise<void> => {
        // 只看失效的聚合屏：不取数，直接叫 `onInvalidate`（它自己在那里取）。
        if (bind.onInvalidate !== undefined) {
            try {
                bind.onInvalidate();
            } catch (error) {
                if (bind.onError !== undefined) {
                    bind.onError(error);
                } else {
                    console.error(`[bindSlice] ${slice} 的 onInvalidate 抛错`, error);
                }
            }
            return Promise.resolve();
        }
        seq += 1;
        const mine = seq;
        return store
            .loadAs(slice, { ...optionsOf(), force })
            .then((value) => {
                if (disposed || mine !== seq) {
                    return;
                }
                bind.render(value);
            })
            .catch((error: unknown) => {
                if (disposed || mine !== seq) {
                    return;
                }
                if (bind.onError !== undefined) {
                    bind.onError(error);
                } else {
                    console.error(`[bindSlice] 取 ${slice} 失败`, error);
                }
            });
    };

    const handle: Effect = effect(() => {
        // 读版本信号＝登记「这一片变了我要重跑」。
        store.versionOf(slice)();
        if (firstRun) {
            firstRun = false;
            return;
        }
        if (bind.debounceMs !== undefined && bind.debounceMs > 0) {
            if (timer !== null) {
                globalThis.clearTimeout(timer);
            }
            timer = globalThis.setTimeout(() => {
                timer = null;
                void run(true);
            }, bind.debounceMs);
            return;
        }
        void run(true);
    });

    return {
        refresh(force: boolean = true): Promise<void> {
            // 手动重取取消防抖里那一次（否则「点一下重取」之后防抖又再取一次）。
            if (timer !== null) {
                globalThis.clearTimeout(timer);
                timer = null;
            }
            return run(force);
        },
        dispose(): void {
            disposed = true;
            if (timer !== null) {
                globalThis.clearTimeout(timer);
                timer = null;
            }
            handle.dispose();
        },
    };
}
