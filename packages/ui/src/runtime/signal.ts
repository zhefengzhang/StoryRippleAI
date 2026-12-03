/** 响应式原语：`signal`（可写格子）与 `computed`（只读派生）。
 *
 *  ## 为什么自己写而不是上框架
 *  这一层要解决的只有一件事：**「读数变了，谁该重画」**。仓里现在是「整块 `innerHTML` 重画」
 *  25 处 / 17 份文件，加上手工 `repaint()` 回调——每加一个联动就多一条手写调用链，漏一条就是脏读。
 *  这里给的是最小可用的依赖追踪（约 90 行），不引入运行时框架、不带模板编译。
 *
 *  ## 口径
 *  - `signal(v)`：可读写格子。读时自动登记「谁在读我」；写时把登记过的通知出去。值没变不通知。
 *  - `computed(fn)`：只读派生。依赖自动收集，**惰性求值 + 脏标记**：没人读就不算，读过才缓存。
 *  - **不要在 `computed` 里写信号**（会打乱批次）。要写走 `effect`。
 *
 *  ## 与 Solid 的差别
 *  形状照 `createSignal`／`createMemo`（读时收集、写时通知），刻意更小：
 *  没有 owner 树、没有清理队列（归 `scope.ts`）、没有异步调度（归 `batch.ts`）。
 */
import { beginCollect, detach, endCollect, registerInvalidator, reportRead, reportWrite } from '@ui/runtime/tracker';

/** 一个可读写格子。 */
export interface Signal<T> {
    /** 读一次（在 `effect`／`computed` 里读＝登记依赖）。 */
    (): T;
    /** 写一次（值没变＝不通知）。 */
    set(next: T): void;
    /** 原地改（对象／数组用：改完算一次写）。 */
    update(mutate: (current: T) => T): void;
    /** 销毁：摘掉全部依赖边（组件卸载时调·`scope` 会自动接管）。 */
    dispose(): void;
}

/** 只读派生格子。 */
export interface Computed<T> {
    (): T;
    dispose(): void;
}

/** 建一个可变信号。 */
export function signal<T>(initial: T): Signal<T> {
    let value = initial;
    const read = (): T => {
        reportRead(read);
        return value;
    };
    const write = (next: T): void => {
        if (Object.is(next, value)) {
            return;
        }
        value = next;
        reportWrite(read);
    };
    const fn = read as Signal<T>;
    fn.set = write;
    fn.update = (mutate) => {
        write(mutate(value));
    };
    fn.dispose = () => {
        detach(read);
    };
    return fn;
}

/** 建一个派生信号（惰性 + 脏标记）。 */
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
