/** 会话内划选批注（旧 `client.js:1590-1875`）：在宿主聊天气泡里划选 → 「添加到对话」→ 原位写注解 → 确认即入册。
 *  认宿主内部缝的选择器在 `./dom`（无公开替代 API）。
 *  限制：只收这一层自己建的四个容器（`#nc-bar`／`#nc-edit`／`#nc-hl`／`#nc-marks`·热重载会先回收同 id 的旧容器）；
 *        监听与定时器由 `./watchers` 起停（卸载时 `chatStop` 拆干净）；重画走 `bump()`（不直接 import 叠加层那件）。 */
import { convView, occurrenceBefore } from './dom';
import { currentSessionId } from './host';
import { addPending, loadPending, removePending } from './pending';
import { bump } from './state';
import { setNotePending } from './writes';
import {
    bodyOfKey,
    clipOf,
    mainMessageOf,
    projectedText,
    quoteSourceOf,
    type ChatMessage,
    type Clip,
} from './chatAnchors';

export type { ChatMessage, Clip } from './chatAnchors';

interface Selection {
    src: ChatMessage;
    range: Range;
    rect: DOMRect;
    text: string;
    anchorText: string;
    occurrence: number;
    clip: Clip;
}

/** 这一层持有的容器与选区（`chatStop` 会把它们全拆掉）。 */
export const chat: {
    bar: HTMLElement | null;
    edit: HTMLElement | null;
    hl: HTMLElement | null;
    marks: HTMLElement | null;
    sel: Selection | null;
    timer: ReturnType<typeof setTimeout> | 0;
    editing: {
        sessionId: string;
        number: number;
        note?: string;
        anchorKey?: string;
        anchorText?: string;
        occurrence?: number;
        quote?: string;
    } | null;
} = { bar: null, edit: null, hl: null, marks: null, sel: null, timer: 0, editing: null };

export function chatRows(): ReturnType<typeof loadPending> {
    return loadPending(currentSessionId());
}

export function chatEnsure(): void {
    if (chat.bar !== null || typeof document === 'undefined' || !document.body) {
        return;
    }
    // 热重载会重新执行本模块：同 id 的旧容器先收回来，不堆重复节点。
    const make = (id: string, cls: string): HTMLElement => {
        const old = document.getElementById(id);
        if (old !== null) {
            try {
                old.innerHTML = '';
            } catch {
                /* 清不掉就换新的 */
            }
            old.className = cls;
            return old;
        }
        const node = document.createElement('div');
        node.id = id;
        node.className = cls;
        document.body.appendChild(node);
        return node;
    };
    chat.hl = make('nc-hl', '');
    chat.marks = make('nc-marks', '');
    chat.bar = make('nc-bar', '');
    chat.edit = make('nc-edit', '');
}

function clampPlace(el: HTMLElement, rc: DOMRect, clip: Clip): { left: number; top: number } {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = Math.max(clip.left + 6, Math.min(rc.left + rc.width / 2 - w / 2, clip.right - w - 6));
    let top = rc.top - h - 10;
    if (top < clip.top + 8) {
        top = rc.bottom + 10;
    }
    return { left, top: Math.max(clip.top + 8, Math.min(top, clip.bottom - h - 8)) };
}

export function chatBarShow(): void {
    chatEnsure();
    if (chat.bar === null) {
        return;
    }
    if (!chat.sel || chat.editing !== null) {
        chat.bar.style.display = 'none';
        return;
    }
    chat.bar.innerHTML = '';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nc-add';
    button.textContent = '添加到对话';
    button.onmousedown = (event: Event) => event.preventDefault();
    button.onclick = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        chatAdd();
    };
    chat.bar.appendChild(button);
    chat.bar.style.display = 'block';
    const place = clampPlace(chat.bar, chat.sel.rect, chat.sel.clip);
    chat.bar.style.left = place.left + 'px';
    chat.bar.style.top = place.top + 'px';
}

/** 高亮：按选区逐行画矩形（照 dsh-sidenote 的 annotate 高亮层），裁剪到会话可视范围。 */
export function chatHlShow(range: Range | null, clip: Clip): void {
    const hl = chat.hl;
    if (hl === null || range === null) {
        return;
    }
    try {
        hl.innerHTML = '';
    } catch {
        /* 清不掉就算了 */
    }
    let rects: DOMRect[] = [];
    try {
        rects = Array.prototype.slice.call(
            typeof range.getClientRects === 'function' ? range.getClientRects() : []
        ) as DOMRect[];
    } catch {
        rects = [];
    }
    if (rects.length === 0) {
        try {
            const rect = typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
            if (rect && (rect.width || rect.height)) {
                rects = [rect];
            }
        } catch {
            rects = [];
        }
    }
    let drawn = 0;
    rects.forEach((rect) => {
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
        const node = document.createElement('div');
        node.className = 'nc-hl-rect';
        node.style.left = left + 'px';
        node.style.top = top + 'px';
        node.style.width = right - left + 'px';
        node.style.height = bottom - top + 'px';
        hl.appendChild(node);
        drawn += 1;
    });
    hl.style.display = drawn > 0 ? 'block' : 'none';
}

export function chatHlHide(): void {
    if (chat.hl === null) {
        return;
    }
    chat.hl.style.display = 'none';
    try {
        chat.hl.innerHTML = '';
    } catch {
        /* 清不掉就算了 */
    }
}

