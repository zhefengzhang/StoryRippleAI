/** DOM 侧的公共认法＝宿主聊天气泡与会话容器、输入条卡片与自己的入口钮（旧 `client.js` 里散在各处的那几颗选择器）。
 *  宿主内部缝（无公开替代 API·选择器拄自 dsh-sidenote 0.8.2 的 `host/dom.ts`）：
 *    正文块 `[data-chat-flow-kind="assistant-step"]`、会话容器 `[data-conversation-session]`、
 *    消息锚 `[data-chat-anchor-key]`、流式态 `data-streaming`、输入条 `[data-composer-card]`。
 *  限制：只认这些属性·不碰宿主内部字段；拿不到就回 null（调用侧如实报错）。 */
import { currentSessionId } from './host';

export const mainAssistant = '[data-chat-flow-kind="assistant-step"]';
export const nonQuote =
    'button, [role="button"], input, textarea, select, [contenteditable="true"], [data-code-block-banner], [data-variant="think"], [data-nc-no-quote]';
export const convView = '[data-conversation-session]';

export function elementOf(node: Node | Element | null): Element | null {
    if (node instanceof Element) {
        return node;
    }
    return (node && node.parentElement) || null;
}

/** 输入条卡片（发送位与面板锚点都认它）。 */
export function composerCard(): HTMLElement | null {
    if (typeof document === 'undefined') {
        return null;
    }
    return (
        document.querySelector('[data-composer-seat] [data-composer-card]') ||
        document.querySelector('[data-composer-card]') ||
        document.querySelector('[data-composer-seat]')
    );
}

/** 输入条工具位上的「批注」入口＝面板的锚点（面板锚在它上方·左对齐同一条线）。 */
export function handleEl(): HTMLElement | null {
    if (typeof document === 'undefined') {
        return null;
    }
    try {
        return document.querySelector('[data-novel-creator-handle]');
    } catch {
        return null;
    }
}

/** 这张输入条属于哪条会话（卡片往上的会话容器带 `data-conversation-session`）。 */
export function composerSid(card: HTMLElement | null): string {
    try {
        const view = card && card.closest ? card.closest<HTMLElement>(convView) : null;
        const sid = view && view.dataset ? String(view.dataset.conversationSession || '') : '';
        if (sid !== '') {
            return sid;
        }
    } catch {
        /* 结构不认就退当前会话 */
    }
    return currentSessionId();
}

/** 一条文本在正文气泡里的第几次出现（重建锁点用·与 `projectedText` 同一算法）。 */
export function occurrenceBefore(body: Element, needle: string): number {
    const full = textNodesOf(body)
        .map((node) => node.data)
        .join('');
    let count = 0;
    if (full.indexOf(needle) < 0) {
        return -1;
    }
    for (let at = full.indexOf(needle); at >= 0; at = full.indexOf(needle, at + 1)) {
        count += 1;
    }
    return count - 1;
}

/** 气泡里可引的文本节点（排掉按钮／输入区与 `user-select:none` 的那些）。 */
export function textNodesOf(body: Element): Text[] {
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const out: Text[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node as Text;
        const parent = text.parentElement;
        if (parent && parent.closest(nonQuote)) {
            continue;
        }
        if (parent && typeof getComputedStyle === 'function' && getComputedStyle(parent).userSelect === 'none') {
            continue;
        }
        out.push(text);
    }
    return out;
}

export const svgNs = 'http://www.w3.org/2000/svg';

export function svgIcon(d: string, size: number, viewBox?: string): SVGSVGElement {
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', viewBox ?? '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.4');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'nc-sentChevron');
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    return svg;
}

export function copyText(text: string): boolean {
    try {
        if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            void navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        /* 落到 textarea */
    }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        return true;
    } catch {
        return false;
    }
}
