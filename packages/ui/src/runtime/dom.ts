/** 建 DOM 的两种写法（M2 之后全仓只认这两条）。
 *
 *  ## `el(tag, attrs, children)` —— 声明式
 *  第二个参数是**属性对象**（`class`／`text`／`data-*`／`aria-*`／任意 DOM 属性），
 *  第三个是**子节点**（`string` 转文本节点，`Node` 原样挂，数组逐个挂）。
 *
 *  ```ts
 *  el('span', { class: 'pill', text: '首现 第3章' })
 *  el('div', { class: 'row', 'data-id': row.id }, [el('b', null, [row.key]), chip])
 *  ```
 *
 *  ## 为什么改签名
 *  旧的三参 `el(tag, className, text)` 只能建「一个类名 + 一段文本」的空壳：要挂子节点、要加
 *  `title`／`data-*`／`aria-*` 都得再写三行 `append`／`setAttribute`。503 处调用里
 *  **288 处写了第三个参数**、其中一大批紧接着就 `node.title = …`——这是在用手写代码补签名缺的东西。
 *  新签名把这两件事收进参数里，调用点从「建 + 设 + 挂」三步变一步。
 *
 *  ## `createDom(scope)` —— 带作用域
 *  返回一组绑定了作用域的构造器：它们建出来的监听与定时器都自动归 `scope`，
 *  组件卸载时 `scope.dispose()` 一次全收（见 `runtime/scope.ts`）。
 *  面板里每个屏建一次，弹层里各自建一次。
 *
 *  ## 口径
 *  - `class`／`className` 都收（前者少打几个字，且与 HTML 写法一致）。
 *  - `text` 是**文本内容**，与 `children` 互不排斥（同时给＝`text` 先放、`children` 再挂）。
 *  - `on*` 一律**不收**：事件用 `listen`／`scope.listen` 挂，不在属性里藏闭包
 *    （藏了就没法统一摘，`scope` 那条「监听数归 0」的判据也就验不出来）。
 *  - `null`／`undefined` 的值跳过（`cond ? 'x' : undefined` 这类写法不用外面再包一层）。
 *  - 子节点里的 `null`／`undefined`／`false` 跳过（`cond && el(...)` 直接写）。
 *
 *  ## 限制
 *  不做 HTML 解析、不认 innerHTML（文本一律走 `textContent`，中文与尖括号都安全）。
 *  需要富文本的地方（Markdown 渲染）走 `common/markdown.ts`，不在这里开口子。
 */

/** 单个属性的值（字符串／数字／布尔／内联样式表）。 */
export type AttrValue = string | number | boolean | null | undefined | Record<string, string>;

/** 属性对象：`class`／`text` 是本层的语法糖，其余按 DOM 属性名设。 */
export interface ElementAttrs {
    class?: string | null;
    className?: string | null;
    /** 文本内容（先放这一段，`children` 再挂）。 */
    text?: string | number | null;
    /** 内联样式（`{ display: 'none' }`）。 */
    style?: Record<string, string>;
    /** 其余属性：`id`／`title`／`type`／`tabIndex`／`data-*`／`aria-*`／`role` … */
    [name: string]: AttrValue;
}

/** 子节点：字符串转文本节点，`null`／`undefined`／`false` 跳过，`Node` 原样挂。 */
export type ElementChild = Node | string | number | null | undefined | false;

function asText(value: AttrValue): string {
    return typeof value === 'object' ? '' : String(value);
}

/** 往元素上贴属性（`el` 与 `createDom` 共用）。 */
export function applyAttrs(node: HTMLElement, attrs: ElementAttrs | null | undefined): void {
    if (attrs === null || attrs === undefined) {
        return;
    }
    for (const [name, value] of Object.entries(attrs)) {
        if (value === null || value === undefined) {
            continue;
        }
        if (name === 'class' || name === 'className') {
            if (value !== '') {
                node.className = asText(value);
            }
            continue;
        }
        if (name === 'text') {
            node.textContent = asText(value);
            continue;
        }
        if (name === 'style' && typeof value === 'object') {
            for (const [prop, val] of Object.entries(value)) {
                node.style.setProperty(prop, val);
            }
            continue;
        }
        if (name.startsWith('data-') || name.startsWith('aria-') || name === 'role') {
            node.setAttribute(name, asText(value));
            continue;
        }
        // 其余按 DOM 属性：认得的是属性（`title`／`id`／`type`／`tabIndex`／`disabled`…），不认得再退回 attribute。
        if (name in node) {
            Reflect.set(node, name, value);
        } else {
            node.setAttribute(name, asText(value));
        }
    }
}

/** 往元素上挂子节点。 */
export function appendChildren(node: HTMLElement, children: readonly ElementChild[] | ElementChild): void {
    const list: readonly ElementChild[] = Array.isArray(children) ? children : [children];
    for (const child of list) {
        if (child === null || child === undefined || child === false) {
            continue;
        }
        node.append(child instanceof Node ? child : String(child));
    }
}

/** 建一个元素（不带作用域：监听要么走元素自己的属性，要么由调用侧的 `scope` 管）。 */
export function el<T extends HTMLElement = HTMLElement>(
    tag: string,
    attrs?: ElementAttrs | null,
    children?: readonly ElementChild[] | ElementChild
): T {
    const node = document.createElement(tag) as T;
    applyAttrs(node, attrs);
    if (children !== undefined) {
        appendChildren(node, children);
    }
    return node;
}

/** `createDom` 对作用域的全部要求：就两件事（挂监听、挂定时器）。
 *  为什么不用 `Scope` 整型：面板拿到的是 `UiContext` 里的**结构型** `PanelScope`（契约层不引 `runtime`），
 *  两边只靠这两条方法对齐就够——作用域的信号、子域、尺寸那些是壳那一侧的事，建 DOM 用不到。 */
export interface ScopeBinding {
    listen<E extends Event = Event>(
        target: EventTarget,
        type: string,
        handler: (event: E) => void,
        options?: boolean | AddEventListenerOptions
    ): () => void;
    /** 定时器句柄的类型随平台（浏览器 `number`·Node `Timeout`），这一层不承诺具体类型。 */
    timer(handler: () => void, ms: number): unknown;
}

/** 带作用域的一组构造器（建出来的监听／定时器都归这个 `scope`）。 */
export interface Dom {
    /** 同 `el`。 */
    el: typeof el;
    /** 挂监听（卸载时由 `scope` 摘）。 */
    listen<E extends Event = Event>(
        target: EventTarget,
        type: string,
        handler: (event: E) => void,
        options?: boolean | AddEventListenerOptions
    ): () => void;
    /** 挂定时器（卸载时由 `scope` 清）。 */
    timer(handler: () => void, ms: number): unknown;
    /** 这个作用域本身（要登记别的清理动作时用）。 */
    readonly scope: ScopeBinding;
}

/** 建一组绑了作用域的构造器。 */
export function createDom(scope: ScopeBinding): Dom {
    return {
        el,
        listen: (target, type, handler, options) => scope.listen(target, type, handler, options),
        timer: (handler, ms) => scope.timer(handler, ms),
        scope,
    };
}
