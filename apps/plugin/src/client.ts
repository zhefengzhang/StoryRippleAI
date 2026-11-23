/** dsh-novel-creator — 浏览器半（第四版·TS/ESM）。
 *  分工定死（负责人 2026-11-12 定）：审批只发生在**页面里**（新平台的屏与右栏）；这一份插件负责会话侧：
 *    ① 会话区标签「小说创作平台」（`conversation.view`·内嵌新平台那一屏·`./flowView`）；
 *    ② 输入框上方待带入 dock（`conversation.input.dock`）＋输入条工具位入口钮（`conversation.input.left`）＋批注栏面板（`./rail`）；
 *    ③ 会话里划选批注与落点叠加层（`./chat`＋`./marks`）、已发消息里的协议块折叠（`./fold`）、发送位与 Enter（`./seat`）。
 *  这一批改的两件事：模块格式走 ESM（宿主已定）；页面地址指到新平台（8766 的 `/<屏>`），
 *  并且插件不再直发平台接口——要读要写都 `postMessage` 给同源页面代发（`./bridge`·判 3 的同源守卫不吃跨站请求）。
 *  四个槽的注册与卸载都在这一件里（卸载必须把监听、定时器、MutationObserver、代发等待全拆干净·§四）。 */
import { dropWaiters } from './bridge';
import { chatStart, chatStop } from './watchers';
import { domFoldClose, foldDomPass, foldStats } from './fold';
import { FlowView } from './flowView';
import { installNoticeTarget, uninstallNoticeTarget } from './host';
import { PendingBar, RailHandle } from './rail';
import { dockId, handleId, viewId } from './protocol';
import { patchComposer, seatDomPass, seatKeyStop, seatKeyWatch, seatUndo } from './seat';
import { ensureStyles } from './styles';
import { setReact } from './react';
import type { ReactShim } from './types';
import { reg, setHostContext, lastSrc } from './state';
import { rowPanelClose } from './rowPanel';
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

/** 热重载会重新执行本模块：上一个实例留下的浮层／座位钮没人能关了，挂载时先扫干净。 */
function sweepOrphans(): void {
    if (typeof document === 'undefined' || !document.body) {
        return;
    }
    try {
        const stray = document.querySelectorAll(
            '[data-nc-row-panel], [data-nc-dom-panel], #nc-bar, #nc-edit, #nc-hl, #nc-marks, #nc-badges, .nc-mark-tip, [data-nc-seat-btn], [data-novel-creator-rail], .ncr-edge'
        );
        for (const node of stray) {
            try {
                node.remove();
            } catch {
                /* 已经不在页上 */
            }
        }
        const hidden = document.querySelectorAll('[data-nc-replaced]');
        for (const node of hidden) {
            try {
                node.removeAttribute('data-nc-replaced');
            } catch {
                /* 已经不在页上 */
            }
        }
    } catch {
        /* 扫不到就算了 */
    }
}

/** 卸下时把这一实例的定时器与监听全停掉（不然热重载后旧实例还会继续插座位钮）。 */
function stopTimers(): void {
    if (foldTimer !== null) {
        try {
            clearInterval(foldTimer);
        } catch {
            /* 已停 */
        }
        foldTimer = null;
    }
    seatKeyStop();
    try {
        rowPanelClose();
    } catch {
        /* 已收 */
    }
    try {
        domFoldClose();
    } catch {
        /* 已收 */
    }
    try {
        seatUndo();
    } catch {
        /* 已收 */
    }
    dropWaiters('插件卸下·代发取消');
    uninstallNoticeTarget();
}

let foldTimer: ReturnType<typeof setInterval> | null = null;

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
        holder.__novelCreatorFold = () => ({ seamOff: true, domLast: foldStats.last, domTotal: foldStats.total });
    } catch {
        /* 读数挂不上就算了 */
    }
}

