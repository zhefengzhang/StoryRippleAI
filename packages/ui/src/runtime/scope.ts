/** 作用域：一个屏／一个弹层的「这些东西都归我管，卸载时一次全收」。
 *
 *  ## 解决什么
 *  现状：`unmount` 里手工注销订阅与定时器，**11 处手工注销、`document`／`window` 上挂了 37 个监听**，
 *  其中一批没有对应的 `removeEventListener`（漏了就一直在，切屏十次就十份）。漏一个的表现是
 *  「切回来发现上一次的浮层还在响应键盘」这种幽灵 bug。
 *
 *  ## 用法
 *  ```ts
 *  const scope = createScope();
 *  scope.listen(document, 'keydown', onKey);      // 卸载时自动摘
 *  scope.timer(() => close(), 8000);              // 卸载时自动 clear
 *  scope.add(() => unsubscribe());                // 任何清理动作
 *  panel.unmount = () => scope.dispose();
 *  ```
 *
 *  ## 口径
 *  - `dispose()` 可重入（调两次不报错），且**倒序**执行清理（后建的先收，与栈一致）。
 *  - 清理里抛异常不中断其余清理（一件坏事不该让别的监听漏掉），错误逐个报到控制台。
 *  - `listen` 返回注销函数（想提前摘某一条时用；`dispose()` 仍会兜底）。
 *  - 子作用域：`child()` 建一个从属作用域，父 `dispose()` 时一并收掉（弹层里再开弹层时用）。
 *
 *  ## 限制
 *  只管**登记过的**东西。`element.onclick = …` 这种赋值式绑定它看不见（那是元素自己的属性，
 *  元素随屏一起丢掉时自然没了）；真正需要显式收的是 `addEventListener`／定时器／外部订阅。
 */

/** 计时器句柄：取平台自己的类型（浏览器是 `number`·Node 是 `Timeout` 对象）——本层两边都能跑，不自作主张写成 `number`。 */
export type TimerId = ReturnType<typeof globalThis.setTimeout>;

/** 一个作用域。 */
export interface Scope {
    /** 挂一个 DOM 监听，卸载时自动摘；返回「现在就摘」。
     *  泛型参数是**事件类型**：写 `scope.listen(document, 'keydown', (event: KeyboardEvent) => …)` 时
     *  `event` 不再退成裸 `Event`（面板里那一堆 `event.key` / `event.code` 才不用各自再收窄一次）。 */
    listen<E extends Event = Event>(
        target: EventTarget,
        type: string,
        handler: (event: E) => void,
        options?: boolean | AddEventListenerOptions
    ): () => void;
    /** 挂一个定时器，卸载时自动 clear。 */
    timer(handler: () => void, ms: number): TimerId;
    /** 挂一个重复定时器，卸载时自动 clear。 */
    interval(handler: () => void, ms: number): TimerId;
    /** 挂一个清理动作（任何「卸载时该做的事」都走这里）。 */
    add(cleanup: () => void): void;
    /** 把一个信号／派生／effect 的依赖边交给本作用域（卸载时一起摘）。 */
    own(disposable: { dispose(): void }): void;
    /** 建一个从属作用域（父收子也收）。 */
    child(): Scope;
    /** 收掉全部：倒序、逐个兜错、可重入。 */
    dispose(): void;
    /** 已经收了吗（诊断用）。 */
    disposed(): boolean;
    /** 手上还挂着几件（测试与「监听数归 0」那一条判据读它）。 */
    size(): number;
}

interface Entry {
    undo: () => void;
}

/** 全仓活着的全局监听数（`document` / `window` 上）。
 *  为什么要这个读数：`unmount()` 里漏摘一条监听的表现是「切回来发现上一次的浮层还在响应键盘」——
 *  肉眼看不见、要切好几屏才撞上。M2 的判据是「切屏后监听数归 0」，得有个真读数可查，不能靠人看。
 *  只在 `listen()` 的 target 是 `document` / `window` 时计（元素自己的监听随元素一起丢掉，不计）。 */
let liveGlobalListeners = 0;

/** 当前还有多少条活着的 `document` / `window` 监听。 */
export function globalListenerCount(): number {
    return liveGlobalListeners;
}

/** 这个 target 算不算「全局」（`document`／`window`：不随元素丢失，必须显式摘）。 */
function isGlobalTarget(target: EventTarget): boolean {
    return target === globalThis.document || target === globalThis.window;
}

function createScopeInner(): Scope {
    const entries: Entry[] = [];
    const children: Scope[] = [];
    let done = false;

    const add = (cleanup: () => void): void => {
        if (done) {
            // 已经收了还往上报：当场执行，免得调用方以为登记成功了。
            cleanup();
            return;
        }
        entries.push({ undo: cleanup });
    };

    const scope: Scope = {
        listen<E extends Event = Event>(
            target: EventTarget,
            type: string,
            handler: (event: E) => void,
            options?: boolean | AddEventListenerOptions
        ): () => void {
            // DOM 的监听签名是裸 `Event`：这里按调用方声明的事件型收（`removeEventListener` 要求同一个引用）。
            const listener = handler as EventListener;
            target.addEventListener(type, listener, options);
            const counted = isGlobalTarget(target);
            if (counted) {
                liveGlobalListeners += 1;
            }
            let live = true;
            const off = (): void => {
                if (!live) {
                    return;
                }
                live = false;
                target.removeEventListener(type, listener, options);
                if (counted) {
                    liveGlobalListeners -= 1;
                }
            };
            add(off);
            return off;
        },
        timer(handler: () => void, ms: number): TimerId {
            // 用 `globalThis` 而不是 `window`：这一层不该假定自己只在浏览器里跑（自测与将来 SSR 都走同一条）。
            const id = globalThis.setTimeout(handler, ms);
            add(() => {
                globalThis.clearTimeout(id);
            });
            return id;
        },
        interval(handler: () => void, ms: number): TimerId {
            const id = globalThis.setInterval(handler, ms);
            add(() => {
                globalThis.clearInterval(id);
            });
            return id;
        },
        add,
        own(disposable): void {
            add(() => {
                disposable.dispose();
            });
        },
        child(): Scope {
            const kid = createScopeInner();
            children.push(kid);
            return kid;
        },
        dispose(): void {
            if (done) {
                return;
            }
            done = true;
            // 先收子作用域（后建的先收：与栈一致）。
            for (const kid of [...children].reverse()) {
                kid.dispose();
            }
            children.length = 0;
            for (const entry of [...entries].reverse()) {
                try {
                    entry.undo();
                } catch (error) {
                    console.error('[scope] 清理时抛异常（已跳过，继续收其余）', error);
                }
            }
            entries.length = 0;
        },
        disposed: () => done,
        size: () => entries.length + children.reduce((sum, kid) => sum + kid.size(), 0),
    };
    return scope;
}

/** 建一个作用域。 */
export function createScope(): Scope {
    return createScopeInner();
}
