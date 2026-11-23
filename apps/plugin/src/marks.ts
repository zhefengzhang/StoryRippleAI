/** 落点标记（旧 `client.js:1901-2131`）：会话正文里已批注过的那一段，按行画颜色叠加层，不画小标（小标会盖住正文）。
 *  叠加层 `pointer-events:none`·不吃鼠标：划选不受影响·点击与悬停靠坐标命中测试。
 *  状态色：待发送＝选中蓝·处理中＝蓝（浅）·已验收＝绿·已移出＝灰；多条重叠后画的在上·悬停提亮并显编号。
 *  限制：只改样式不重建节点（重建会再触发自己的 MutationObserver）·锚不到就隐着等下一轮；
 *        会话区不在眼前时必须清掉命中资格（否则切标签后点别处仍会误开面板）；
 *        卸载时 `marksStop` 拆掉提示框与引用（监听归 `./watchers` 起停）。 */
import { postFlowLocate } from './bridge';
import { chat, chatEnsure, chatRows } from './chat';
import { clipOf, findRangeIn, markBody } from './chatAnchors';
import { convView } from './dom';
import { currentSessionId } from './host';
import {
    openRowPanel,
    rowPanelAnchorIs,
    rowPanelClose,
    rowPanelPlace,
    rowPanelRow,
    setRowPanelAnchor,
} from './rowPanel';
import { stateLabel } from './protocol';
import { diagnostics } from './types';
import type { PendingRow } from './types';

interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