/** 画高亮并回传裁剪后的可视范围（滚动时要按新位置重画）。 */
export function chatHlDraw(sel: Selection | null): Clip | null {
    if (!sel) {
        return null;
    }
    const clip = clipOf(sel.src);
    chatHlShow(sel.range, clip);
    return clip;
}

export function chatCapture(): void {
    if (typeof window === 'undefined' || !window.getSelection) {
        return;
    }
    const clear = (): void => {
        chat.sel = null;
        chatHlHide();
        chatBarShow();
    };
    const selection = window.getSelection();
    const raw = selection ? String(selection.toString() || '') : '';
    if (raw.trim().length < 2 || !selection || selection.rangeCount === 0) {
        clear();
        return;
    }
    const range = selection.getRangeAt(0);
    const src = quoteSourceOf(range.commonAncestorContainer) || quoteSourceOf(range.startContainer);
    if (src === null || src.streaming) {
        clear();
        return;
    }
    const endSrc = mainMessageOf(range.endContainer);
    if (endSrc === null || endSrc.body !== src.body) {
        clear();
        return;
    }
    const anchorText = projectedText(src.body, range);
    if (anchorText.trim().length < 2) {
        clear();
        return;
    }
    chat.sel = {
        src,
        range: range.cloneRange(),
        rect: range.getBoundingClientRect(),
        text: raw.trim(),
        anchorText,
        occurrence: Math.max(0, occurrenceBefore(src.body, anchorText)),
        clip: clipOf(src),
    };
    const clip = chatHlDraw(chat.sel);
    if (clip !== null) {
        chat.sel.clip = clip;
    }
    chatBarShow();
}

function chatAdd(): void {
    const sel = chat.sel;
    if (sel === null) {
        return;
    }
    const row = addPending(sel.src.sessionId, {
        origin: 'chat',
        state: 'active',
        quote: sel.text,
        anchorText: sel.anchorText,
        anchorKey: sel.src.key,
        occurrence: sel.occurrence,
        note: '',
        loc: '',
    });
    bump();
    try {
        window.getSelection()?.removeAllRanges();
    } catch {
        /* 取消选区失败不影响入册 */
    }
    chat.sel = null;
    chatHlHide();
    if (chat.bar !== null) {
        chat.bar.style.display = 'none';
    }
    chatOpenEditor(row, sel.rect);
    bump();
}

/** 注解框一打开就要能打字：先聚焦、光标落末尾；宿主可能把焦点抢回去，下一帧再兜一次。 */
function focusNoteInput(input: HTMLInputElement): void {
    const put = (): void => {
        try {
            input.focus();
            const at = input.value.length;
            input.setSelectionRange(at, at);
        } catch {
            /* 抢不到焦点就算了 */
        }
    };
    put();
    setTimeout(() => {
        if (chat.editing !== null && document.activeElement !== input) {
            put();
        }
    }, 0);
}

export function chatOpenEditor(
    row: { sessionId?: string; number: number; note?: string; anchorKey?: string },
    rc: DOMRect
): void {
    chatEnsure();
    if (chat.edit === null) {
        return;
    }
    chat.editing = { sessionId: row.sessionId || currentSessionId(), number: row.number, note: String(row.note ?? '') };
    chat.edit.innerHTML = '';
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'nc-note';
    input.placeholder = '这里可以写自己的批注…（Enter 确认·Esc 取消）';
    input.value = String(row.note || '');
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'nc-ok';
    ok.textContent = '✓';
    chat.edit.appendChild(input);
    chat.edit.appendChild(ok);
    chat.edit.style.display = 'block';
    const cbody = bodyOfKey(row.sessionId || currentSessionId(), row.anchorKey || '');
    const clip =
        cbody !== null
            ? clipOf(mainMessageOf(cbody) ?? { body: cbody, view: cbody.closest(convView) || document.body })
            : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const place = clampPlace(chat.edit, rc, clip);
    chat.edit.style.left = place.left + 'px';
    chat.edit.style.top = place.top + 'px';
    focusNoteInput(input);
    input.onkeydown = (event: KeyboardEvent) => {
        if (event.isComposing || event.keyCode === 229) {
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            chatCommit(input.value);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            chatHlHide();
            chatCancel();
        }
    };
    ok.onclick = () => chatCommit(input.value);
    setTimeout(() => document.addEventListener('mousedown', chatOutside), 0);
}

function chatOutside(event: MouseEvent): void {
    if (chat.editing === null || chat.edit === null) {
        return;
    }
    if (chat.edit.contains(event.target as Node)) {
        return;
    }
    const input = document.getElementById('nc-note') as HTMLInputElement | null;
    chatCommit(input ? input.value : '');
}

export function chatCommit(note: string): void {
    const row = chat.editing;
    chat.editing = null;
    if (chat.edit !== null) {
        chat.edit.style.display = 'none';
    }
    document.removeEventListener('mousedown', chatOutside);
    if (row === null) {
        return;
    }
    setNotePending(row.sessionId || currentSessionId(), row.number, String(note || ''));
    bump();
}

export function chatCancel(): void {
    const row = chat.editing;
    chat.editing = null;
    if (chat.edit !== null) {
        chat.edit.style.display = 'none';
    }
    document.removeEventListener('mousedown', chatOutside);
    if (row !== null) {
        removePending(row.sessionId || currentSessionId(), row.number);
        bump();
    }
}
