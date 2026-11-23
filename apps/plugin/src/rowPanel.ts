/** 批注详情面板（旧 `client.js:2134-2351`）：叠加层点开就是它·只读＋动作，不改已发出的消息。
 *  限制：一条批注只开一个面板（再点同一条＝收起）；重建叠加层时面板不是一判就收（由 `./marks` 把锚点换到新节点上）；
 *        监听在捕获阶段挂（宿主很多容器会在冒泡里 `stopPropagation`）·关闭与卸载时逐条注销（§四）。 */
import { chatOpenEditor } from './chat';
import { copyText } from './dom';
import { anchorRectOf } from './marks';
import { addPending, removePending } from './pending';
import { hhmm, stateLabel } from './protocol';
import { inputNoticeTarget, bump } from './state';
import { currentSessionId } from './host';
import { rowAction } from './writes';
import type { PendingRow } from './types';

let rowPanel: HTMLElement | null = null;
let rowPanelCurrent: PendingRow | null = null;
let rowPanelAnchor: HTMLElement | null = null;
const rowPanelOffs: (() => void)[] = [];

export function rowPanelRow(): PendingRow | null {
    return rowPanelCurrent;
}

/** 面板的锚点是不是还挂在这个容器里（叠加层重建时要据此决定收还是换锚）。 */
export function rowPanelAnchorIs(container: HTMLElement | null): boolean {
    return Boolean(
        rowPanel &&
        rowPanelAnchor &&
        rowPanelAnchor.closest &&
        container &&
        rowPanelAnchor.closest('#nc-marks') === container
    );
}

export function setRowPanelAnchor(anchor: HTMLElement | null): void {
    rowPanelAnchor = anchor;
}

export function rowPanelClose(): void {
    if (rowPanel === null) {
        return;
    }
    try {
        rowPanel.remove();
    } catch {
        /* 已经不在页上 */
    }
    rowPanel = null;
    if (rowPanelAnchor !== null) {
        try {
            rowPanelAnchor.setAttribute('aria-expanded', 'false');
        } catch {
            /* 节点已摘 */
        }
    }
    rowPanelCurrent = null;
    rowPanelAnchor = null;
    for (const off of rowPanelOffs) {
        try {
            off();
        } catch {
            /* 注销失败不带走其余的 */
        }
    }
    rowPanelOffs.length = 0;
}

export function rowPanelPlace(anchor: HTMLElement | null): void {
    if (rowPanel === null || anchor === null) {
        return;
    }
    if (anchor.isConnected === false) {
        rowPanelClose();
        return;
    }
    const rect = anchor.getBoundingClientRect();
    const vw = (typeof window !== 'undefined' && window.innerWidth) || 1200;
    const vh = (typeof window !== 'undefined' && window.innerHeight) || 800;
    const width = Math.min(420, vw - 24);
    const height = rowPanel.offsetHeight || 0;
    const left = Math.max(12, Math.min(rect.left - 10, vw - width - 12));
    let top = rect.bottom + 8;
    if (top + height > vh - 12) {
        top = rect.top - height - 8;
    }
    rowPanel.style.width = width + 'px';
    rowPanel.style.left = left + 'px';
    rowPanel.style.top = Math.max(12, Math.min(top, vh - height - 12)) + 'px';
    rowPanel.style.maxHeight = Math.min(360, vh - 60) + 'px';
}

function label(text: string): HTMLElement {
    const node = document.createElement('div');
    node.className = 'nc-contextLabel';
    node.textContent = text;
    return node;
}

function textNode(text: string): HTMLElement {
    const node = document.createElement('div');
    node.className = 'nc-contextText';
    node.textContent = text;
    return node;
}

function action(text: string, onClick: () => void, tone?: string): HTMLButtonElement {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'nc-rowAct' + (tone ? ' ' + tone : '');
    node.textContent = text;
    node.addEventListener('click', (event: Event) => {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        onClick();
    });
    return node;
}

