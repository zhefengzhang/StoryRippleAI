/** 发送位与输入条包装（旧 `client.js:2673-2751`＋`:2949-3258`）。
 *  发送钮座位：草稿空但这批有批注时，宿主的主发送钮是 disabled（`InputBar.tsx:325` `primaryDisabled = empty || …`）点不动——
 *  照 dsh-sidenote 的做法在原生钮后补一个同样式的可用钮（DOM 级·单一所有者·不出现两个所有者互相盖）。
 *  输入条包装只拦 Enter（submit 代理），不再往宿主卡片里塞节点。
 *  限制：认原生钮时要排掉自己的座位钮（不排掉就是自插自删的死循环）；
 *        热重载后旧实例留下的座位钮与 `data-nc-replaced` 标记都要收干净（`seatUndo`）；
 *        卸载时停掉键盘监听与定时器（§四）。 */
import { composerCard, composerSid, svgIcon } from './dom';
import { veilCovers } from './composerVeil';
import { sendRows, submitWithContext } from './delivery';
import { currentSessionId, inputForSession, rememberSession, snap } from './host';
import { activeRows } from './pending';
import type { ComposerInput, SlotsService, SlotEntry } from './types';
import { diagnostics } from './types';

/** 发送位该不该出现（草稿空、没附件、有这批批注、宿主没在跑）。 */
export function seatPlan(
    rows: readonly unknown[],
    draft: string,
    attachments: number,
    running: boolean
): { show: boolean; hideNative: boolean; label: string } {
    const count = (rows || []).length;
    if (count === 0) {
        return { show: false, hideNative: false, label: '' };
    }
    const contextOnly = String(draft || '').trim() === '' && (attachments || 0) === 0;
    return { show: contextOnly, hideNative: contextOnly && !running, label: '发送这批 ' + count + ' 条批注' };
}

/** 认宿主原生发送钮：卡片里最后一个 button，但要排掉自己的座位钮。 */
export function findSendButtonInCard(root: Element | null): HTMLButtonElement | null {
    const cards: Element[] = [];
    if (root && typeof root.querySelector === 'function') {
        const one = root.querySelector('[data-composer-card]');
        if (one) {
            cards.push(one);
        }
    }
    if (cards.length === 0 && typeof document !== 'undefined') {
        const one =
            document.querySelector('[data-composer-seat] [data-composer-card]') ||
            document.querySelector('[data-composer-card]');
        if (one) {
            cards.push(one);
        }
    }
    for (const card of cards) {
        const buttons = [
            ...card.querySelectorAll<HTMLButtonElement>('button:not([data-nc-submit]):not([data-nc-seat-btn])'),
        ];
        const last = buttons[buttons.length - 1];
        if (last) {
            return last;
        }
    }
    return null;
}

/** 找得到原生发送钮就 portal 到它后面；找不到就按输入区右下角定位，绝不静默不显示。 */
export function composerSeatRect(): DOMRect | null {
    if (typeof document === 'undefined') {
        return null;
    }
    const seat = document.querySelector('[data-composer-seat]') || document.querySelector('[data-composer-card]');
    if (seat === null) {
        return null;
    }
    const rect = seat.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) {
        return null;
    }
    return rect;
}

/** 包装 composer 条：只拦 Enter（submit 代理）。 */
interface ComposerProps {
    keyboard?: KeyboardLike;
    sessionId?: string;
    [key: string]: unknown;
}

interface KeyboardLike {
    submit?: (mode?: unknown, source?: unknown) => void;
    [key: string]: unknown;
}

function composerWrap(original: (props: ComposerProps) => unknown, props: ComposerProps): unknown {
    const sid = props && props.sessionId ? String(props.sessionId) : currentSessionId();
    if (sid !== '') {
        rememberSession(sid);
    }
    const keyboard = props && typeof props.keyboard === 'object' && props.keyboard !== null ? props.keyboard : null;
    let wrapped: unknown = keyboard;
    if (keyboard !== null) {
        wrapped = new Proxy(keyboard, {
            get(target, property, receiver) {
                const originalSubmit = target.submit;
                if (property === 'submit' && typeof originalSubmit === 'function') {
                    return (mode: unknown, source: unknown) =>
                        submitWithContext(
                            (m?: unknown, s?: unknown) => {
                                if (typeof originalSubmit === 'function') {
                                    originalSubmit.call(target, m, s);
                                }
                            },
                            sid,
                            mode,
                            source
                        );
                }
                const value: unknown = Reflect.get(target, property, receiver);
                if (typeof value === 'function') {
                    const fn = value as (...args: unknown[]) => unknown;
                    return fn.bind(target);
                }
                return value;
            },
        });
    }
    return original({ ...props, ...(keyboard !== null ? { keyboard: wrapped as KeyboardLike } : {}) });
}

