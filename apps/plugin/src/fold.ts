/** 折叠退路（DOM 级·不依赖宿主 seam·旧 `client.js:2427-2667`）：把已发消息里的协议块收起来。
 *  seam 挂上时会先画 chip，我们检测到就不重复插；seam 掉注册时这一层兜住（本插件不注册 userText seam·让给 dsh-sidenote）。
 *  chip 与面板完全照 dsh-sidenote 的 `SentContext`/`ContextChip`（`NativeUserContext.tsx:60-130`）。
 *  限制：输入框、可编辑区、输入卡里的文本不收合；已收合过的那段不再动；
 *        悬停打开的面板要能接住鼠标（从 chip 移进面板时不关·只清掉那个 160ms 的关闭定时器）；
 *        `domFoldClose()` 必须逐条注销它挂的监听（卸载与重开都走这一句）。 */
import { svgIcon } from './dom';
import { foldHead, parseProtocolPrefix, type ProtocolPrefix } from './protocol';
import { diagnostics } from './types';

let domFoldPanel: HTMLElement | null = null;
let domFoldOpen: { chip: HTMLElement; items: ProtocolPrefix['items']; pinned: boolean } | null = null;
let domFoldTimer: ReturnType<typeof setTimeout> | null = null;
const domFoldOffs: (() => void)[] = [];

/** 这一层收合了几段／累计几段（现场读数·`window.__novelFoldCount`）。 */
export const foldStats = { last: 0, total: 0 };

function domFoldClearTimer(): void {
    if (domFoldTimer !== null) {
        try {
            clearTimeout(domFoldTimer);
        } catch {
            /* 已清 */
        }
        domFoldTimer = null;
    }
}

export function domFoldClose(): void {
    domFoldClearTimer();
    domFoldOpen = null;
    if (domFoldPanel === null) {
        return;
    }
    try {
        domFoldPanel.remove();
    } catch {
        /* 已经不在页上 */
    }
    domFoldPanel = null;
    for (const off of domFoldOffs) {
        try {
            off();
        } catch {
            /* 注销失败不带走其余的 */
        }
    }
    domFoldOffs.length = 0;
}

/** 面板定位：照 sidenote —— 在会话视图范围内，优先向上，宽 min(420)，高 min(280, 视口高/3)。 */
function domFoldPlace(chip: HTMLElement): void {
    if (domFoldPanel === null) {
        return;
    }
    const rect = chip.getBoundingClientRect();
    const vw = (typeof window !== 'undefined' && window.innerWidth) || 1200;
    const vh = (typeof window !== 'undefined' && window.innerHeight) || 800;
    const viewEl = (chip.closest && chip.closest('[data-conversation-session]')) || document.documentElement;
    type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };
    let view: Box;
    try {
        const measured = viewEl.getBoundingClientRect();
        view =
            measured.width || measured.height
                ? measured
                : { left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh };
    } catch {
        view = { left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh };
    }
    const hasChip = Boolean(rect && (rect.width || rect.height));
    const left = Math.max(12, view.left + 12);
    const right = Math.min(vw - 12, view.right - 12);
    const top = Math.max(12, view.top + 12);
    const bottom = Math.min(vh - 12, view.bottom - 12);
    if (hasChip && (rect.bottom < top || rect.top > bottom)) {
        domFoldClose();
        return;
    }
    const width = Math.min(420, right - left);
    const above = rect.top - top - 8;
    const below = bottom - rect.bottom - 8;
    const preferAbove = above >= Math.min(280, vh / 3) || above >= below;
    const style = domFoldPanel.style;
    style.width = width + 'px';
    style.left = Math.max(left, Math.min(hasChip ? rect.left : left, right - width)) + 'px';
    style.maxHeight = Math.min(280, vh / 3, preferAbove ? above : below) + 'px';
    if (preferAbove) {
        style.top = 'auto';
        style.bottom = vh - (hasChip ? rect.top : vh - top) + 8 + 'px';
    } else {
        style.bottom = 'auto';
        style.top = (hasChip ? rect.bottom : top) + 8 + 'px';
    }
}