/** 一条批注的详情：编号／位置／状态＋引文全句＋注解＋动作。已发条目不在这里改（改也改不到已发消息）。 */
export function openRowPanel(row: PendingRow, anchor: HTMLElement | null): HTMLElement | null {
    if (!row) {
        return null;
    }
    if (
        rowPanel !== null &&
        rowPanelCurrent &&
        Number(rowPanelCurrent.number) === Number(row.number) &&
        rowPanelAnchor === anchor
    ) {
        rowPanelClose();
        return null;
    }
    rowPanelClose();
    const sid = row.sessionId || currentSessionId();
    const state = row.state || 'active';
    const accepted = state === 'accepted';
    const box = document.createElement('div');
    box.className = 'nc-contextPanel nc-rowPanel';
    box.setAttribute('role', 'dialog');
    box.setAttribute('tabindex', '-1');
    box.setAttribute('data-nc-no-quote', '');
    box.setAttribute('data-nc-row-panel', String(row.number));
    box.setAttribute('aria-label', '批注 ' + row.number + ' 详情');

    const head = document.createElement('div');
    head.className = 'nc-rowHead';
    const num = document.createElement('span');
    num.className = 'nc-rowNum';
    num.textContent = (Number(row.number) || 0) + '.';
    head.appendChild(num);
    if (row.loc) {
        const loc = document.createElement('span');
        loc.className = 'nc-rowLoc';
        loc.textContent = row.loc;
        head.appendChild(loc);
    }
    const stateTag = document.createElement('span');
    stateTag.className = 'nc-rowState' + (accepted ? ' ok' : '');
    stateTag.textContent = accepted
        ? '已验收' + (row.acceptedAt ? ' ' + hhmm(row.acceptedAt) : '')
        : stateLabel(state) +
          ' · 未验收' +
          (state !== 'active' && row.sentAt ? ' · ' + hhmm(row.sentAt) + ' 发出' : '');
    head.appendChild(stateTag);

    const body = document.createElement('div');
    body.className = 'nc-rowBody';
    body.appendChild(label('所选文本'));
    body.appendChild(textNode(row.quote || ''));
    body.appendChild(label('用户评论'));
    if (row.note) {
        body.appendChild(textNode(String(row.note)));
    } else {
        const none = textNode('（无批注）');
        none.style.color = 'var(--dsw-alias-label-tertiary, #7b8794)';
        body.appendChild(none);
    }

    const acts = document.createElement('div');
    acts.className = 'nc-rowActs';
    acts.appendChild(
        action('复制', () => {
            const copy = String(row.quote || '') + (row.note ? '\n\n' + String(row.note) : '');
            copyText(copy);
            try {
                inputNoticeTarget()?.notify?.('info', '已复制这条批注');
            } catch {
                /* 宿主没给 notice 面就算了 */
            }
            rowPanelClose();
        })
    );
    if (state !== 'active') {
        acts.appendChild(
            action('重新加入待发', () => {
                addPending(sid, {
                    origin: 'chat',
                    state: 'active',
                    quote: row.quote ?? '',
                    anchorText: row.anchorText ?? '',
                    anchorKey: row.anchorKey ?? '',
                    occurrence: row.occurrence ?? 0,
                    note: row.note ?? '',
                    loc: row.loc ?? '',
                });
                rowPanelClose();
                bump();
            })
        );
    }
    // 验收不分新旧：待发送、处理中、已验收三种状态都能点；走 rowAction 与侧栏共用一套流转。
    acts.appendChild(
        action(accepted ? '撤销验收' : '通过验收', () => {
            rowAction(sid, row, accepted ? 'undoAccept' : 'accept');
            rowPanelClose();
            bump();
        })
    );
    if (state === 'active') {
        acts.appendChild(
            action('编辑批注', () => {
                const rect = anchorRectOf(row);
                rowPanelClose();
                chatOpenEditor(row, rect as DOMRect);
            })
        );
    }
    // 删除不分状态：待发（＝不移发了）、处理中、已验收都能删，删完角标一起消失。
    acts.appendChild(
        action(
            state === 'active' ? '删除批注（不移发）' : '删除批注',
            () => {
                removePending(sid, Number(row.number) || 0);
                rowPanelClose();
                bump();
            },
            'danger'
        )
    );
    acts.appendChild(action('关闭', () => rowPanelClose()));

    box.appendChild(head);
    box.appendChild(body);
    box.appendChild(acts);
    document.body.appendChild(box);
    rowPanel = box;
    rowPanelCurrent = row;
    rowPanelAnchor = anchor;
    if (anchor !== null) {
        try {
            anchor.setAttribute('aria-expanded', 'true');
        } catch {
            /* 节点已摘 */
        }
    }
    try {
        rowPanelPlace(anchor);
    } catch {
        /* 量不到就不定位 */
    }

    const outside = (event: MouseEvent): void => {
        if (rowPanel === null) {
            return;
        }
        if (
            rowPanel.contains(event.target as Node) ||
            (anchor && anchor.contains && anchor.contains(event.target as Node))
        ) {
            return;
        }
        rowPanelClose();
    };
    // 捕获阶段：宿主很多容器会在冒泡里 stopPropagation，冒泡监听会被吃掉。
    document.addEventListener('pointerdown', outside, true);
    rowPanelOffs.push(() => {
        try {
            document.removeEventListener('pointerdown', outside, true);
        } catch {
            /* 已注销 */
        }
    });
    document.addEventListener('mousedown', outside, true);
    rowPanelOffs.push(() => {
        try {
            document.removeEventListener('mousedown', outside, true);
        } catch {
            /* 已注销 */
        }
    });
    const onKey = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape') {
            return;
        }
        event.preventDefault();
        rowPanelClose();
        try {
            if (anchor && anchor.focus) {
                anchor.focus();
            }
        } catch {
            /* 抢不回焦点就算了 */
        }
    };
    document.addEventListener('keydown', onKey, true);
    rowPanelOffs.push(() => {
        try {
            document.removeEventListener('keydown', onKey, true);
        } catch {
            /* 已注销 */
        }
    });
    const place = (): void => {
        try {
            rowPanelPlace(rowPanelAnchor);
        } catch {
            /* 量不到就算了 */
        }
    };
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    rowPanelOffs.push(() => {
        try {
            window.removeEventListener('scroll', place, true);
        } catch {
            /* 已注销 */
        }
        try {
            window.removeEventListener('resize', place);
        } catch {
            /* 已注销 */
        }
    });
    try {
        box.focus({ preventScroll: true });
    } catch {
        /* 抢不到焦点就算了 */
    }
    return box;
}