/** 就地换掉槽条目里的 composer 组件（槽可替换 entry·卸载时换回来）。 */
export function patchComposer(slots: SlotsService | null): (() => void) | null {
    if (!slots || typeof slots.inject !== 'function' || typeof slots.entries !== 'function') {
        return null;
    }
    try {
        return (
            slots.inject('conversation.composer.bar', () => {
                const patched = new Map<
                    SlotEntry,
                    {
                        original: (props: Record<string, unknown>) => unknown;
                        wrapped: (props: Record<string, unknown>) => unknown;
                    }
                >();
                const doPatch = (): void => {
                    let entries: SlotEntry[] = [];
                    try {
                        entries = slots.entries('conversation.composer.bar') || [];
                    } catch {
                        entries = [];
                    }
                    for (const entry of entries) {
                        if (!entry || patched.has(entry) || typeof entry.component !== 'function') {
                            continue;
                        }
                        const original = entry.component;
                        const wrapped = (props: Record<string, unknown>): unknown => composerWrap(original, props);
                        try {
                            entry.component = wrapped;
                        } catch {
                            continue;
                        }
                        patched.set(entry, { original, wrapped });
                    }
                };
                doPatch();
                let off: (() => void) | null = null;
                try {
                    if (typeof slots.subscribe === 'function') {
                        off = slots.subscribe('conversation.composer.bar', doPatch);
                    }
                } catch {
                    /* 没订阅面就一次性 */
                }
                return () => {
                    try {
                        if (typeof off === 'function') {
                            off();
                        }
                    } catch {
                        /* 已注销 */
                    }
                    patched.forEach((pair, entry) => {
                        try {
                            if (entry.component === pair.wrapped) {
                                entry.component = pair.original;
                            }
                        } catch {
                            /* 换不回来就算了 */
                        }
                    });
                };
            }) ?? null
        );
    } catch {
        return null;
    }
}

let seatBtn: HTMLButtonElement | null = null;
let seatMarked: HTMLButtonElement | null = null;
let seatKeyOn = false;

export function seatUndo(): void {
    if (seatBtn !== null) {
        try {
            seatBtn.remove();
        } catch {
            /* 已摘掉 */
        }
        seatBtn = null;
    }
    // 热重载后旧实例可能留下别的座位钮：一并收掉，不堆两颗。
    if (typeof document !== 'undefined') {
        try {
            const stray = document.querySelectorAll('[data-nc-seat-btn]');
            for (const node of stray) {
                try {
                    node.remove();
                } catch {
                    /* 已摘掉 */
                }
            }
        } catch {
            /* 扫不到就算了 */
        }
    }
    if (seatMarked !== null) {
        try {
            seatMarked.removeAttribute('data-nc-replaced');
        } catch {
            /* 已摘掉 */
        }
        seatMarked = null;
    }
}

function draftOf(input: ComposerInput | null): string {
    const state = snap(input);
    return state === null ? '' : state.draft;
}

