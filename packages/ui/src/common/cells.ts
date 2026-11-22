/** 共用的表格单元＝中文文案与悬停证据的唯一来源（正文面与剧情面共用·界面不得各写一份）。
 *  使用时机：面板拼行时调它们；只呈读数与证据，不作结论（验收判定归负责人·§0.2）。
 *  限制：这里不取数、不订阅切片（取数归 store 与面板）；文案是中文，枚举名只出现在悬停里。 */

/** 建一个元素（可选类名与文本）。 */
export function el(tag: string, className?: string | null, text?: string | null): HTMLElement {
    const node = document.createElement(tag);
    if (typeof className === 'string') {
        node.className = className;
    }
    if (typeof text === 'string') {
        node.textContent = text;
    }
    return node;
}

/** 生效态中文：显式态那一档一字不差照旧平台那张表（`PARA_STATE`：☐ 待验收／◇ 处理中／☑ 已验收／✗ 驳回）·
 *  派生态（归档继承）另给一档。 */
export const stateLabels: Record<string, string> = {
    pending: '☐ 待验收',
    ok: '☑ 已验收',
    rejected: '✗ 驳回',
    processing: '◇ 处理中',
    legacy: '归档继承',
};

/** 判定来源中文（枚举名只在悬停里出现·界面不撒代码词）。 */
export const sourceLabels: Record<string, string> = {
    explicit: '页面上的显式判定',
    beatInherit: '所属拍的判定继承',
    legacyArchived: '设计件归档（旧口径已验收）',
    noteDerived: '未收口批注派生',
    none: '无判定',
};

export interface ReviewCellInput {
    readonly reviewState: string;
    readonly reviewSource: string;
    readonly reviewStale: boolean;
    readonly reviewVoidState: string | null;
    readonly hash: string;
    readonly lockedHash: string | null;
}

/** 「验收态·来源」一格：只写中文；来源、现算指纹与判定锁放悬停。 */
export function reviewStateCell(input: ReviewCellInput): HTMLElement {
    const label = stateLabels[input.reviewState] ?? input.reviewState;
    let cls = 'cell-note';
    let text = label;
    if (input.reviewVoidState !== null) {
        cls = 'cell-warn';
        text = `已作废（原判 ${stateLabels[input.reviewVoidState] ?? input.reviewVoidState}）`;
    } else if (input.reviewStale) {
        cls = 'cell-warn';
        text = `${label}·待复核`;
    } else if (input.reviewState === 'ok') {
        cls = 'cell-ok';
    } else if (input.reviewState === 'rejected') {
        cls = 'cell-warn';
    }
    const node = el('span', cls, text);
    const parts = [`来源：${sourceLabels[input.reviewSource] ?? input.reviewSource}`, `现算指纹：${input.hash}`];
    if (input.lockedHash !== null) {
        parts.push(`判定锁定的指纹：${input.lockedHash}`);
    }
    node.title = parts.join('·');
    return node;
}

/** 轮转序：无显式判定→通过→退回→撤销（与旧基线同一序·撤销＝交回继承链）。 */
export function nextState(ownState: 'ok' | 'no' | null): 'ok' | 'no' | '' {
    if (ownState === null) {
        return 'ok';
    }
    return ownState === 'ok' ? 'no' : '';
}

/** 判定钮（段与拍共用·文案按「这一段／这一拍」由调用方给）。 */
export function judgeButton(
    ownState: 'ok' | 'no' | null,
    entityLabel: string,
    title: string,
    onPick: (state: 'ok' | 'no' | '') => void
): HTMLElement {
    const next = nextState(ownState);
    const button = el('button', next === 'ok' ? 'act-btn' : next === 'no' ? 'act-btn act-reject' : 'act-btn act-clear');
    button.setAttribute('type', 'button');
    button.textContent = ownState === null ? '✓ 验收' : ownState === 'ok' ? '✗ 驳回' : '↺ 撤销';
    const own = ownState === null ? '无显式判定' : ownState === 'ok' ? '已判通过' : '已判退回';
    button.title = `${entityLabel}：${own}·${title}·点一下改为${next === 'ok' ? '通过' : next === 'no' ? '退回' : '撤销（交回继承链）'}`;
    button.addEventListener('click', () => {
        onPick(next);
    });
    return button;
}

/** 「批注」一格：未收口标黄、全收口标绿、没有＝破折号。 */
export function noteCountCell(open: number, closed: number): HTMLElement {
    if (open > 0) {
        const node = el('span', 'cell-warn', `${open} 未收口`);
        node.title = `身上的批注：未收口 ${open}·已收口 ${closed}·生效态里的「处理中」由它派生`;
        return node;
    }
    if (closed > 0) {
        const node = el('span', 'cell-ok', `${closed} 已收口`);
        node.title = '身上的批注都已收口';
        return node;
    }
    return el('span', 'cell-note', '—');
}

/** 章的排列序（旧平台那一排：序章打头·其余按章号升序·认不出的排最后）。
 *  章表与台面选章条都用这一序；`GET /api/chapterstatus` 的行序是章况屏自己的降序口径·别混用。 */
export function chapterOrder(chapter: string): number {
    if (chapter === '序章') {
        return 0;
    }
    const hit = /^第(\d+)章$/.exec(chapter);
    return hit === null ? 9999 : Number(hit[1]);
}

/** 按 `chapterOrder` 升序排一份副本。 */
export function sortChapters<T>(rows: readonly T[], nameOf: (row: T) => string): T[] {
    return [...rows].sort((a, b) => chapterOrder(nameOf(a)) - chapterOrder(nameOf(b)));
}
