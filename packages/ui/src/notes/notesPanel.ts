/** 批注面板＝本章批注的审查留痕与状态账（旧平台「批注管理窗」在新架构上的对应面·第四条写回链）。
 *  使用时机：导航选到「批注」时挂载；章名清单与其他面板共用同一个选择器（按 `note` 种类列章）。
 *  限制：状态只由负责人在页面上翻（☐→◐→◇→☑／✗·AI 会话不改·§0.8 归属表），正文只由负责人改
 *        （AI 会话在该条的 `replies` 里回方案并署角色名·这里只呈出往来）；
 *        写回带 `rev`＝这一条当前的内容指纹（服务端比现值·不符＝409 并把现值回给页面），
 *        409 后给「已提醒过·仍要写入」那一道钮（强写也在留痕里记一笔）；
 *        删除与改绑不在这一屏（旧基线有·新链未迁·不摆假钮）。 */
import type { NoteRowView, NoteStatus } from '@contracts';
import { createChapterPicker } from '@ui/common/chapterPicker';
import { createConflictBar } from '@ui/common/conflictBar';
import { el } from '@ui/common/cells';
import { ApiError, requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 五态的中文就是枚举值本身（数据件里存的是带符号的中文·界面照呈）。 */
const statusFilters: readonly (NoteStatus | '')[] = ['', '☐ 待处理', '◐ 处理中', '◇ 已改待复核', '☑ 验收', '✗ 驳回'];

/** 状态 → 配色类（中文就是数据件里存的值·数据名不写成对象键·命名基线只管标识符）。 */
const statusChipRows: readonly { status: NoteStatus; className: string }[] = [
    { status: '☐ 待处理', className: 'cell-warn' },
    { status: '◐ 处理中', className: 'cell-note' },
    { status: '◇ 已改待复核', className: 'cell-warn' },
    { status: '☑ 验收', className: 'cell-ok' },
    { status: '✗ 驳回', className: 'cell-warn' },
];

function statusChipClass(status: NoteStatus): string {
    return statusChipRows.find((row) => row.status === status)?.className ?? 'cell-note';
}

const targetFilters: readonly (readonly [string, string])[] = [
    ['', '全部落点'],
    ['beat', '拍'],
    ['scene', '批'],
    ['chapter', '整章'],
    ['para', '¶段落'],
    ['asset', '资产档'],
];

/** 这一条落在哪儿（旧基线里段落批注可以不带 `target`·只带 pid／¶ 序数）。 */
function targetKind(row: NoteRowView): string {
    return row.target ?? 'para';
}

function targetLabel(row: NoteRowView): string {
    const kind = targetKind(row);
    if (kind === 'beat') {
        return `拍 ${row.beatId ?? '?'}`;
    }
    if (kind === 'scene') {
        return `批 ${row.sceneId ?? '?'}`;
    }
    if (kind === 'chapter') {
        return '整章';
    }
    if (kind === 'asset') {
        const path = row.path ?? '';
        return `资产 ${path.split('/').pop() ?? '?'}`;
    }
    return row.pid !== undefined ? `¶ ${row.pid}` : `¶${row.paraId ?? '?'}`;
}

function isSettled(row: NoteRowView): boolean {
    return row.status === '☑ 验收' || row.status === '✗ 驳回';
}

/** 引文一格：把划选时的前后文也带上（旧基线 `prefix/suffix` 同口径·只在悬停里给全文）。 */
function quoteCell(row: NoteRowView): HTMLElement {
    const node = el('div', 'note-quote', `「${row.quote}」`);
    if (row.prefix !== '' || row.suffix !== '') {
        node.title = `划选处上下文：…${row.prefix}【${row.quote}】${row.suffix}…`;
    }
    return node;
}

function renderReplies(host: HTMLElement, row: NoteRowView): void {
    for (const reply of row.replies) {
        const line = el('div', 'note-reply');
        const verdict = reply.verdict === undefined || reply.verdict === '' ? '' : ` · 裁定 ${reply.verdict}`;
        line.append(
            el('span', 'note-reply-by', reply.by),
            el('span', 'note-reply-text', reply.text),
            el('span', 'note-reply-at', `${reply.created}${verdict}`)
        );
        host.append(line);
    }
}

function renderRow(
    host: HTMLElement,
    row: NoteRowView,
    onFlip: (row: NoteRowView, status: NoteStatus) => void,
    onEdit: (row: NoteRowView, host: HTMLElement) => void
): void {
    const line = el('div', 'note-row');
    line.tabIndex = 0;
    line.dataset.nid = String(row.id);
    const head = el('div', 'note-head');
    head.append(
        el('span', 'note-id', `#${row.id}`),
        el('span', 'note-target', targetLabel(row)),
        el('span', statusChipClass(row.status), row.status),
        el('span', 'note-sess', row.stit === '' ? '未绑定会话' : row.stit),
        el('span', 'note-time', row.updated === '' ? row.created : row.updated)
    );
    line.append(head);
    if (row.quote !== '') {
        line.append(quoteCell(row));
    }
    const comment = el('div', 'note-comment', row.comment);
    line.append(comment);
    if (row.replies.length > 0) {
        const box = el('div', 'note-replies');
        renderReplies(box, row);
        line.append(box);
    }
    const acts = el('div', 'note-acts');
    if (!isSettled(row)) {
        const pass = el('button', 'act-btn act-pri', '通过验收');
        pass.setAttribute('type', 'button');
        pass.title = '这一条按已处理完收口（段与拍的生效态里「已收口批注」那一级由它派生）';
        pass.addEventListener('click', () => onFlip(row, '☑ 验收'));
        acts.append(pass);
    }
    if (row.status !== '◇ 已改待复核' && !isSettled(row)) {
        const revised = el('button', 'act-btn', '已改待复核');
        revised.setAttribute('type', 'button');
        revised.title = 'AI 已按这条改过、等你复查';
        revised.addEventListener('click', () => onFlip(row, '◇ 已改待复核'));
        acts.append(revised);
    }
    if (isSettled(row)) {
        const back = el('button', 'act-btn act-reject', '退回待处理');
        back.setAttribute('type', 'button');
        back.title = '把已收口的这条打回待处理（旧基线同口径·驳回不是终态）';
        back.addEventListener('click', () => onFlip(row, '☐ 待处理'));
        acts.append(back);
    }
    const edit = el('button', 'act-btn', '改正文');
    edit.setAttribute('type', 'button');
    edit.title = '就地改这条的正文（正文不得清空·要移除走删除·旧基线只页面同源可改）';
    edit.addEventListener('click', () => onEdit(row, line));
    acts.append(edit);
    line.append(acts);
    line.addEventListener('keydown', (event) => {
        if (event.key === ' ' || event.key === 'Spacebar') {
            event.preventDefault();
            onFlip(row, isSettled(row) ? '☐ 待处理' : '☑ 验收');
        } else if (event.key === 'e' || event.key === 'E') {
            event.preventDefault();
            onEdit(row, line);
        }
    });
    host.append(line);
}

const panel: PanelModule = {
    id: 'notes',
    title: '批注',
    slices: [],
    writes: ['POST /api/note/status', 'POST /api/note/edit'],
    keymap: [
        { keys: 'Space', action: '收口／退回这一条（已收口的打回待处理）' },
        { keys: 'E', action: '就地改这一条的正文' },
    ],
    mount(host: HTMLElement, ctx: UiContext): void {
        const picker = createChapterPicker('note', ctx.chapter);
        const wrap = el('div', 'panel-notes');
        const bar = el('div', 'panel-bar');
        bar.append(el('span', 'panel-label', '章'), picker.node);
        const statusBox = el('div', 'filter-group');
        const targetBox = el('div', 'filter-group');
        const summary = el('span', 'panel-summary', '加载中…');
        const body = el('div', 'panel-body');
        let chapter: string = ctx.chapter.current();
        let statusFilter: NoteStatus | '' = '';
        let targetFilter: string = '';
        let rows: NoteRowView[] = [];

        const chip = (label: string, on: boolean, onPick: () => void, group: HTMLElement): void => {
            const button = el('button', on ? 'filter-chip active' : 'filter-chip', label);
            button.setAttribute('type', 'button');
            button.addEventListener('click', () => {
                onPick();
                paint();
            });
            group.append(button);
        };

        const paintChips = (): void => {
            statusBox.replaceChildren();
            targetBox.replaceChildren();
            for (const value of statusFilters) {
                chip(
                    value === '' ? '全部状态' : value,
                    statusFilter === value,
                    () => {
                        statusFilter = value;
                    },
                    statusBox
                );
            }
            for (const [value, label] of targetFilters) {
                chip(
                    label,
                    targetFilter === value,
                    () => {
                        targetFilter = value;
                    },
                    targetBox
                );
            }
        };

        const paint = (): void => {
            const shown = rows.filter(
                (row) =>
                    (statusFilter === '' || row.status === statusFilter) &&
                    (targetFilter === '' || targetKind(row) === targetFilter)
            );
            body.replaceChildren();
            if (shown.length === 0) {
                body.append(
                    el(
                        'div',
                        'panel-empty',
                        rows.length === 0
                            ? '这一章没有批注（旧平台划选与插件送进来的都落在这件里）'
                            : '这一类没有批注。'
                    )
                );
            } else {
                for (const row of shown) {
                    renderRow(
                        body,
                        row,
                        (target, status) => void flip(target, status, false),
                        (target, line) => startEdit(target, line)
                    );
                }
            }
            const open = rows.filter((row) => row.open).length;
            summary.textContent = `${chapter} · 批注 ${rows.length} · 未收口 ${open} · 已收口 ${rows.length - open} · 屏上 ${shown.length} 条`;
        };

        async function loadNotes(): Promise<void> {
            try {
                const slice = await requestApi('GET /api/notes', { chapter });
                rows = slice.rows;
                paint();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        }

        async function flip(row: NoteRowView, status: NoteStatus, force: boolean): Promise<void> {
            try {
                const result = await requestApi('POST /api/note/status', {
                    chapter,
                    id: row.id,
                    status,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                });
                ctx.notify(
                    `批注 #${row.id} → ${status}（状态只由负责人翻·写前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                );
                await loadNotes();
            } catch (error) {
                handleWriteError(error, row, () => flip(row, status, true));
            }
        }

        /** 提一笔正文改写（返回是否写成·`force`＝已提醒过仍要写）。 */
        async function submitEdit(row: NoteRowView, text: string, force: boolean): Promise<boolean> {
            try {
                const result = await requestApi('POST /api/note/edit', {
                    chapter,
                    id: row.id,
                    text,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                });
                ctx.notify(
                    `批注 #${row.id} 的正文已写回（正文只由负责人改·改前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                );
                await loadNotes();
                return true;
            } catch (error) {
                handleWriteError(error, row, () => submitEdit(row, text, true));
                return false;
            }
        }

        function handleWriteError(error: unknown, row: NoteRowView, forceRetry: () => Promise<unknown>): void {
            if (error instanceof ApiError && error.status === 409) {
                const now = typeof error.detail.now === 'string' ? error.detail.now : '';
                const barNode = createConflictBar({
                    message: error.message,
                    nowHash: now,
                    onForce: () => {
                        barNode.remove();
                        void forceRetry();
                    },
                    onReload: () => {
                        barNode.remove();
                        void loadNotes();
                    },
                });
                const line = body.querySelector(`.note-row[data-nid="${row.id}"]`);
                (line ?? body).append(barNode);
                ctx.notify(error.message, 'warn');
                return;
            }
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }

        function startEdit(row: NoteRowView, line: HTMLElement): void {
            if (line.querySelector('.note-edit') !== null) {
                return;
            }
            const box = el('div', 'note-edit');
            const area = document.createElement('textarea');
            area.rows = 3;
            area.value = row.comment;
            const save = el('button', 'act-btn', '保存正文');
            save.setAttribute('type', 'button');
            const cancel = el('button', 'act-btn act-clear', '取消');
            cancel.setAttribute('type', 'button');
            cancel.addEventListener('click', () => box.remove());
            save.addEventListener('click', () => {
                void submitEdit(row, area.value, false).then((ok) => {
                    if (ok) {
                        box.remove();
                    }
                });
            });
            area.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    box.remove();
                } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    save.click();
                }
            });
            box.append(area, save, cancel);
            line.append(box);
            area.focus();
        }

        picker.onChange((next) => {
            chapter = next;
            void loadNotes();
        });
        paintChips();
        void (async () => {
            try {
                chapter = await picker.load((reason) => {
                    summary.textContent = reason;
                });
                await loadNotes();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();
        const unsubscribe = ctx.store.subscribe('notes', () => {
            void loadNotes();
        });
        panel.unmount = () => {
            unsubscribe();
        };
        host.append(wrap);
        wrap.append(bar, statusBox, targetBox, summary, body);
    },
};

export function createNotesPanel(): PanelModule {
    return panel;
}
