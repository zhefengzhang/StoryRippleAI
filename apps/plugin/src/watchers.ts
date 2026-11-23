/** 会话里那两层 DOM（划选与叠加层）的起停（旧 `client.js:2363-2420`）：监听只在挂载时挂上、卸载时逐条注销。
 *  MutationObserver 的防抖一拍里重画三样：落点叠加层、协议块折叠、发送位（旧件同一处也是这三个）。
 *  限制：热重载后旧实例的监听不能继续跑（卸下时要能彻底拆干净）；
 *        指针离开窗口＝收掉提示框与热态·不然它永远留在页面上。 */
import { chat, chatBarShow, chatCapture, chatHlDraw } from './chat';
import { foldDomPass } from './fold';
import { chatMarks, markClick, markHover, markPointerDown, marksStop } from './marks';
import { seatDomPass } from './seat';
import { onBump } from './state';

interface WatchHandles {
    offs: (() => void)[];
    observer: MutationObserver | null;
    timer: ReturnType<typeof setTimeout> | 0;
    debounce: ReturnType<typeof setTimeout> | 0;
    offBumps: (() => void)[];
}

let handles: WatchHandles | null = null;

/** 卸下时把这一实例的定时器／监听全停掉（不然热重载后旧实例还会继续插座位钮）。 */
export function chatStop(): void {
    if (handles === null) {
        return;
    }
    for (const off of handles.offBumps) {
        try {
            off();
        } catch {
            /* 注销失败不带走其余的 */
        }
    }
    if (handles.observer !== null) {
        try {
            handles.observer.disconnect();
        } catch {
            /* 已断 */
        }
        handles.observer = null;
    }
    if (handles.timer) {
        clearTimeout(handles.timer);
    }
    if (handles.debounce) {
        clearTimeout(handles.debounce);
    }
    for (const off of handles.offs) {
        try {
            off();
        } catch {
            /* 注销失败不带走其余的 */
        }
    }
    handles = null;
    marksStop();
    for (const node of [chat.bar, chat.edit, chat.hl, chat.marks]) {
        try {
            if (node) {
                node.remove();
            }
        } catch {
            /* 已摘掉 */
        }
    }
    chat.bar = null;
    chat.edit = null;
    chat.hl = null;
    chat.marks = null;
    chat.sel = null;
}

export function chatStart(): void {
    if (typeof document === 'undefined' || handles !== null) {
        return;
    }
    const state: WatchHandles = { offs: [], observer: null, timer: 0, debounce: 0, offBumps: [] };
    handles = state;
    const onSelectionChange = (): void => {
        if (state.timer) {
            clearTimeout(state.timer);
        }
        state.timer = setTimeout(chatCapture, 200);
    };
    const onScroll = (): void => {
        if (chat.sel !== null) {
            try {
                chatHlDraw(chat.sel);
            } catch {
                /* 重画失败等下一拍 */
            }
        }
        chatBarShow();
        chatMarks();
    };
    const onResize = (): void => {
        chatBarShow();
        chatMarks();
    };
    const bind = (target: EventTarget, type: string, listener: EventListener, capture?: boolean): void => {
        target.addEventListener(type, listener, capture);
        state.offs.push(() => {
            try {
                target.removeEventListener(type, listener, capture);
            } catch {
                /* 已注销 */
            }
        });
    };
    bind(document, 'selectionchange', onSelectionChange);
    bind(document, 'scroll', onScroll, true);
    bind(window, 'resize', onResize);
    // 叠加层不吃鼠标：点击与悬停靠坐标命中（划选不受影响）。
    bind(document, 'pointerdown', (event) => markPointerDown(event as PointerEvent), true);
    bind(document, 'click', (event) => markClick(event as MouseEvent), true);
    let raf: ReturnType<typeof setTimeout> | number | null = null;
    const onMove = (event: Event): void => {
        if (raf !== null) {
            return;
        }
        const pointer = event as PointerEvent;
        const run = (): void => {
            raf = null;
            try {
                markHover({ clientX: pointer.clientX, clientY: pointer.clientY });
            } catch {
                /* 悬停判定失败就算了 */
            }
        };
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            raf = window.requestAnimationFrame(run);
        } else {
            raf = setTimeout(run, 60);
        }
    };
    bind(document, 'pointermove', onMove, true);
    // 指针离开窗口（换窗口、滚到其它区域）＝收掉提示框与热态·不然它永远留在页面上。
    const onLeave = (event: Event): void => {
        if (event && (event as PointerEvent).relatedTarget) {
            return;
        }
        markHover(null);
    };
    bind(document, 'pointerout', onLeave);
    bind(window, 'blur', onLeave);
    if (typeof MutationObserver === 'function') {
        state.observer = new MutationObserver(() => {
            if (state.debounce) {
                clearTimeout(state.debounce);
            }
            state.debounce = setTimeout(() => {
                try {
                    chatMarks();
                } catch {
                    /* 重画失败等下一拍 */
                }
                try {
                    foldDomPass();
                } catch {
                    /* 折叠失败等下一拍 */
                }
                try {
                    seatDomPass();
                } catch {
                    /* 发送位失败等下一拍 */
                }
            }, 300);
        });
        state.observer.observe(document.body, { childList: true, subtree: true });
    }
    // 清单变了就顺带重画这两层（不直接互相 import·走 `state.onBump` 的钩子表）。
    state.offBumps.push(onBump(() => chatMarks()));
    state.offBumps.push(onBump(() => seatDomPass()));
}
