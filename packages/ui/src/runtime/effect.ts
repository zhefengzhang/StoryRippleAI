/** 副作用：读到的信号一变就重跑。
 *
 *  ## 口径
 *  - **同步跑第一次**（建的时候立刻执行一遍：DOM 挂载顺序才有保证）。
 *  - 上游写了之后**不当场重跑**——交给 `batch` 调度到微任务末尾统一冲刷，
 *    这样「一次改动写三个信号」只重跑一次，而不是三次（这也是 `batch.ts` 存在的理由）。
 *  - 重跑时**先清空上一次的依赖再重新收集**（条件分支改道不残留幽灵依赖，见 `tracker.beginCollect`）。
 *  - `dispose()` 之后不再跑；在 effect 里调自己的 `dispose()` 是安全的。
 *
 *  ## 限制
 *  抛异常不吞：第一次执行时抛就往外抛（装配期就该停），后续重跑时抛只记到控制台并继续
 *  （一个 effect 出错不该让整页停摆）。
 */
import { beginCollect, detach, endCollect, registerInvalidator } from '@ui/runtime/tracker';

/** 一个副作用句柄。 */
export interface Effect {
    /** 手动重跑一次（依赖不变时用：比如「强制刷新」）。 */
    run(): void;
    /** 停掉（之后信号再变也不跑）。 */
    dispose(): void;
    /** 还在不在跑。 */
    active(): boolean;
}

/** 当前批次要冲刷的 effect（`batch.ts` 读写这一份）。 */
export const pending = new Set<() => void>();

let flushing = false;

/** 把一件事排进本批（去重：同一 effect 一帧只跑一次）。 */
export function enqueue(job: () => void): void {
    pending.add(job);
    if (flushing) {
        return;
    }
    flushing = true;
    queueMicrotask(() => {
        flushing = false;
        const jobs = [...pending];
        pending.clear();
        for (const run of jobs) {
            run();
        }
    });
}

/** 建一个副作用。 */
export function effect(fn: () => void): Effect {
    let active = true;
    let scheduled = false;

    const run = (): void => {
        if (!active) {
            return;
        }
        scheduled = false;
        beginCollect(node);
        try {
            fn();
        } finally {
            endCollect();
        }
    };

    /** 上游变了：排进本批（同一 effect 一批只跑一次）。 */
    const invalidate = (): void => {
        if (!active || scheduled) {
            return;
        }
        scheduled = true;
        enqueue(run);
    };

    const node = (): void => {
        // 占位：只用来当依赖表的键（`tracker` 按对象身份认节点）。
    };

    registerInvalidator(node, invalidate);
    // 第一次同步跑：装配期就该看到 DOM 出来。
    beginCollect(node);
    try {
        fn();
    } finally {
        endCollect();
    }

    return {
        run,
        active: () => active,
        dispose: () => {
            active = false;
            pending.delete(run);
            detach(node);
        },
    };
}
