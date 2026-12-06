/** 批注行＝一行批注的界面形状（状态配色、落点文案、引文与回复往来）。
 *  使用时机：批注面板（`notes/notesPanel.ts`）画每一行时调 `renderNoteRow`；台面正文面的待批注窗
 *            （`desk/deskNoteSheet.ts`）也用同一份；筛选片要按落点分类也读 `targetKind`。
 *  为什么在 `common/`：行卡是「一行批注」这张界面的本体，批注屏与台面正文面都要——
 *            面板不得引兄弟面板（§十七 1），所以这一族跟 `conflictBar.ts`／`inlineEdit.ts` 一样住在共用层。
 *  限制：这里只画不取数、不写回——三个动作（翻状态／改正文／删除）由调用侧给回调，状态机只有一处；
 *        中文状态串就是数据件里存的值（界面照呈·不另造一套标签）。 */
import type { NoteRowView, NoteStatus } from '@contracts';
import { el } from '@ui/runtime/dom';
import { cellNote, cellOk, cellWarn } from '@ui/design-system/reviewCell.css';
import * as css from '@ui/notes/notes.css';
// 批注行一族的符号·用命名空间导入避开同名遮蔽（ci:arch 的符号名冲突闸门就是防这一类）。本件局部变量
// 里本来就有 line／list／box／head／form／by／text／acts 这些名字·不逐个起别名。
import * as nr from '@ui/common/noteRows.css';

/** 状态 → 配色类（中文就是数据件里存的值·数据名不写成对象键·命名基线只管标识符）。 */
const statusChipRows: readonly { status: NoteStatus; className: string }[] = [
    { status: '☐ 待处理', className: cellWarn },
    { status: '◐ 处理中', className: cellNote },
    { status: '◇ 已改待复核', className: cellWarn },
    { status: '☑ 验收', className: cellOk },
    { status: '✗ 驳回', className: 'cell-warn' },
];

export function statusChipClass(status: NoteStatus): string {
    return statusChipRows.find((row) => row.status === status)?.className ?? 'cell-note';
}

/** 这一条落在哪儿（旧基线里段落批注可以不带 `target`·只带 pid／段序数）。 */
export function targetKind(row: NoteRowView): string {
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
    if (kind === 'skel') {
        return `骨架候选 ${row.optionId ?? '?'}`;
    }
    if (kind === 'asset') {
        const path = row.path ?? '';
        return `资产 ${path.split('/').pop() ?? '?'}`;
    }
    return row.pid !== undefined ? `段 ${row.pid}` : `第${row.paraId ?? '?'}段`;
}

/** 已收口（☑ 验收／✗ 驳回）——收口与退回的钮按这一判定换。 */
export function isSettledRow(row: NoteRowView): boolean {
    return row.status === '☑ 验收' || row.status === '✗ 驳回';
}

/** 引文一格：把划选时的前后文也带上（旧基线 `prefix/suffix` 同口径·只在悬停里给全文）。 */
function quoteCell(row: NoteRowView): HTMLElement {
    const node = el('div', { class: nr.noteQuote, text: `「${row.quote}」` });
    if (row.prefix !== '' || row.suffix !== '') {
        node.title = `划选处上下文：…${row.prefix}【${row.quote}】${row.suffix}…`;
    }
    return node;
}

/** 展开了「方案回复」的那几条（`章#id`）：重画不丢（筛一下、改个状态不应把看过的又收回去）。 */
const openedReplies = new Set<string>();

/** 把这一条的方案回复展开（新回的那一条要看得见·`回方案`写完调）。 */
export function expandReplies(row: NoteRowView): void {
    openedReplies.add(`${row.chapter}#${row.id}`);
}

