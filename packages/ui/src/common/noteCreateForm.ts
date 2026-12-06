/** 批注录入表单＝页面上写一条批注的共用控件（落点＋引文＋正文·批注面与正文面的划选共用一份）。
 *  使用时机：批注面点「加批注」时挂在列表上方；正文面划选一段文字时由划选填好引文与落点再打开。
 *  限制：落点按旧基线那几类（段／拍／批／整章／资产档）·段类可给 `pid`（如 `p3`）或段序数；
 *        骨架候选级（`skel`）给候选 id（如 `A1`）；
 *        这里只组请求不校跨字段——跨字段条件在服务端用例里校（一处实现·§十七 3）；
 *        引文必填（旧基线同口径：批注要指到原文里的一句话）。 */
import type { NoteTarget } from '@contracts';
import { el } from '@ui/runtime/dom';
import * as nr from '@ui/common/noteRows.css';

export interface NoteDraft {
    target: NoteTarget;
    beatId: string;
    /** 骨架候选 id（`target: 'skel'` 时给）。 */
    optionId: string;
    sceneId: string;
    path: string;
    pid: string;
    paraId?: number | undefined;
    quote: string;
    comment: string;
    prefix: string;
    suffix: string;
}

export interface NoteFormHandle {
    readonly node: HTMLElement;
    /** 划选带进来的引文与上下文。 */
    setQuote(quote: string, prefix: string, suffix: string): void;
    /** 预置落点（正文面划选＝指到那一段的 `pid`）。 */
    setTarget(target: NoteTarget, where: string): void;
    focus(): void;
    clear(): void;
}

const targetRows: readonly { value: NoteTarget; label: string; hint: string }[] = [
    { value: 'para', label: '段', hint: '给段的稳定身份（如 `p3`）或段序数（如 3）' },
    { value: 'beat', label: '拍', hint: '给拍号（如 `2.1`）·可再指到梗概或某句台词' },
    { value: 'skel', label: '骨架候选', hint: '给候选 id（如 `A1`）·这一笔意见指的是这一份讲法本身' },
    { value: 'scene', label: '批', hint: '给场景号（剧情件里的 `id`）' },
    { value: 'chapter', label: '整章', hint: '不指到具体位置·这一章通用的意见' },
    { value: 'asset', label: '资产档', hint: '给档的相对路径（如 `资产库/角色库/已入文/张铁素弦.md`）' },
];

/** 建一个录入表单（`onSubmit` 回是否写成·写成才清空表单）。 */
export function createNoteForm(onSubmit: (draft: NoteDraft) => Promise<boolean>): NoteFormHandle {
    const box = el('div', { class: nr.noteForm });
    const targetSelect = document.createElement('select');
    targetSelect.className = nr.noteFormTarget;
    for (const row of targetRows) {
        const option = document.createElement('option');
        option.value = row.value;
        option.textContent = row.label;
        targetSelect.append(option);
    }
    const where = document.createElement('input');
    where.className = nr.noteFormWhere;
    where.type = 'text';
    const hint = el('span', { class: nr.noteFormHint, text: targetRows[0]?.hint ?? '' });
    const quoteArea = document.createElement('textarea');
    quoteArea.className = nr.noteFormQuote;
    quoteArea.rows = 2;
    quoteArea.placeholder = '引文（必填·划选带进来或手写一句原话）';
    const commentArea = document.createElement('textarea');
    commentArea.className = nr.noteFormComment;
    commentArea.rows = 3;
    commentArea.placeholder = '写批注…（这一处要改什么·交给哪个会话处理由分区那一屏管）';

    let prefix: string = '';
    let suffix: string = '';

    function syncHint(): void {
        const row = targetRows.find((candidate) => candidate.value === targetSelect.value);
        hint.textContent = row?.hint ?? '';
        where.placeholder = row?.hint ?? '';
    }

    const row1 = el('div', { class: nr.noteFormRow });
    row1.append(el('span', { class: 'panel-label', text: '落在' }), targetSelect, where, hint);
    const submit = el('button', { class: 'act-btn act-pri', text: '提交批注' });
    submit.setAttribute('type', 'button');
    const cancel = el('button', { class: 'act-btn act-clear', text: '取消' });
    cancel.setAttribute('type', 'button');
    cancel.addEventListener('click', () => {
        box.remove();
    });
    const row2 = el('div', { class: nr.noteFormRow });
    row2.append(submit, cancel, el('span', { class: nr.noteFormKeys, text: 'Ctrl+Enter 提交 · Esc 取消' }));
    box.append(row1, quoteArea, commentArea, row2);

    targetSelect.addEventListener('change', syncHint);
    syncHint();

    async function commit(): Promise<void> {
        const target = (targetSelect.value as NoteTarget) ?? 'para';
        const whereValue = where.value.trim();
        const asNumber = Number(whereValue);
        const isOrdinal = whereValue !== '' && Number.isInteger(asNumber) && asNumber >= 1;
        const draft: NoteDraft = {
            target,
            beatId: target === 'beat' ? whereValue : '',
            optionId: target === 'skel' ? whereValue : '',
            sceneId: target === 'scene' ? whereValue : '',
            path: target === 'asset' ? whereValue : '',
            pid: target === 'para' && !isOrdinal ? whereValue : '',
            ...(target === 'para' && isOrdinal ? { paraId: asNumber } : {}),
            quote: quoteArea.value.trim(),
            comment: commentArea.value.trim(),
            prefix,
            suffix,
        };
        if (await onSubmit(draft)) {
            quoteArea.value = '';
            commentArea.value = '';
            where.value = '';
            prefix = '';
            suffix = '';
        }
    }

    submit.addEventListener('click', () => {
        void commit();
    });
    commentArea.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            void commit();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            box.remove();
        }
    });

    return {
        node: box,
        setQuote(quote: string, before: string, after: string): void {
            quoteArea.value = quote;
            prefix = before;
            suffix = after;
        },
        setTarget(target: NoteTarget, whereValue: string): void {
            targetSelect.value = target;
            where.value = whereValue;
            syncHint();
        },
        focus(): void {
            commentArea.focus();
        },
        clear(): void {
            quoteArea.value = '';
            commentArea.value = '';
            where.value = '';
            prefix = '';
            suffix = '';
        },
    };
}