interface Clip {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

interface MarkRef {
    row: PendingRow;
    el: HTMLElement;
    rects: Rect[];
}

let markWarnAt = 0;
let markSigCache = '';
let markRetryAt = 0;
let markRefs: MarkRef[] = [];
let markHot: MarkRef | null = null;
let markTip: HTMLElement | null = null;
/** 按下点·用来区分「在叠加层里拖选」与「点击」。 */
let markDownPt: { x: number; y: number } | null = null;
/** 最后一次已知的鼠标位置（重建叠加层后据此重判悬停）。 */
let markLastPt: { x: number; y: number } | null = null;

function markClip(body: Element): Clip {
    try {
        const view = body.closest(convView) || document.body;
        const clip = clipOf({ body, view });
        return clip;
    } catch {
        return { left: 0, top: 0, right: window.innerWidth || 0, bottom: window.innerHeight || 0 };
    }
}

/** Range → 逐行矩形（裁剪到会话可视范围）·叠加层按行画·不是一整块方框。 */
function rectsOfRange(range: Range, clip: Clip): Rect[] {
    let raw: DOMRect[] = [];
    try {
        raw = Array.prototype.slice.call(
            typeof range.getClientRects === 'function' ? range.getClientRects() : []
        ) as DOMRect[];
    } catch {
        raw = [];
    }
    if (raw.length === 0) {
        try {
            const rect = typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
            if (rect && (rect.width || rect.height)) {
                raw = [rect];
            }
        } catch {
            raw = [];
        }
    }
    const out: Rect[] = [];
    raw.forEach((rect) => {
        if (!rect || (!rect.width && !rect.height)) {
            return;
        }
        const left = Math.max(rect.left, clip.left);
        const right = Math.min(rect.right, clip.right);
        const top = Math.max(rect.top, clip.top);
        const bottom = Math.min(rect.bottom, clip.bottom);
        if (right - left < 1 || bottom - top < 1) {
            return;
        }
        out.push({ left, top, right, bottom });
    });
    return out;
}

function styleMark(el: HTMLElement, rects: Rect[]): void {
    const first = rects[0];
    if (first === undefined) {
        return;
    }
    el.style.left = first.left + 'px';
    el.style.top = first.top + 'px';
    el.style.width = first.right - first.left + 'px';
    el.style.height = first.bottom - first.top + 'px';
    rects.forEach((rect, at) => {
        let cell = el.children[at] as HTMLElement | undefined;
        if (!cell) {
            cell = document.createElement('i');
            el.appendChild(cell);
        }
        cell.style.left = rect.left + 'px';
        cell.style.top = rect.top + 'px';
        cell.style.width = rect.right - rect.left + 'px';
        cell.style.height = rect.bottom - rect.top + 'px';
    });
    while (el.children.length > rects.length) {
        try {
            el.removeChild(el.lastChild as Node);
        } catch {
            break;
        }
    }
}

function sameRects(a: Rect[], b: Rect[]): boolean {
    if (!a || !b || a.length !== b.length) {
        return false;
    }
    for (let at = 0; at < a.length; at += 1) {
        const one = a[at] as Rect;
        const other = b[at] as Rect;
        if (
            Math.abs(one.left - other.left) > 0.5 ||
            Math.abs(one.top - other.top) > 0.5 ||
            Math.abs(one.right - other.right) > 0.5 ||
            Math.abs(one.bottom - other.bottom) > 0.5
        ) {
            return false;
        }
    }
    return true;
}

/** 只改样式不重建节点（重建会再触发自己的 MutationObserver）；锚不到就隐着等下一轮。 */
function repositionMarks(sid: string): void {
    markRefs.forEach((mark) => {
        const found = markBody(mark.row, sid);
        const range =
            found.body !== null
                ? findRangeIn(found.body, mark.row.anchorText || mark.row.quote || '', Number(mark.row.occurrence) || 0)
                : null;
        const rects = range !== null ? rectsOfRange(range, markClip(found.body as Element)) : [];
        if (rects.length === 0) {
            if (mark.rects.length > 0) {
                try {
                    mark.el.style.display = 'none';
                } catch {
                    /* 隐不掉就算了 */
                }
                mark.rects = [];
            }
            markRetryAt = Date.now() + 1200;
            return;
        }
        if (sameRects(mark.rects, rects)) {
            return;
        }
        try {
            mark.el.style.display = '';
            styleMark(mark.el, rects);
        } catch {
            /* 重画失败等下一轮 */
        }
        mark.rects = rects;
    });
}

function markSignature(sid: string, rows: readonly PendingRow[]): string {
    return (
        String(sid) +
        '|' +
        rows
            .map((row) =>
                [
                    row.number,
                    row.state || 'active',
                    row.note || '',
                    row.anchorKey || '',
                    row.occurrence || 0,
                    row.quote || '',
                    row.anchorText || '',
                ].join('~')
            )
            .join('||')
    );
}

/** 会话区在不在眼前：切到「小说创作平台」等其它标签页时，会话内容被卸下或量出零尺寸。
 *  认不出宿主结构（没有 `data-conversation-content`）就不拦，留给 `chatMarks` 自己判。 */
function convVisible(): boolean {
    if (typeof document === 'undefined') {
        return true;
    }
    let el: Element | null = null;
    try {
        el = document.querySelector('[data-conversation-content]');
    } catch {
        return true;
    }
    if (el === null) {
        return true;
    }
    try {
        if (typeof el.getClientRects === 'function' && el.getClientRects().length === 0) {
            return false;
        }
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            return false;
        }
    } catch {
        /* 量不出就不拦 */
    }
    return true;
}