/** 方案与回复（AI 的回复默认折起来·要看的人自己点开）——头一行是折叠钮，下面才是往来。 */
function repliesBlock(row: NoteRowView): HTMLElement {
    const key = `${row.chapter}#${row.id}`;
    const box = el('div', { class: css.fold });
    const on = (): boolean => openedReplies.has(key);
    const head = el('button', { class: css.foldHead });
    head.setAttribute('type', 'button');
    const list = el('div', { class: nr.noteReplies });
    list.hidden = !on();
    const paintHead = (): void => {
        head.textContent = `${on() ? '▾' : '▸'} 方案回复 ${row.replies.length}`;
        head.title = on()
            ? '收起 AI 的方案回复（默认就是收着的）'
            : '展开 AI 的方案回复（默认折叠·要看的时候自己点开）';
        head.setAttribute('aria-expanded', on() ? 'true' : 'false');
        head.classList.toggle('on', on());
    };
    head.addEventListener('click', () => {
        if (on()) {
            openedReplies.delete(key);
        } else {
            openedReplies.add(key);
        }
        list.hidden = !on();
        paintHead();
    });
    paintHead();
    for (const reply of row.replies) {
        const line = el('div', { class: nr.noteReply });
        const verdict = reply.verdict === undefined || reply.verdict === '' ? '' : ` · 裁定 ${reply.verdict}`;
        line.append(
            el('span', { class: nr.noteReplyBy, text: reply.by }),
            el('span', { class: nr.noteReplyText, text: reply.text }),
            el('span', { class: nr.noteReplyAt, text: `${reply.created}${verdict}` })
        );
        list.append(line);
    }
    box.append(head, list);
    return box;
}

export interface NoteRowHandlers {
    /** 翻状态（☐→◐→◇→☑／✗·只负责人翻）。 */
    onFlip(row: NoteRowView, status: NoteStatus): void;
    /** 就地改正文。 */
    onEdit(row: NoteRowView, host: HTMLElement): void;
    /** 删这一条（两下才落盘·由面板管上膁）。 */
    onRemove(row: NoteRowView): void;
    /** 归到绑定会话／解除绑定（写的是批注件里的 `sid/stit/srole`）。 */
    onBind(row: NoteRowView): void;
    /** 追加一条方案往来（署「负责人」默认由页面提·AI 会话可署自己角色名）。 */
    onReply(row: NoteRowView, by: string, text: string): void;
    /** 把这一条的引用递到右栏会话框（旧基线批注行上那枚「添加到会话」·`99b-layer.js:756`）。 */
    onCite(row: NoteRowView): void;
    /** 这一条的引用在不在会话框里（在＝钮显「已加入会话」并置灰）。 */
    cited(row: NoteRowView): boolean;
}

