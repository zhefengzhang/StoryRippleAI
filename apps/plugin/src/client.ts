/** dsh-novel-creator — 浏览器半（TS/ESM）。
 *  分工定死（负责人 2026-11-12 定·会话侧剥到独立插件后重读一遍）：审批只发生在**页面里**（新平台的屏与右栏）；
 *  这一份插件只剩两件事：
 *    ① 会话区标签「小说创作平台」（`conversation.view`·内嵌新平台那一屏·`./flowView`）；
 *    ② 页面点名投递：页面把一条处理请求投给绑定的那条会话（`./delivery`·要读要写都 `postMessage` 给同源页面代发·`./bridge`）。
 *  会话里划选批注、待带入 dock、批注栏、落点叠加层、协议块折叠与发送位——**已全部剥到独立插件 `dsh-session-comment`**，
 *  这一份不再挂、也不再注册 `conversation.input.dock` 与 `conversation.input.left`。
 *  限制：两条槽的注册与卸载都在这一件里（卸载必须把监听、定时器与代发等待全拆干净·§四）。 */
import { dropWaiters } from './bridge';
import { veilReset, veilSelfCheck, veilState } from './composerVeil';
import { FlowView } from './flowView';
import { installNoticeTarget, uninstallNoticeTarget } from './host';
import { registerSlots } from './slots';
import { ensureStyles } from './styles';
import { setReact } from './react';
import type { ReactShim } from './types';
import { reg, setHostContext, lastSrc } from './state';
import type { HostContext, SlotsService } from './types';
import { diagnostics } from './types';

interface ModuleLoader {
    load(spec: { id: string; factory: (require: (name: string) => unknown) => unknown }): void;
}

declare global {
    interface Window {
        __ModuleLoader__?: ModuleLoader;
    }
}

/**
 * 宿主经 `__ModuleLoader__` 载入这一份：React 与 react-dom 都从宿主的 `require` 拿（不加 react 依赖）。
 *
 * 出码是 **IIFE／classic script**（`scripts/build.mts` 的 pluginClientOptions），所以这里不能出现
 * 顶层 `export`——宿主按普通 `<script>` 执行整段脚本，顶层 `export` 会让它解析失败（SyntaxError），
 * 注册不到工厂，启动审计就报「import failed」。注册动作只发生在下面这个调用里。
 */
function bootLoader(): void {
    if (typeof window === 'undefined') {
        return;
    }
    const loader = window.__ModuleLoader__;
    if (!loader || typeof loader.load !== 'function') {
        return;
    }
    loader.load({
        id: 'dsh-novel-creator',
        factory(require) {
            const react = require('react');
            let createPortal: ((node: unknown, host: Element) => unknown) | null = null;
            try {
                const reactDom = require('react-dom') as { createPortal?: (node: unknown, host: Element) => unknown };
                if (reactDom && typeof reactDom.createPortal === 'function') {
                    createPortal = reactDom.createPortal;
                }
            } catch {
                /* 宿主没给 react-dom 就不走 portal，面板就地渲染 */
            }
            setReact(react as ReactShim, createPortal);
            return createPlugin();
        },
    });
}

/** 卸下时把这一实例的定时器与监听全停掉（不然热重载后旧实例还会继续盯着嵌页）。 */
function stopTimers(): void {
    if (veilTimer !== null) {
        try {
            clearInterval(veilTimer);
        } catch {
            /* 已停 */
        }
        veilTimer = null;
    }
    try {
        veilReset();
    } catch {
        /* 已收 */
    }
    dropWaiters('插件卸下·代发取消');
    uninstallNoticeTarget();
}

let veilTimer: ReturnType<typeof setInterval> | null = null;

function slotsOf(ctx: HostContext): SlotsService | null {
    if (typeof ctx.get !== 'function') {
        return null;
    }
    try {
        const raw: unknown = ctx.get('slots');
        if (typeof raw !== 'object' || raw === null) {
            return null;
        }
        const slots = raw as Partial<SlotsService>;
        if (typeof slots.inject !== 'function' || typeof slots.register !== 'function') {
            return null;
        }
        return slots as SlotsService;
    } catch {
        return null;
    }
}