export function chatMarks(force?: boolean): void {
    chatEnsure();
    if (chat.marks === null) {
        return;
    }
    if (!convVisible()) {
        // 鼠标不吃正文＝坐标命中·所以隐藏起来的那几条必须取消命中资格（rects 清空）·
        // 不然切到别的标签页再点页面别处仍会误开面板。
        markRefs.forEach((mark) => {
            try {
                mark.el.style.display = 'none';
            } catch {
                /* 隐不掉就算了 */
            }
            mark.rects = [];
        });
        markTipHide();
        return;
    }
    const sid = currentSessionId();
    const rows = chatRows().filter((row) => (row.origin || 'flow') === 'chat');
    const sig = markSignature(sid, rows);
    if (!force && sig === markSigCache && Date.now() >= markRetryAt) {
        repositionMarks(sid);
        return;
    }
    markSigCache = sig;
    markRetryAt = 0;
    // 重建前开着的面板不能一判就收：重建完把它重新指到新叠加层上（负责人反馈：点气泡看详情时窗口会被自动关掉）。
    const keepRow = rowPanelAnchorIs(chat.marks) ? rowPanelRow() : null;
    chat.marks.innerHTML = '';
    markRefs = [];
    markHot = null;
    markTipHide();
    let drawn = 0;
    const missing: { n: number; st: string }[] = [];
    rows.forEach((row) => {
        const found = markBody(row, sid);
        const range =
            found.body !== null
                ? findRangeIn(found.body, row.anchorText || row.quote || '', Number(row.occurrence) || 0)
                : null;
        const rects = range !== null ? rectsOfRange(range, markClip(found.body as Element)) : [];
        if (rects.length === 0) {
            missing.push({ n: Number(row.number) || 0, st: row.state || 'active' });
            return;
        }
        const el = document.createElement('div');
        el.className = 'nc-mark st-' + (row.state || 'active');
        el.style.zIndex = String(4 + markRefs.length); // 后画的在上
        el.setAttribute('data-nc-mark', String(row.number));
        el.setAttribute('data-nc-state', row.state || 'active');
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', '批注 ' + row.number + '：' + stateLabel(row.state || 'active') + '·点开看详情');
        styleMark(el, rects);
        el.addEventListener('keydown', (event: KeyboardEvent) => {
            if (!event || (event.key !== 'Enter' && event.key !== ' ')) {
                return;
            }
            event.preventDefault();
            openRowPanel(row, el);
        });
        chat.marks?.appendChild(el);
        markRefs.push({ row, el, rects });
        drawn += 1;
    });
    if (keepRow !== null) {
        const again = chat.marks.querySelector('[data-nc-mark="' + keepRow.number + '"]');
        if (again !== null) {
            setRowPanelAnchor(again as HTMLElement);
            try {
                rowPanelPlace(again as HTMLElement);
            } catch {
                /* 重定位失败就把面板留着 */
            }
        } else {
            rowPanelClose();
        }
    }
    // 重建完按最后一次已知的鼠标位置重判一次悬停：提示框跟着新节点走·指针不在标记上就收掉。
    if (markLastPt !== null) {
        markHover({ clientX: markLastPt.x, clientY: markLastPt.y });
    }
    try {
        if (typeof window !== 'undefined') {
            diagnostics().__novelCreatorBadges = () => ({
                sid: String(sid).slice(0, 14),
                rows: rows.length,
                drawn,
                missing,
            });
        }
        if (missing.length > 0 && drawn < rows.length && Date.now() - markWarnAt > 60000) {
            markWarnAt = Date.now();
            console.log(
                '[novel-creator] 叠加层：画出 ' +
                    drawn +
                    '/' +
                    rows.length +
                    ' 条·锚不到的：' +
                    JSON.stringify(missing.slice(0, 4))
            );
        }
        if (missing.length > 0) {
            markRetryAt = Date.now() + 1200;
        }
    } catch {
        /* 现场读数拿不到就算了 */
    }
}