function mount(ctx: HostContext): (() => void) | null {
    const slots = slotsOf(ctx);
    try {
        chatStart();
    } catch {
        /* 划选面起不来不影响标签与 dock */
    }
    if (slots === null) {
        return null;
    }
    try {
        const offView =
            slots.inject('conversation.view', () =>
                slots.register(
                    {
                        name: 'conversation.view',
                        id: viewId,
                        order: 43,
                        label: () => '小说创作平台',
                        inject: (sessionId: string) => ({ sessionId }),
                    },
                    FlowView
                )
            ) ?? null;
        const offDock =
            slots.inject('conversation.input.dock', () =>
                slots.register(
                    { name: 'conversation.input.dock', id: dockId, order: 12, registrant: 'dsh-novel-creator' },
                    PendingBar
                )
            ) ?? null;
        const offHandle =
            slots.inject('conversation.input.left', () =>
                slots.register(
                    { name: 'conversation.input.left', id: handleId, order: 20, label: () => '批注' },
                    RailHandle
                )
            ) ?? null;
        reg.handle = typeof offHandle === 'function';
        if (!reg.handle) {
            try {
                console.warn('dsh-novel-creator: input.left entry not registered:', offHandle);
            } catch {
                /* 没有 console 环境就算了 */
            }
        }
        reg.view = typeof offView === 'function';
        reg.dock = typeof offDock === 'function';
        if (!reg.dock) {
            try {
                console.warn('dsh-novel-creator: input.dock entry not registered:', offDock);
            } catch {
                /* 没有 console 环境就算了 */
            }
        }
        const offBar = patchComposer(slots);
        // seam 归 dsh-sidenote 用；本插件不再往 `conversation.user.text.node` 里注册（重复注册抛错会拆掉别人的条目），
        // 折叠由 `foldDomPass` 这一层做（两种协议块都认）。
        if (typeof setInterval === 'function' && foldTimer === null) {
            foldTimer = setInterval(() => {
                try {
                    foldDomPass();
                } catch {
                    /* 折叠失败下一拍再试 */
                }
                try {
                    seatDomPass();
                } catch {
                    /* 发送位失败下一拍再试 */
                }
            }, 1500);
        }
        try {
            seatKeyWatch();
        } catch {
            /* 挂不上回车兜底就不挂 */
        }
        try {
            seatDomPass();
            if (typeof setTimeout === 'function') {
                for (const delay of [0, 400, 1200, 3000, 6000]) {
                    setTimeout(() => {
                        try {
                            seatDomPass();
                        } catch {
                            /* 发送位失败就算了 */
                        }
                    }, delay);
                }
            }
        } catch {
            /* 发送位起不来不拦注册 */
        }
        const offs = [offView, offDock, offHandle, offBar].filter(
            (off): off is () => void => typeof off === 'function'
        );
        if (offs.length === 0) {
            return null;
        }
        reg.bar = typeof offBar === 'function';
        return () => {
            for (const off of offs) {
                try {
                    off();
                } catch {
                    /* 注销失败不带走其余的 */
                }
            }
            try {
                chatStop();
            } catch {
                /* 已拆 */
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
    sweepOrphans();
    const dispose = mount(ctx);
    if (typeof dispose === 'function') {
        try {
            ctx.effect?.(() => dispose(), 'dsh-novel-creator: view + dock');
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
            try {
                foldDomPass();
            } catch {
                /* 折叠失败就算了 */
            }
            done = mount(ctx);
            if (typeof done === 'function') {
                try {
                    ctx.effect?.(() => done?.(), 'dsh-novel-creator: view + dock (late)');
                } catch {
                    /* 没有 effect 面就靠插件卸载 */
                }
                mark('ok', { lateMs: delay });
            }
        }, delay);
    }
}

interface PluginClient {
    inject: never[];
    apply(ctx: HostContext): void;
}

function createPlugin(): PluginClient {
    return {
        inject: [],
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