function domFoldOpenPanel(chip: HTMLElement, items: ProtocolPrefix['items'], pinned: boolean): HTMLElement {
    domFoldClose();
    const box = document.createElement('div');
    box.className = 'nc-contextPanel nc-sentPreview';
    box.setAttribute('role', 'dialog');
    box.setAttribute('tabindex', '-1');
    box.setAttribute('aria-label', '批注 ×' + items.length);
    box.setAttribute('data-nc-dom-panel', '');
    if (pinned) {
        box.setAttribute('data-pinned', '');
    }
    box.setAttribute('data-nc-no-quote', '');
    // 悬停打开的面板要能接住鼠标：从 chip 移进面板时不关（只清掉那个 160ms 的关闭定时器）。
    box.addEventListener('pointerenter', () => domFoldClearTimer());
    box.addEventListener('pointerleave', () => domFoldLeave());
    const list = document.createElement('ul');
    list.className = 'nc-contextList';
    items.forEach((item, at) => {
        const li = document.createElement('li');
        li.className = 'nc-contextItem';
        const num = document.createElement('span');
        num.className = 'nc-contextNumber';
        num.textContent = (item.id || at + 1) + '.';
        if (item.loc) {
            num.title = item.loc;
        }
        const content = document.createElement('div');
        content.className = 'nc-contextContent';
        const lab1 = document.createElement('div');
        lab1.className = 'nc-contextLabel';
        lab1.textContent = item.kind === 'reflow' ? '答（侧边回答）' : '所选文本';
        const txt1 = document.createElement('div');
        txt1.className = 'nc-contextText';
        txt1.textContent = item.quote || '';
        content.appendChild(lab1);
        content.appendChild(txt1);
        if (item.note) {
            const lab2 = document.createElement('div');
            lab2.className = 'nc-contextLabel';
            lab2.textContent = item.kind === 'reflow' ? '问（同批带回）' : '用户评论';
            const txt2 = document.createElement('div');
            txt2.className = 'nc-contextText';
            txt2.textContent = item.note;
            content.appendChild(lab2);
            content.appendChild(txt2);
        }
        li.appendChild(num);
        li.appendChild(content);
        list.appendChild(li);
    });
    box.appendChild(list);
    document.body.appendChild(box);
    domFoldPanel = box;
    domFoldOpen = { chip, items, pinned };
    chip.setAttribute('aria-expanded', 'true');
    chip.classList.add('nc-sentChipOpen');
    domFoldPlace(chip);
    const place = (): void => {
        try {
            domFoldPlace(chip);
        } catch {
            /* 量不到就算了 */
        }
    };
    try {
        window.addEventListener('scroll', place, true);
        domFoldOffs.push(() => {
            try {
                window.removeEventListener('scroll', place, true);
            } catch {
                /* 已注销 */
            }
        });
        window.addEventListener('resize', place);
        domFoldOffs.push(() => {
            try {
                window.removeEventListener('resize', place);
            } catch {
                /* 已注销 */
            }
        });
        const outside = (event: MouseEvent): void => {
            if (domFoldPanel === null) {
                return;
            }
            const target = event.target as Node;
            if (chip.contains(target) || box.contains(target)) {
                return;
            }
            domFoldClose();
        };
        document.addEventListener('pointerdown', outside);
        domFoldOffs.push(() => {
            try {
                document.removeEventListener('pointerdown', outside);
            } catch {
                /* 已注销 */
            }
        });
        const onKey = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape') {
                return;
            }
            event.preventDefault();
            domFoldClose();
            try {
                chip.focus();
            } catch {
                /* 抢不回焦点就算了 */
            }
        };
        document.addEventListener('keydown', onKey);
        domFoldOffs.push(() => {
            try {
                document.removeEventListener('keydown', onKey);
            } catch {
                /* 已注销 */
            }
        });
    } catch {
        /* 挂不上监听就不拦渲染 */
    }
    if (pinned) {
        try {
            box.focus();
        } catch {
            /* 抢不到焦点就算了 */
        }
    }
    return box;
}

function domFoldLeave(): void {
    domFoldClearTimer();
    if (domFoldOpen !== null && domFoldOpen.pinned) {
        return;
    }
    if (typeof setTimeout !== 'function') {
        return;
    }
    domFoldTimer = setTimeout(() => {
        domFoldTimer = null;
        if (domFoldOpen !== null && !domFoldOpen.pinned) {
            domFoldClose();
        }
    }, 160);
}

