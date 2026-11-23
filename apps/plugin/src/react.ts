/** React 引用＝宿主注入的那一份（旧件走 `window.__ModuleLoader__.load({factory(require){ require('react') }})`）。
 *  为什么不 import：DSH 宿主只把 React 给它的插件（`package.json` 里也不加 react 依赖·裁决口径）。
 *  使用时机：`client.ts` 在 factory 里拿到之后 `setReact(...)`；组件件只调这里的转发函数（调用时才取那一份引用）。
 *  限制：拿不到就抛（不静默退化·旧件在没 React 的宿主里本来就起不来）。 */
import type { Portal, ReactShim } from './types';

type Setter<T> = (next: T | ((prev: T) => T)) => void;

let shim: ReactShim | null = null;
let portal: Portal | null = null;

export function setReact(react: ReactShim, createPortal: Portal | null): void {
    shim = react;
    portal = createPortal;
}

function requireShim(): ReactShim {
    if (shim === null) {
        throw new Error('宿主没把 React 交给插件（dsh-novel-creator 的 factory 没跑到）');
    }
    return shim;
}

export function h<P>(type: string | ((props: P) => unknown), props: P | null, ...children: unknown[]): unknown {
    return requireShim().createElement(type, props, ...children);
}

export function useState<T>(factory: () => T): [T, Setter<T>];
export function useState<T>(initial: T): [T, Setter<T>];
export function useState<T>(arg: T | (() => T)): [T, Setter<T>] {
    return requireShim().useState(arg as T);
}

export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void {
    requireShim().useEffect(effect, deps);
}

export function useLayoutEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void {
    requireShim().useLayoutEffect(effect, deps);
}

export function useCallback<T extends (...args: never[]) => unknown>(fn: T, deps?: readonly unknown[]): T {
    return requireShim().useCallback(fn, deps);
}

export function useRef<T>(initial: T): { current: T } {
    return requireShim().useRef(initial);
}

/** 宿主给了 `react-dom` 才走 portal（旧件：没有就在原地渲染）。 */
export function portalTo(node: unknown, host: Element): unknown {
    return portal === null ? node : portal(node, host);
}

export function hasPortal(): boolean {
    return portal !== null;
}