/** 现场读数（可查证据·不是「已修好」的凭据）：宿主目录里开控制台调 `__novelCreatorClient()` 与 `__novelCreatorPending()`。 */
function mark(state: string, extra?: Record<string, unknown>): void {
    try {
        if (typeof window === 'undefined') {
            return;
        }
        const holder = diagnostics();
        holder.__novelCreatorClient = { state, at: Date.now(), reg: { ...reg }, ...(extra ?? {}) };
        // 活读数：座位遮挡只有「现在是否挡着」有意义，快照挂了就读不到当下的值。
        holder.__novelCreatorVeil = () => veilState();
    } catch {
        /* 读数挂不上就算了 */
    }
}

function mount(ctx: HostContext): (() => void) | null {
    const directSlots = ctx.slots;
    const slots =
        directSlots && typeof directSlots.inject === 'function' && typeof directSlots.register === 'function'
            ? directSlots
            : slotsOf(ctx);
    if (slots === null) {
        return null;
    }
    try {
        const offSlots = registerSlots(ctx, slots, { view: FlowView });
        // seam 归 dsh-sidenote 用；本插件不往 `conversation.user.text.node` 里注册（重复注册抛错会拆掉别人的条目）。
        // 让座（`./composerVeil`）的自愈靠这一拍：嵌页挂上就把宿主输入条收掉，掉了（切标签／换会话）就复原。
        if (typeof setInterval === 'function' && veilTimer === null) {
            veilTimer = setInterval(() => {
                try {
                    veilSelfCheck();
                } catch {
                    /* 自愈失败下一拍再试 */
                }
            }, 1500);
        }
        const offs = [offSlots].filter((off): off is () => void => typeof off === 'function');
        if (offs.length === 0) {
            return null;
        }
        return () => {
            for (const off of offs) {
                try {
                    off();
                } catch {
                    /* 注销失败不带走其余的 */
                }
            }
            try {
                stopTimers();
            } catch {
                /* 已拆 */
            }
        };
    } catch (error) {
        try {
            console.warn('dsh-novel-creator: registration failed:', error instanceof Error ? error.message : error);
        } catch {
            /* 没有 console 环境就算了 */
        }
        return null;
    }
}

function mountView(ctx: HostContext): void {
    setHostContext(ctx);
    ensureStyles();
    installNoticeTarget();
    const dispose = mount(ctx);
    if (typeof dispose === 'function') {
        try {
            ctx.effect?.(() => dispose(), 'dsh-novel-creator: view');
        } catch {
            /* 没有 effect 面就靠插件卸载 */
        }
        mark('ok');
        return;
    }
    mark('waiting-for-slots');
    if (typeof setTimeout !== 'function') {
        mark('no-slots');
        return;
    }
    let done: (() => void) | null = null;
    for (const delay of [300, 1200, 3000, 6000, 12000]) {
        setTimeout(() => {
            if (typeof done === 'function') {
                return;
            }
            done = mount(ctx);
            if (typeof done === 'function') {
                try {
                    ctx.effect?.(() => done?.(), 'dsh-novel-creator: view (late)');
                } catch {
                    /* 没有 effect 面就靠插件卸载 */
                }
                mark('ok', { lateMs: delay });
            }
        }, delay);
    }
}

interface PluginClient {
    /** 声明要注入的服务：`slots` 必须在这里声明，Cordis 才会给带作用域的 `ctx.slots`（不声明就只能 `ctx.get('slots')` 碰运气）。 */
    inject: string[];
    apply(ctx: HostContext): void;
}

function createPlugin(): PluginClient {
    return {
        inject: ['slots'],
        apply(ctx: HostContext): void {
            try {
                if (typeof window !== 'undefined') {
                    diagnostics().__novelCreatorClient = { state: 'entered', at: Date.now(), iframeSrc: lastSrc() };
                }
            } catch {
                /* 读数挂不上就算了 */
            }
            try {
                mountView(ctx);
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                try {
                    if (typeof window !== 'undefined') {
                        diagnostics().__novelCreatorClient = { state: 'failed', error: message, reg: { ...reg } };
                    }
                } catch {
                    /* 读数挂不上就算了 */
                }
                try {
                    console.warn('dsh-novel-creator: client half failed to mount:', message, error);
                } catch {
                    /* 没有 console 环境就算了 */
                }
                try {
                    ctx.logger?.error?.('dsh-novel-creator: client half failed to mount: ' + message);
                } catch {
                    /* 宿主没给 logger 就算了 */
                }
            }
        },
    };
}

bootLoader();
