/** 插件的运行时单例＝一份共享状态（嵌页句柄、宿主上下文、清单监听、批注栏开合、最近一次失败）。
 *  为什么单独一份：旧 `client.js` 是一个大闭包、模块级 `let` 只有一份；拆成多份件后这些状态必须还是只有一份真相。
 *  限制：这里只存状态与开合，不放行为（行为在各件里·卸载由 `client.ts` 一处收）；
 *        重画用的 `bump()` 走「钩子表」而不是直接 import 那两件（`seat`／`marks`）——避免件与件绕回环。 */
import type { ComposerInput, HostContext } from './types';

/** 本机存的键（页面地址、按会话的待带入清单、批注栏开合与分区视图）。 */
export const lsKeys = {
    base: 'dsh-novel-creator:base',
    pending: 'dsh-novel-creator:pending:v1',
    prefix: 'dsh-novel-creator:prefix:v1',
    railOpen: 'dsh-novel-creator:rail:open',
    railScope: 'dsh-novel-creator:rail:scope',
} as const;

export function lsGet(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

export function lsSet(key: string, value: string): void {
    try {
        localStorage.setItem(key, value);
    } catch {
        /* 隐私模式退化内存 */
    }
}

const listeners = new Set<() => void>();
const bumpHooks: (() => void)[] = [];

/** 清单变了就重画：组件订阅这一处（返回注销函数·卸载时必调）。 */
export function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** 非 React 的那两层（发送位与落点叠加层）挂进来的重画钩子。 */
export function onBump(hook: () => void): () => void {
    bumpHooks.push(hook);
    return () => {
        const at = bumpHooks.indexOf(hook);
        if (at >= 0) {
            bumpHooks.splice(at, 1);
        }
    };
}

export function bump(): void {
    for (const listener of [...listeners]) {
        try {
            listener();
        } catch {
            /* 一个订阅者出错不带走其余的 */
        }
    }
    for (const hook of [...bumpHooks]) {
        try {
            hook();
        } catch {
            /* 同上 */
        }
    }
}

let frameHandle: HTMLIFrameElement | null = null;

export function setFlowFrame(frame: HTMLIFrameElement | null): void {
    frameHandle = frame;
}

export function flowFrame(): HTMLIFrameElement | null {
    return frameHandle;
}

let lastPageSrc = '';

export function setLastSrc(src: string): void {
    lastPageSrc = src;
}

export function lastSrc(): string {
    return lastPageSrc;
}

let hostContext: HostContext | null = null;

export function setHostContext(ctx: HostContext | null): void {
    hostContext = ctx;
}

export function hostCtx(): HostContext | null {
    return hostContext;
}

let seenSid = '';

export function setSeenSid(sid: string): void {
    if (sid !== '') {
        seenSid = sid;
    }
}

export function seenSessionId(): string {
    return seenSid;
}

/** 批注栏开合：输入条工具位上的入口钮与面板本体是两个槽里的组件·靠这一对函数同步。 */
let railOpen = true;
try {
    railOpen = lsGet(lsKeys.railOpen) !== '0';
} catch {
    /* 读不到就按开着 */
}

let railWanted = false;

export function railIsOpen(): boolean {
    return railOpen;
}

export function railWantedNow(): boolean {
    return railWanted;
}

/** 这一轮用户明确点过入口＝没批注也要开面板（带引导文案）·不点就不占位。 */
export function setRailWanted(on: boolean): void {
    railWanted = on;
}

export function setRailOpen(on: boolean): void {
    const next = on === true;
    if (!next) {
        railWanted = false;
    }
    if (next === railOpen) {
        return;
    }
    railOpen = next;
    lsSet(lsKeys.railOpen, railOpen ? '1' : '0');
    bump();
}

/** 四个槽各挂上没有（现场读数用·`window.__novelCreatorClient` 里带出去）。 */
export const reg = { view: false, dock: false, bar: false, ctx: false, handle: false };

/** 最近一次失败：落宿主 notice＋批注栏那行红字，不再静默。 */
export const lastFail = { text: '', at: 0 };

let noticeTarget: () => ComposerInput | null = () => null;

export function setNoticeTarget(resolve: () => ComposerInput | null): void {
    noticeTarget = resolve;
}

export function inputNoticeTarget(): ComposerInput | null {
    return noticeTarget();
}

export function notifyFail(input: ComposerInput | null, text: string): void {
    const target = input ?? inputNoticeTarget();
    try {
        if (target && typeof target.notify === 'function') {
            target.notify('error', text);
        }
    } catch {
        /* 宿主没给 notice 面就只落红字 */
    }
    lastFail.text = String(text ?? '');
    lastFail.at = Date.now();
    try {
        console.warn('[novel-creator] ' + text);
    } catch {
        /* 没有 console 环境就算了 */
    }
    bump();
}

export function notifyClear(): void {
    if (lastFail.text === '') {
        return;
    }
    lastFail.text = '';
    lastFail.at = 0;
    bump();
}
