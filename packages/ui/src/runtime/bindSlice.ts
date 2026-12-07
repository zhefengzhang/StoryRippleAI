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

/** 绑定的参数。`slice` 与 `render` 必填；`options` 可以是函数（章号这类会变的东西每次现取）。 */
export interface BindSliceOptions<S extends SliceKey & keyof SliceTypeMap> {
    /** 取数参数（可给函数：每次重取现算，章号变了自然带上新章号）。 */
    readonly options?: LoadOptions | (() => LoadOptions);
    /** 拿到最新值之后怎么画。**同步**；异常不吞（报到控制台并保留上一帧）。 */
    readonly render: (value: SliceTypeMap[S]) => void;
    /** 取数失败怎么报（默认静默到控制台）。面板一般给 `failure.show`。 */
    readonly onError?: (error: unknown) => void;
}

/** 建一个切片绑定（建的时候只登记依赖、不立即取数——第一次取数由调用侧自己先 `await` 一次，
 *  或者在 `refresh()` 里触发；这样挂载顺序与「先画壳、再填数据」的既有节奏一致）。 */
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

    const run = (force: boolean): Promise<void> => {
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
        void run(true);
    });

    return {
        refresh(force: boolean = true): Promise<void> {
            return run(force);
        },
        dispose(): void {
            disposed = true;
            handle.dispose();
        },
    };
}