/** chip 本体：图标＋「批注 ×N」＋下箭头（与 sidenote 的 `sentChip` 同结构）。 */
function domFoldChip(items: ProtocolPrefix['items']): HTMLElement {
    const group = document.createElement('span');
    group.className = 'nc-sentChipGroup';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nc-sentChip';
    button.setAttribute('data-nc-dom-chip', '');
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.appendChild(svgIcon('M2.5 3.5h11M2.5 7h11M2.5 10.5h7', 12));
    const label = document.createElement('span');
    const reflows = items.filter((item) => item.kind === 'reflow').length;
    label.textContent =
        reflows > 0 ? '批注 ×' + (items.length - reflows) + ' · 侧边回答 ×' + reflows : '批注 ×' + items.length;
    button.appendChild(label);
    button.appendChild(svgIcon('M4 6l4 4 4-4', 12));
    button.addEventListener('pointerenter', (event: PointerEvent) => {
        if (event && event.pointerType === 'touch') {
            return;
        }
        domFoldClearTimer();
        if (domFoldOpen === null && typeof setTimeout === 'function') {
            domFoldTimer = setTimeout(() => {
                domFoldTimer = null;
                if (domFoldOpen === null) {
                    domFoldOpenPanel(button, items, false);
                }
            }, 180);
        }
    });
    button.addEventListener('pointerleave', domFoldLeave);
    button.addEventListener('click', (event: Event) => {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        if (domFoldOpen !== null && domFoldOpen.pinned) {
            domFoldClose();
        } else {
            domFoldOpenPanel(button, items, true);
        }
    });
    group.appendChild(button);
    return group;
}

/** 收合范围：优先宿主会话视图；没有就退到聊天流行元素的父层；再没有就整页扫。 */
function foldRoots(): Element[] {
    const out: Element[] = [];
    try {
        const views = document.querySelectorAll('[data-conversation-session]');
        for (const view of views) {
            out.push(view);
        }
        if (out.length > 0) {
            return out;
        }
        const flows = document.querySelectorAll('[data-chat-flow-kind]');
        for (const flow of flows) {
            const parent = flow.parentElement;
            if (parent !== null && out.indexOf(parent) < 0) {
                out.push(parent);
            }
        }
        if (out.length > 0) {
            return out;
        }
        if (document.body) {
            out.push(document.body);
        }
    } catch {
        /* 扫不到就不收 */
    }
    return out;
}

export function foldDomPass(): number {
    if (typeof document === 'undefined' || !document.body) {
        return 0;
    }
    if (typeof document.createTreeWalker !== 'function' || typeof NodeFilter === 'undefined') {
        return 0;
    }
    let done = 0;
    const roots = foldRoots();
    for (const root of roots) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        let node = walker.nextNode();
        while (node !== null) {
            const text = node as Text;
            const value = text.nodeValue || '';
            if (value.indexOf(foldHead) !== 0) {
                node = walker.nextNode();
                continue;
            }
            const prefix = parseProtocolPrefix(value);
            if (prefix === null) {
                node = walker.nextNode();
                continue;
            }
            const host = text.parentElement;
            if (host === null) {
                node = walker.nextNode();
                continue;
            }
            // 输入框、可编辑区、输入卡里的文本不收合；已收合过的那段也不再动。
            if (host.closest('[contenteditable="true"], textarea, [data-composer-card], [data-nc-dom-fold]')) {
                node = walker.nextNode();
                continue;
            }
            const parent = text.parentNode;
            if (parent === null) {
                node = walker.nextNode();
                continue;
            }
            text.splitText(Math.min(prefix.length, (text.nodeValue || '').length));
            const hide = document.createElement('span');
            hide.setAttribute('data-nc-dom-fold', '');
            hide.className = 'nc-sentChips';
            hide.style.display = 'none';
            parent.insertBefore(hide, text);
            hide.appendChild(text);
            parent.insertBefore(domFoldChip(prefix.items), hide);
            done += 1;
            node = walker.nextNode();
        }
    }
    foldStats.last = done;
    if (done > 0) {
        foldStats.total += done;
        try {
            if (typeof window !== 'undefined') {
                const holder = diagnostics();
                holder.__novelFoldCount = (holder.__novelFoldCount ?? 0) + done;
            }
        } catch {
            /* 现场读数拿不到就算了 */
        }
    }
    return done;
}