/** 坐标命中：后画的在上·倒序找。叠加层不吃鼠标·命中只能靠坐标。 */
function markHit(x: number, y: number): MarkRef | null {
    for (let at = markRefs.length - 1; at >= 0; at -= 1) {
        const mark = markRefs[at] as MarkRef;
        const hit = mark.rects.filter((rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
        if (hit.length > 0) {
            return mark;
        }
    }
    return null;
}

function markTipShow(mark: MarkRef, x: number, y: number): void {
    if (markTip === null) {
        markTip = document.createElement('div');
        markTip.className = 'nc-mark-tip';
        document.body.appendChild(markTip);
    }
    markTip.textContent = (Number(mark.row.number) || 0) + '. ' + stateLabel(mark.row.state || 'active');
    markTip.style.left = Math.round(x + 12) + 'px';
    markTip.style.top = Math.max(6, Math.round(y - 22)) + 'px';
}

export function markTipHide(): void {
    if (markHot !== null) {
        try {
            markHot.el.classList.remove('hot');
        } catch {
            /* 已摘掉 */
        }
        markHot = null;
    }
    if (markTip !== null) {
        try {
            markTip.remove();
        } catch {
            /* 已摘掉 */
        }
        markTip = null;
    }
}

/** 悬停＝提亮命中到的那一条＋显编号（重叠区里后画的在上·命中的就是它）。 */
export function markHover(event: { clientX: number; clientY: number } | null): void {
    if (event) {
        markLastPt = { x: event.clientX, y: event.clientY };
    }
    const mark = event ? markHit(event.clientX, event.clientY) : null;
    // 只有「命中到同一条」才短路：两个都 null 时短路＝提示框永远收不掉（负责人报的「7. 待发送」永远留在页面）。
    if (mark !== null && mark === markHot && event !== null) {
        markTipShow(mark, event.clientX, event.clientY);
        return;
    }
    if (markHot !== null) {
        try {
            markHot.el.classList.remove('hot');
        } catch {
            /* 已摘掉 */
        }
    }
    markHot = mark;
    if (mark !== null && event !== null) {
        try {
            mark.el.classList.add('hot');
        } catch {
            /* 加不上就算了 */
        }
        markTipShow(mark, event.clientX, event.clientY);
    } else {
        markTipHide();
    }
}

export function markPointerDown(event: { clientX: number; clientY: number } | null): void {
    markDownPt = event ? { x: event.clientX, y: event.clientY } : null;
}

/** 点击叠加层＝开详情面板；在叠加层里拖选（划选做新批注）不算点击。 */
export function markClick(event: { clientX: number; clientY: number } | null): void {
    const down = markDownPt;
    markDownPt = null;
    if (down === null || !event) {
        return;
    }
    if (Math.abs(event.clientX - down.x) + Math.abs(event.clientY - down.y) > 6) {
        return;
    }
    const mark = markHit(event.clientX, event.clientY);
    if (mark === null) {
        return;
    }
    openRowPanel(mark.row, mark.el);
}

/** 一条批注在正文里的锚点矩形（面板与注解框都按它定位）。 */
export function anchorRectOf(
    row: PendingRow
): DOMRect | { left: number; top: number; right: number; bottom: number; width: number; height: number } {
    const sid = row.sessionId || currentSessionId();
    const found = markBody(row, sid);
    const range =
        found.body !== null
            ? findRangeIn(found.body, row.anchorText || row.quote || '', Number(row.occurrence) || 0)
            : null;
    if (range !== null) {
        return range.getBoundingClientRect();
    }
    return { left: 24, top: 120, right: 24, bottom: 120, width: 0, height: 0 };
}

/** 定位到这一行批注的来源：会话里的走叠加层，页面里的走嵌页。 */
export function locateRow(sid: string, row: PendingRow): boolean {
    void sid; // 行上已带 `sessionId`·这个参数只为了与旧签名一致（栏里与角标面板都传）
    if (typeof document === 'undefined' || !document.body) {
        return false;
    }
    const origin = row.origin || 'flow';
    if (origin === 'chat') {
        const hit = markRefs.find((mark) => Number(mark.row.number) === Number(row.number));
        if (!hit || !hit.el) {
            return false;
        }
        try {
            hit.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch {
            /* 滚不动就算了 */
        }
        try {
            hit.el.classList.add('hot');
            setTimeout(() => {
                try {
                    hit.el.classList.remove('hot');
                } catch {
                    /* 已摘掉 */
                }
            }, 1200);
        } catch {
            /* 提亮失败不影响定位 */
        }
        return true;
    }
    if (postFlowLocate(row)) {
        return true;
    }
    const tabs = document.querySelectorAll('[data-conversation-session] button');
    let clicked = false;
    for (let at = 0; at < tabs.length; at += 1) {
        if (String(tabs[at]?.textContent || '').trim() === '小说创作平台') {
            try {
                (tabs[at] as HTMLElement).click();
            } catch {
                /* 点不动就算了 */
            }
            clicked = true;
            break;
        }
    }
    if (!clicked) {
        return false;
    }
    let tries = 0;
    const retry = (): void => {
        if (postFlowLocate(row)) {
            return;
        }
        if (tries >= 20) {
            return;
        }
        tries += 1;
        setTimeout(retry, 50);
    };
    retry();
    return true;
}

/** 卸载时把这一层的引用清掉（提示框与命中表留在页上＝下一局会误命中）。 */
export function marksStop(): void {
    markTipHide();
    markRefs = [];
    markSigCache = '';
    markLastPt = null;
    markDownPt = null;
}
