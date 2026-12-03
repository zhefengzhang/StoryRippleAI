/** 批次：一次「写多个信号 → 只重画一次」。
 *
 *  ## 为什么需要
 *  `effect` 自身已经按微任务去重（同一 effect 一批只跑一次），但跨 `effect` 的**顺序**没保证——
 *  一个改三处的操作会跑三次不同 effect，中间那个 intermediate 状态可能被画出来（闪一下）。
 *  `batch(fn)` 把 `fn` 里所有写操作攒住，`fn` 结束后一次性冲刷：既少跑，又不闪。
 *
 *  ## 口径
 *  可嵌套（内层 `batch` 只是加入外层）。`fn` 抛异常也照样冲刷（否则攒着的东西永远不会画出来）。
 *
 *  ## 限制
 *  只对**同步**写有效。异步回调里改信号＝各自一个批次（本来也没法保证顺序）。
 */
import { pending } from '@ui/runtime/effect';

let depth = 0;
/** 攒着待冲刷的作业（`batch` 期间不立刻排微任务）。 */
const queue: (() => void)[] = [];

/** 在批里做几件事（写多个信号只重画一次）。 */
export function batch<T>(fn: () => T): T {
    depth += 1;
    try {
        return fn();
    } finally {
        depth -= 1;
        if (depth === 0) {
            flush();
        }
    }
}

/** 冲刷攒下的作业（`batch` 结束时自动调；批外调用＝立刻冲刷）。 */
export function flush(): void {
    if (depth > 0) {
        return;
    }
    while (queue.length > 0) {
        const job = queue.shift();
        job?.();
    }
    // `effect` 的调度队列也一并冲刷（两边各有一份：`batch` 管「攒」，`effect` 管「排」）。
    if (pending.size > 0) {
        const jobs = [...pending];
        pending.clear();
        for (const run of jobs) {
            run();
        }
    }
}

/** 批里排一个作业（`effect` 用它；批外＝立刻排微任务）。 */
export function schedule(job: () => void): void {
    if (depth > 0) {
        queue.push(job);
        return;
    }
    job();
}

/** 当前在不在批里（诊断与测试用）。 */
export function inBatch(): boolean {
    return depth > 0;
}
