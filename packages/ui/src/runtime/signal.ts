/** 响应式原语：`signal`（可写格子）。
 *
 *  ## 为什么自己写而不是上框架
 *  这一层要解决的只有一件事：**「读数变了，谁该重画」**。仓里现在是「整块 `innerHTML` 重画」
 *  25 处 / 17 份文件，加上手工 `repaint()` 回调——每加一个联动就多一条手写调用链，漏一条就是脏读。
 *  这里给的是最小可用的依赖追踪，不引入运行时框架、不带模板编译。
 *
 *  ## 口径
 *  - `signal(v)`：可读写格子。读时自动登记「谁在读我」；写时把登记过的通知出去。值没变不通知。
 *  - 派生（`computed`）在 `runtime/computed.ts`；副作用（`effect`）在 `runtime/effect.ts`。
 *  - 写操作在 `batch()` 里会攒到批末统一刷（`runtime/batch.ts`）。
 *
 *  ## 与 Solid 的 `createSignal` 的差别
 *  刻意更小：没有 owner 树、没有清理队列（归 `scope.ts`）、没有异步调度（归 `batch.ts`）。
 */
import { detach, reportRead, reportWrite } from '@ui/runtime/tracker';

/** 一个可读写格子。 */
export interface Signal<T> {
    /** 读一次（在 `effect`／`computed` 里读＝登记依赖）。 */
    (): T;
    /** 写一次（值没变＝不通知）。 */
    set(next: T): void;
    /** 原地改（对象／数组用：改完算一次写）。 */
    update(mutate: (current: T) => T): void;
    /** 销毁：摘掉全部依赖边（组件卸载时调·`scope.own()` 可自动接管）。 */
    dispose(): void;
}

/** 建一个可变格子。 */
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
