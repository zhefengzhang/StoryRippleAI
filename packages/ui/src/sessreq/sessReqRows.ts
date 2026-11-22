/** 会话请求屏的行与表单（呈现件·写回归面板）。
 *  限制：这里只画与收字段，不碰写回（面板拿整份队列去 `POST /api/sessreq`）；
 *        种类／状态／回件态的中文标签只这一份（§十七 3 单一来源）。 */
import type { SessReqKind, SessReqRowView, SessReqState } from '@contracts';
import { sessReqKinds } from '@contracts';
import { el } from '@ui/common/cells';

export const kindLabels: Record<SessReqKind, string> = {
    chap: '建这一章',
    skel: '骨架候选',
    choice: '骨架选型',
    design: '章设计',
    beat: '拆拍',
    para: '正文段',
    world: '世界观口径',
    asset: '资产候选',
};

export const stateLabels: Record<SessReqState, string> = {
    sent: '已送出',
    manual: '转人工',
    failed: '送出失败',
    timeout: '等超时',
};

export const expectLabels: Record<string, string> = { unknown: '不判', waiting: '还没到', met: '已到件' };

export function atLabel(at: number): string {
    if (at <= 0) {
        return '未记时刻';
    }
    // 这一件里的 `at` 按秒存（旧 `int(time.time())` 口径）；≥1e11 的当作毫秒读，不致读成 1970
    const d = new Date(at >= 100000000000 ? at : at * 1000);
    const pad = (n: number): string => String(n).padStart(2, '0');
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (d.getFullYear() === new Date().getFullYear()) {
        return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hm}`;
    }
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hm}`;
}

function stateChipClass(state: SessReqState): string {
    if (state === 'sent') {
        return 'sq-chip chip-sent';
    }
    if (state === 'manual') {
        return 'sq-chip chip-manual';
    }
    return 'sq-chip chip-bad';
}

/** 一行里要呈的细节（缺字段＝不呈，不留空串占位）。 */
function detailText(row: SessReqRowView): string {
    const bits: string[] = [];
    if (row.name !== row.title) {
        bits.push(`对象 ${row.name}`);
    }
    if (row.expect !== '') {
        bits.push(`等 ${row.expect}`);
    }
    if (row.expectId !== '') {
        bits.push(`标识 ${row.expectId}`);
    }
    if (row.who !== '') {
        bits.push(`交给 ${row.who}`);
    }
    if (row.sid !== '') {
        bits.push(`会话 ${row.sid}`);
    }
    if (row.note !== '') {
        bits.push(`备注 ${row.note}`);
    }
    if (row.reason !== '') {
        bits.push(`原因 ${row.reason}`);
    }
    return bits.length === 0 ? '（只记了对象与种类·没写等什么）' : bits.join(' · ');
}

export interface SessReqRowActions {
    onManual: (row: SessReqRowView) => void;
    onFailed: (row: SessReqRowView) => void;
    onDrop: (row: SessReqRowView) => void;
    /** 已按下一次「清掉」的那条 id（两下才落盘）。 */
    pendingDropId: string;
}

export function renderSessReqRow(row: SessReqRowView, actions: SessReqRowActions): HTMLElement {
    const card = el('div', 'sq-row');
    card.tabIndex = 0;
    card.dataset.sq = row.id;
    const head = el('div', 'sq-head');
    head.append(
        el('span', 'sq-kind', kindLabels[row.kind]),
        el('span', 'sq-title', row.title === '' ? row.name : row.title),
        el('span', stateChipClass(row.state), stateLabels[row.state]),
        el(
            'span',
            row.expectState === 'met' ? 'sq-chip chip-met' : 'sq-chip chip-wait',
            expectLabels[row.expectState] ?? row.expectState
        )
    );
    if (row.at > 0) {
        head.append(el('span', 'sq-at', `投递 ${atLabel(row.at)}`));
    }
    const acts = el('div', 'sq-acts');
    const toManual = el('button', 'act-btn', '转人工');
    toManual.setAttribute('type', 'button');
    toManual.addEventListener('click', () => actions.onManual(row));
    const markFailed = el('button', 'act-btn', '标失败');
    markFailed.setAttribute('type', 'button');
    markFailed.addEventListener('click', () => actions.onFailed(row));
    const drop = el('button', 'act-btn', actions.pendingDropId === row.id ? '确认清掉' : '清掉');
    drop.setAttribute('type', 'button');
    drop.addEventListener('click', () => actions.onDrop(row));
    acts.append(toManual, markFailed, drop);
    card.append(head, el('div', 'sq-detail', detailText(row)), acts);
    return card;
}

/** 表单交回来的草稿（面板拿它拼成一条完整请求）。 */
export interface SessReqDraft {
    kind: SessReqKind;
    name: string;
    title: string;
    expect: string;
    expectId: string;
}

export interface SessReqFormHandle {
    node: HTMLElement;
    focusName(): void;
    clear(): void;
}

export function createSessReqForm(onSubmit: (draft: SessReqDraft) => void): SessReqFormHandle {
    const box = el('div', 'sq-form');
    const kind = document.createElement('select');
    kind.className = 'sq-form-kind';
    for (const one of sessReqKinds) {
        const option = document.createElement('option');
        option.value = one;
        option.textContent = kindLabels[one];
        kind.append(option);
    }
    const name = document.createElement('input');
    name.className = 'sq-form-name';
    name.placeholder = '对象（章名／条目名／资产路径）';
    const title = document.createElement('input');
    title.className = 'sq-form-title';
    title.placeholder = '标题（可空·默认取对象名）';
    const expect = document.createElement('input');
    expect.className = 'sq-form-expect';
    expect.placeholder = '等什么回件（一句话·例：章表出现这一章）';
    const expectId = document.createElement('input');
    expectId.className = 'sq-form-expectid';
    expectId.placeholder = '回件标识（段号 p12／拍号 1.3·章名可空）';
    const send = el('button', 'act-btn act-on', '记下');
    send.setAttribute('type', 'button');
    const cancel = el('button', 'act-btn', '不要');
    cancel.setAttribute('type', 'button');
    box.append(kind, name, title, expect, expectId, send, cancel);

    send.addEventListener('click', () => {
        onSubmit({
            kind: kind.value as SessReqKind,
            name: name.value.trim(),
            title: title.value.trim(),
            expect: expect.value.trim(),
            expectId: expectId.value.trim(),
        });
        name.value = '';
        title.value = '';
        expect.value = '';
        expectId.value = '';
    });
    cancel.addEventListener('click', () => {
        box.hidden = true;
    });
    return {
        node: box,
        focusName(): void {
            name.focus();
        },
        clear(): void {
            name.value = '';
            title.value = '';
            expect.value = '';
            expectId.value = '';
        },
    };
}
