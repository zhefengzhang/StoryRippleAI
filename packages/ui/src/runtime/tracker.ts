/** 依赖追踪的唯一一张表（`signal`／`computed`／`effect` 共用）。
 *
 *  ## 为什么单开一件
 *  「谁依赖谁」是这三件唯一的共享状态。写在 `signal.ts` 里会让 `effect.ts` 反过来 import `signal.ts`，
 *  两件互相依赖；抽出来之后是单向：`tracker` ← `signal`／`effect`，`tracker` 不认识它们。
 *
 *  ## 形状
 *  - 每个可读节点（信号或派生）是一个**函数对象**，用它本身当键。
 *  - `deps: Map<节点, Set<订阅者>>`：正向依赖表。写一个节点＝遍历它的订阅者、逐个调 `invalidate`。
 *  - 订阅者在求值开始时清空自己的上游集合（重新收集），避免「条件分支走走了」留下幽灵依赖。
 *
 *  ## 限制
 *  只在**同步**求值期间收集。`async` 回调里读信号不会登记（那是刻意的：异步读到的东西不构成
 *  「这个 effect 依赖它」的强因果，登记了反而会出现「等一个已经过期的值」）。
 */

/** 任何可读节点（信号或派生）。 */
export type Node = (...args: never[]) => unknown;

/** 正向依赖表：节点 → 它的订阅者。 */
const deps = new Map<Node, Set<Node>>();

/** 反向表：订阅者 → 它在这次求值里读过的节点（换依赖时先摘旧的）。 */
const upstream = new Map<Node, Set<Node>>();

/** 当前正在收集依赖的订阅者（`effect` 或 `computed`）。 */
let collector: Node | null = null;

/** 开始收集：清空这个订阅者上一次的依赖（条件分支改道时不残留）。 */
export function beginCollect(node: Node): void {
    collector = node;
    const previous = upstream.get(node);
    if (previous === undefined) {
        return;
    }
    for (const source of previous) {
        const set = deps.get(source);
        if (set !== undefined) {
            set.delete(node);
        }
    }
    previous.clear();
}

/** 结束收集。 */
export function endCollect(): void {
    collector = null;
}

/** 读一个节点：若正在收集，把它记成当前订阅者的上游。 */
export function reportRead(node: Node): void {
    if (collector === null || collector === node) {
        return;
    }
    let set = deps.get(node);
    if (set === undefined) {
        set = new Set();
        deps.set(node, set);
    }
    set.add(collector);
    let mine = upstream.get(collector);
    if (mine === undefined) {
        mine = new Set();
        upstream.set(collector, mine);
    }
    mine.add(node);
}

/** 一个节点变了：通知它的全部订阅者。 */
export function reportWrite(node: Node): void {
    const set = deps.get(node);
    if (set === undefined) {
        return;
    }
    // 复制一份再遍历：订阅者在回调里可能改动依赖表（摘自己／登记新的）。
    for (const subscriber of [...set]) {
        notify(subscriber);
    }
}

/** 订阅者的失效回调（`effect` 与 `computed` 各自登记）。 */
const invalidators = new Map<Node, () => void>();

/** 给一个节点登记「我变了要做什么」。 */
export function registerInvalidator(node: Node, invalidate: () => void): void {
    invalidators.set(node, invalidate);
}

/** 叫一个订阅者失效（表里没有＝它已经被销毁）。 */
function notify(node: Node): void {
    invalidators.get(node)?.();
}

/** 彻底摘掉一个节点（销毁 `effect` 或 `computed` 时）：双向表都清干净。 */
export function detach(node: Node): void {
    invalidators.delete(node);
    const mine = upstream.get(node);
    if (mine !== undefined) {
        for (const source of mine) {
            deps.get(source)?.delete(node);
        }
        upstream.delete(node);
    }
    const subscribers = deps.get(node);
    if (subscribers !== undefined) {
        for (const subscriber of subscribers) {
            upstream.get(subscriber)?.delete(node);
        }
        deps.delete(node);
    }
    if (collector === node) {
        collector = null;
    }
}

/** 诊断用：当前一共登记了多少条依赖边（测试与「监听数归 0」那一条判据读它）。 */
export function dependencyCount(): { edges: number; nodes: number } {
    let edges = 0;
    for (const set of deps.values()) {
        edges += set.size;
    }
    return { edges, nodes: deps.size };
}
