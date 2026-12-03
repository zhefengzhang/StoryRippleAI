/** 响应式原语之一：`computed`（只读派生格子）。
 *
 *  ## 为什么和 `signal` 分两件
 *  目标里写的是 `runtime/{signal,computed,effect,batch}` 四件。原先 `computed` 和 `signal` 挤在 `signal.ts` 里，
 *  是因为两者共用「读时收集」那段骨架；现在 `tracker` 把骨架抽走了，两件各自只剩自己那一半——
 *  `signal` 管「写」，`computed` 管「算」，谁改谁一眼看得出。
 *
 *  ## 口径
 *  - 依赖自动收集（读谁记谁），**惰性求值 + 脏标记**：没人读就不算，读过才缓存。
 *  - 上游变了只标脏并把「我也变了」传给下游，不立刻重算（重算发生在下一次被读时）。
 *  - **不要在 `computed` 里写信号**（会打乱批次）。要写走 `effect`。
 *  - `dispose()` 摘干净双向依赖边（`scope.own(computed(...))` 让作用域接管）。
 *
 *  ## 与 Solid 的 `createMemo` 的差别
 *  刻意更小：没有 owner 树、没有清理队列（归 `scope.ts`）、没有异步调度（归 `batch.ts`）。
 */
import { beginCollect, detach, endCollect, registerInvalidator, reportRead, reportWrite } from '@ui/runtime/tracker';

/** 只读派生格子。 */
export interface Computed<T> {
    /** 读一次（第一次或上游变过之后会重算，其余取缓存）。 */
    (): T;
    /** 销毁：摘掉全部依赖边。 */
    dispose(): void;
}

/** 建一个派生格子。 */
export function computed<T>(derive: () => T): Computed<T> {
    let cached: T;
    let dirty = true;
    const read = (): T => {
        reportRead(read);
        if (!dirty) {
            return cached;
        }
        beginCollect(read);
        try {
            cached = derive();
        } finally {
            endCollect();
        }
        dirty = false;
        return cached;
    };
    const invalidate = (): void => {
        if (dirty) {
            return;
        }
        dirty = true;
        reportWrite(read);
    };
    registerInvalidator(read, invalidate);
    const fn = read as Computed<T>;
    fn.dispose = () => {
        detach(read);
    };
    return fn;
}
