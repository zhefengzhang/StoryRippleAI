/** 会话正文里的「锚」＝哪条会话、哪个气泡、哪一段文本（旧 `client.js:1604-1676`＋`:1876-1899`）。
 *  为什么单独一份：划选批注（`./chat`）与落点叠加层（`./marks`）要用同一套认法·拆两处就会各写一份判序。
 *  限制：认宿主内部缝的选择器在 `./dom`（无公开替代 API）；
 *        锁点用的投影文本与重建锁点必须同算法（只拼文本节点·不带块级换行）。 */
import { convView, elementOf, mainAssistant, nonQuote, textNodesOf } from './dom';
import { currentSessionId } from './host';

export interface ChatMessage {
    body: HTMLElement;
    view: HTMLElement;
    anchor: HTMLElement;
    key: string;
    sessionId: string;
    streaming: boolean;
}

export interface Clip {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export function mainMessageOf(node: Node | Element | null): ChatMessage | null {
    const el = elementOf(node);
    const body = el && typeof el.closest === 'function' ? el.closest<HTMLElement>(mainAssistant) : null;
    if (body === null) {
        return null;
    }
    const view = body.closest<HTMLElement>(convView);
    const sessionId = (view && view.dataset ? view.dataset.conversationSession : '') || currentSessionId();
    if (sessionId === '') {
        return null;
    }
    const anchor = body.closest<HTMLElement>('[data-chat-anchor-key]') || body;
    return {
        body,
        view: view || document.body,
        anchor,
        key: anchor.dataset ? anchor.dataset.chatAnchorKey || '' : '',
        sessionId,
        streaming: body.hasAttribute('data-streaming') || body.querySelector('[data-streaming]') !== null,
    };
}

export function quoteSourceOf(node: Node | Element | null): ChatMessage | null {
    const el = elementOf(node);
    if (!el || (el.closest && el.closest(nonQuote))) {
        return null;
    }
    if (el.closest && el.closest('#panel')) {
        return null; // 流向页 iframe 里自己的划选走另一条链
    }
    return mainMessageOf(node);
}

/** 锁点用的投影文本：只拼文本节点（不带块级换行）——捕获与重建锁点用同一算法。 */
export function projectedText(body: Element, range: Range | null): string {
    return textNodesOf(body)
        .map((node) => {
            if (!range) {
                return node.data;
            }
            if (!range.intersectsNode(node)) {
                return '';
            }
            const start = node === range.startContainer ? range.startOffset : 0;
            const end = node === range.endContainer ? range.endOffset : node.length;
            return node.data.slice(start, end);
        })
        .join('');
}

/** 在消息体内按（投影）文本＋第几次出现找回一个 Range（角标定位用）。 */
export function findRangeIn(body: Element, needle: string, occurrence: number): Range | null {
    if (needle === '') {
        return null;
    }
    const nodes = textNodesOf(body);
    const full = nodes.map((node) => node.data).join('');
    let at = -1;
    let seen = 0;
    for (let i = full.indexOf(needle); i >= 0; i = full.indexOf(needle, i + 1)) {
        if (seen === (occurrence || 0)) {
            at = i;
            break;
        }
        seen += 1;
    }
    if (at < 0) {
        return null;
    }
    const endAt = at + needle.length;
    let acc = 0;
    let startNode: Text | null = null;
    let startOffset = 0;
    let endNode: Text | null = null;
    let endOffset = 0;
    for (const node of nodes) {
        const len = node.data.length;
        if (startNode === null && at < acc + len) {
            startNode = node;
            startOffset = at - acc;
        }
        if (endAt <= acc + len) {
            endNode = node;
            endOffset = endAt - acc;
            break;
        }
        acc += len;
    }
    if (startNode === null || endNode === null) {
        return null;
    }
    try {
        const range = document.createRange();
        range.setStart(startNode, startOffset);
        range.setEnd(endNode, endOffset);
        return range;
    } catch {
        return null;
    }
}

/** 锚点 key 找不到时的退路：按文本在同会话的助手气泡里找（轮次被折叠/重排时 key 会变）。 */
export function bodyByText(sid: string, needle: string, occurrence: number): HTMLElement | null {
    if (needle === '') {
        return null;
    }
    const list = [...document.querySelectorAll<HTMLElement>(mainAssistant)];
    let seen = 0;
    const want = Math.max(0, Number(occurrence) || 0);
    for (const body of list) {
        const found = mainMessageOf(body);
        if (found === null || found.sessionId !== sid) {
            continue;
        }
        if (!(body.textContent || '').includes(needle)) {
            continue;
        }
        if (seen++ < want) {
            continue;
        }
        return body;
    }
    return null;
}

export function bodyOfKey(sid: string, key: string): HTMLElement | null {
    if (key === '') {
        return null;
    }
    const list = [...document.querySelectorAll<HTMLElement>(mainAssistant)];
    for (const body of list) {
        const found = mainMessageOf(body);
        if (found !== null && found.sessionId === sid && found.key === key) {
            return body;
        }
    }
    return null;
}

/** 一条批注对应的正文气泡：先按 key，再按文本退路。 */
export function markBody(
    row: { anchorKey?: string; anchorText?: string; quote?: string; occurrence?: number },
    sid: string
): { body: HTMLElement | null; via: string } {
    const byKey = bodyOfKey(sid, row.anchorKey || '');
    if (byKey !== null) {
        return { body: byKey, via: 'key' };
    }
    const byText = bodyByText(sid, row.anchorText || row.quote || '', Number(row.occurrence) || 0);
    if (byText !== null) {
        return { body: byText, via: 'text' };
    }
    return { body: null, via: 'none' };
}

/** 可视裁剪范围：沿祖先链把滚动容器的边界收进来（高亮与浮层都不能超出会话区）。 */
export function clipOf(src: { body: Element; view: Element }): Clip {
    let clip: Clip = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    for (let p: Element | null = src.body.parentElement; p !== null; p = p.parentElement) {
        const st = typeof getComputedStyle === 'function' ? getComputedStyle(p) : null;
        const rc = p.getBoundingClientRect();
        if (p === src.view || (st && /auto|scroll|hidden|clip/.test(st.overflowX + st.overflowY))) {
            if (rc.width > 0 && rc.height > 0) {
                clip = {
                    left: Math.max(clip.left, rc.left),
                    top: Math.max(clip.top, rc.top),
                    right: Math.min(clip.right, rc.right),
                    bottom: Math.min(clip.bottom, rc.bottom),
                };
            }
        }
        if (p === document.body) {
            break;
        }
    }
    const seat = src.view.querySelector && src.view.querySelector('[data-composer-seat]');
    if (seat) {
        const rect = seat.getBoundingClientRect();
        if (rect.width > 0) {
            clip.bottom = Math.min(clip.bottom, rect.top);
        }
    }
    return clip;
}