/** 画一行批注（行可聚焦·Space 收口／退回、E 改正文——与面板登记的键位一致）。 */
export function renderNoteRow(
    host: HTMLElement,
    row: NoteRowView,
    handlers: NoteRowHandlers,
    opts: { showChapter?: boolean } = {}
): void {
    const line = el('div', { class: nr.noteRow });
    line.tabIndex = 0;
    line.dataset.nid = String(row.id);
    const head = el('div', { class: nr.noteHead });
    if (opts.showChapter === true) {
        head.append(el('span', { class: 'note-ch', text: row.chapter }));
    }
    head.append(
        el('span', { class: nr.noteId, text: `#${row.id}` }),
        el('span', { class: 'note-target', text: targetLabel(row) }),
        el('span', { class: statusChipClass(row.status), text: row.status }),
        el('span', { class: 'note-sess', text: row.stit === '' ? '未绑定会话' : row.stit }),
        el('span', { class: 'note-time', text: row.updated === '' ? row.created : row.updated })
    );
    line.append(head);
    if (row.quote !== '') {
        line.append(quoteCell(row));
    }
    line.append(el('div', { class: nr.noteComment, text: row.comment }));
    if (row.replies.length > 0) {
        line.append(repliesBlock(row));
    }
    const acts = el('div', { class: nr.noteActs });
    if (!isSettledRow(row)) {
        const pass = el('button', { class: 'act-btn act-pri', text: '通过验收' });
        pass.setAttribute('type', 'button');
        pass.title = '这一条按已处理完收口（段与拍的生效态里「已收口批注」那一级由它派生）';
        pass.addEventListener('click', () => handlers.onFlip(row, '☑ 验收'));
        acts.append(pass);
    }
    if (row.status !== '◇ 已改待复核' && !isSettledRow(row)) {
        const revised = el('button', { class: 'act-btn', text: '已改待复核' });
        revised.setAttribute('type', 'button');
        revised.title = 'AI 已按这条改过、等你复查';
        revised.addEventListener('click', () => handlers.onFlip(row, '◇ 已改待复核'));
        acts.append(revised);
    }
    if (isSettledRow(row)) {
        const back = el('button', { class: 'act-btn act-reject', text: '退回待处理' });
        back.setAttribute('type', 'button');
        back.title = '把已收口的这条打回待处理（旧基线同口径·驳回不是终态）';
        back.addEventListener('click', () => handlers.onFlip(row, '☐ 待处理'));
        acts.append(back);
    }
    const cited = handlers.cited(row);
    const citeBtn = el<HTMLButtonElement>('button', {
        class: 'act-btn',
        text: cited ? '已加入会话' : '添加到会话',
    });
    citeBtn.setAttribute('type', 'button');
    citeBtn.disabled = cited;
    citeBtn.title = cited
        ? '这一条已经在右栏会话框的引用里（发出去时折成 @ 批注件路径带着走）·要去掉就点会话框上那枚 ×'
        : '把这一条的引用加到右栏会话框（发出去时折成 @ 批注件路径带着走）';
    citeBtn.addEventListener('click', () => handlers.onCite(row));
    acts.append(citeBtn);
    const edit = el('button', { class: 'act-btn', text: '改正文' });
    edit.setAttribute('type', 'button');
    edit.title = '就地改这条的正文（正文不得清空·要移除走删除·旧基线只页面同源可改）';
    edit.addEventListener('click', () => handlers.onEdit(row, line));
    acts.append(edit);
    const del = el('button', { class: 'act-btn act-reject', text: '删除' });
    del.setAttribute('type', 'button');
    del.title = '从件里摘掉这一条（写前备份·可从 `tmp/备份` 拿回）·两下才落盘';
    del.addEventListener('click', () => handlers.onRemove(row));
    acts.append(del);
    const bindBtn = el('button', { class: 'act-btn', text: row.sid === '' ? '归到绑定会话' : '解除绑定' });
    bindBtn.setAttribute('type', 'button');
    bindBtn.title =
        row.sid === ''
            ? '把这一条交给平台当前绑定的那个 AI 会话分区（先在「会话」那屏绑一个）'
            : `这一条现在在「${row.stit === '' ? row.sid : row.stit}」的分区里·点一下退回未绑定`;
    bindBtn.addEventListener('click', () => handlers.onBind(row));
    acts.append(bindBtn);
    let replyForm: HTMLElement | null = null;
    const replyBtn = el('button', { class: 'act-btn', text: '回方案' });
    replyBtn.setAttribute('type', 'button');
    replyBtn.title = '在这条下面追加一条往来（只追加·不盖别人的回复·旧基线 `POST /api/notes/reply` 同口径）';
    replyBtn.addEventListener('click', () => {
        if (replyForm !== null) {
            replyForm.remove();
            replyForm = null;
            return;
        }
        const form = el('div', { class: nr.noteRf });
        const by = document.createElement('input');
        by.className = nr.noteRfBy;
        by.placeholder = '署名';
        by.value = '负责人';
        by.title = '署「负责人」只能从本机页面发；AI 会话在这里署自己的角色名（如「作家」「剧情总监」）';
        const text = document.createElement('textarea');
        text.className = nr.noteRfText;
        text.placeholder = '这条怎么处理／你的方案是什么';
        const send = el('button', { class: 'act-btn act-pri', text: '送出去' });
        send.setAttribute('type', 'button');
        send.addEventListener('click', () => {
            const body = text.value.trim();
            if (body === '') {
                text.focus();
                return;
            }
            handlers.onReply(row, by.value.trim() === '' ? '负责人' : by.value.trim(), body);
        });
        form.append(by, text, send);
        line.append(form);
        replyForm = form;
        text.focus();
    });
    acts.append(replyBtn);
    line.append(acts);
    line.addEventListener('keydown', (event) => {
        if (event.key === ' ' || event.key === 'Spacebar') {
            event.preventDefault();
            handlers.onFlip(row, isSettledRow(row) ? '☐ 待处理' : '☑ 验收');
        } else if (event.key === 'e' || event.key === 'E') {
            event.preventDefault();
            handlers.onEdit(row, line);
        } else if (event.key === 'r' || event.key === 'R') {
            event.preventDefault();
            replyBtn.click();
        }
    });
    host.append(line);
}

/** 五态的中文就是枚举值本身（数据件里存的是带符号的中文·界面照呈）。 */
export const statusFilters: readonly (NoteStatus | '')[] = [
    '',
    '☐ 待处理',
    '◐ 处理中',
    '◇ 已改待复核',
    '☑ 验收',
    '✗ 驳回',
];

export const targetFilters: readonly (readonly [string, string])[] = [
    ['', '全部落点'],
    ['beat', '拍'],
    ['scene', '批'],
    ['chapter', '整章'],
    ['skel', '骨架候选'],
    ['para', '段'],
    ['asset', '资产档'],
];