/** 保底发送位（DOM 级·不依赖 composer 包装是否挂上）。 */
export function seatDomPass(): void {
    if (typeof document === 'undefined' || !document.body) {
        return;
    }
    const card = composerCard();
    const native = card === null ? null : findSendButtonInCard(card);
    const sid = card === null ? currentSessionId() : composerSid(card);
    // 平台视图占着会话区时座位是空的（`./composerVeil`）：那颗钮寄在卡片里，跟着一起没了，不再往空位上插东西。
    if (sid !== '' && veilCovers(sid)) {
        seatUndo();
        return;
    }
    const rows = sid === '' ? [] : activeRows(sid);
    const input = sid === '' ? null : inputForSession(sid);
    const draft = draftOf(input);
    const attachments =
        input !== null && Array.isArray(snap(input)?.attachmentIds)
            ? (snap(input)?.attachmentIds as string[]).length
            : 0;
    const running =
        card !== null &&
        card.querySelector('button[aria-label*="停止"], button[aria-label*="Stop"], [data-composer-stop]') !== null;
    const plan = seatPlan(rows, draft, attachments, running);
    const want = native !== null && plan.show;
    try {
        diagnostics().__novelCreatorSeat = {
            card: card !== null,
            native: native !== null,
            rows: rows.length,
            draftLen: draft.length,
            running,
            want,
            mounted: seatBtn !== null,
            attachments,
        };
    } catch {
        /* 现场读数拿不到就算了 */
    }
    if (!want) {
        seatUndo();
        return;
    }
    const label = '发送这批 ' + rows.length + ' 条批注（Enter 同效）';
    // 只留自己这一颗：热重载后旧实例留下的（或别人插的）一并收掉。
    if (card !== null) {
        let extra = 0;
        const all = card.querySelectorAll('[data-nc-seat-btn]');
        for (const node of all) {
            if (seatBtn !== null && node === seatBtn) {
                continue;
            }
            try {
                node.remove();
                extra += 1;
            } catch {
                /* 已摘掉 */
            }
        }
        if (extra > 0) {
            try {
                console.log('[novel-creator] 收掉多余的座位钮 ' + extra + ' 颗');
            } catch {
                /* 没有 console 环境就算了 */
            }
        }
    }
    if (seatBtn !== null && seatMarked === native && seatBtn.isConnected && native !== null && native.isConnected) {
        if (seatBtn.getAttribute('aria-label') !== label) {
            seatBtn.title = label;
            seatBtn.setAttribute('aria-label', label);
        }
        return;
    }
    seatUndo();
    if (native === null || !native.isConnected) {
        return;
    }
    try {
        native.setAttribute('data-nc-replaced', '');
    } catch {
        /* 标不上就算了 */
    }
    seatMarked = native;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = String(native.className || '') + ' nc-seat-btn';
    button.setAttribute('data-nc-seat-btn', '');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.appendChild(svgIcon('M12 19V5m-6 6 6-6 6 6', 18, '0 0 24 24'));
    button.addEventListener('click', (event: Event) => {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        void sendRows(sid);
    });
    if (!native.parentElement) {
        seatUndo();
        return;
    }
    try {
        native.parentElement.insertBefore(button, native.nextSibling);
        seatBtn = button;
    } catch {
        seatUndo();
    }
}

/** Enter 兜底：composer 包装那条路没生效、或焦点在输入框上方的批注 chip 上时，这里照样能把这批批注发出去
 *  （面板里的 textarea 不接管，否则写注解时的回车会被当成发送）。 */
export function seatKeyDown(event: KeyboardEvent): void {
    if (!event || event.key !== 'Enter' || event.shiftKey) {
        return;
    }
    if (event.isComposing || event.keyCode === 229) {
        return;
    }
    const target = event.target as HTMLElement | null;
    if (!target || !target.closest) {
        return;
    }
    const inComposer = target.closest('[data-composer-card], [data-composer-input]') !== null;
    // dock 里只在「不是按钮/输入框」的地方接管回车（chip 自己的回车＝展开面板）。
    const inDock =
        target.closest('[data-novel-creator-dock]') !== null &&
        target.closest('button, textarea, input, [role="dialog"]') === null;
    const inRail =
        target.closest('[data-novel-creator-rail]') !== null &&
        target.closest('button, textarea, input, [role="listitem"], [role="dialog"]') === null;
    if (!inComposer && !inDock && !inRail) {
        return;
    }
    const card = composerCard();
    const sid = card === null ? currentSessionId() : composerSid(card);
    const rows = sid === '' ? [] : activeRows(sid);
    if (rows.length === 0) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    void sendRows(sid);
}

export function seatKeyWatch(): void {
    if (seatKeyOn || typeof document === 'undefined') {
        return;
    }
    seatKeyOn = true;
    installKeyWatch();
}

let keyOff: (() => void) | null = null;

function installKeyWatch(): void {
    const listener = (event: Event): void => seatKeyDown(event as KeyboardEvent);
    try {
        document.addEventListener('keydown', listener, true);
        keyOff = () => {
            try {
                document.removeEventListener('keydown', listener, true);
            } catch {
                /* 已注销 */
            }
        };
    } catch {
        seatKeyOn = false;
    }
}

export function seatKeyStop(): void {
    if (!seatKeyOn || typeof document === 'undefined') {
        return;
    }
    seatKeyOn = false;
    if (keyOff !== null) {
        keyOff();
        keyOff = null;
    }
}
