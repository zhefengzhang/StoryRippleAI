/** 会话引用浮层底下那一行的钮与正文输入框（§4 O2：「修改」「删除」「保存」「取消」）。
 *  使用时机：`shell/quotePop.ts` 管浮层本体（显示什么、摆在哪、什么时候收），这一份只管那一行怎么画、按下去叫谁——
 *        那一行的状态（在不在编辑、删没上膁、详情开没开）都由浮层那份说了算，这里不自己存。
 *  口径：「删除」两下确认——第一下只把钮换成「确认删?」并把提示改口，第二下才发请求（与批注屏／删书那两下同一口径）；
 *        编辑框初值每次从当前正文重取、不复用上一框的残留（§8「状态不泄漏」同一条）；`Ctrl+Enter` 保存、`Esc` 退回。
 *  样式：钮吃现成的 `.act-btn`／`.act-pri`／`.act-reject`（`base.css`＋`review.css`），确认态 `.act-armed`、
 *        输入框 `.aq-e` 与那一行的排布在自家 `quoteChip.css`；逐字节件一个字节不动。 */
import { el } from '@ui/runtime/dom';
import * as qp from '@ui/shell/quotePop.css';
import type { QuoteNoteDetail } from '@ui/shell/quoteNote';

/** 那一行现在该长成什么样（都由浮层那一侧的状态说了算）。 */
export interface QuotePopRowState {
    /** 这一条是查到批注／位置引用／没查到——只有查到批注的给「修改」「删除」。 */
    kind: QuoteNoteDetail['kind'];
    /** 正在改这一条（那一行换成「保存」「取消」）。 */
    editing: boolean;
    /** 「删除」已经按过第一下（钮换成「确认删?」）。 */
    armedDelete: boolean;
}

export interface QuotePopRowDeps {
    /** 点「修改」：进编辑态。 */
    onEdit(): void;
    /** 点「保存」或 `Ctrl+Enter`：写这一笔正文。 */
    onSave(): void;
    /** 点「取消」或 `Esc`：退回只读。 */
    onQuit(): void;
    /** 点「删除」：第一下上膁、第二下才发（上不上膁由浮层记）。 */
    onDelete(): void;
}

export interface QuotePopRow {
    /** 底下那一行：只读态＝「修改」「删除」＋固定提示（或确认那一句）；编辑态＝「保存」「取消」＋键位说法。 */
    row(state: QuotePopRowState): HTMLElement;
    /** 正文输入框（初值＝当前正文·键位在框里挂）。同一个框连着用，重画不丢人已写下的字。 */
    area(initial: string): HTMLTextAreaElement;
    /** 现在屏上那个框（没开着编辑态＝null）。调用侧按它读人写的字。 */
    currentArea(): HTMLTextAreaElement | null;
}

/** 编辑框的行数上下限：浮层不是整屏，太高会把芯片挤出视口。 */
const editRowsMin = 4;
const editRowsMax = 10;

export function createQuotePopRow(deps: QuotePopRowDeps): QuotePopRow {
    let box: HTMLTextAreaElement | null = null;

    function button(label: string, cls: string, title: string, onClick: () => void): HTMLButtonElement {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = cls;
        btn.textContent = label;
        btn.title = title;
        btn.addEventListener('click', onClick);
        return btn;
    }

    function area(initial: string): HTMLTextAreaElement {
        if (box !== null && box.isConnected) return box;
        const fresh = document.createElement('textarea');
        fresh.className = 'inl aq-e';
        fresh.value = initial;
        fresh.rows = Math.max(editRowsMin, Math.min(editRowsMax, initial.split('\n').length + 1));
        fresh.title = '就地改这条批注的正文：Ctrl+Enter 保存、Esc 退回·写回前自动备份（正文不得清空·要移除走删除）';
        fresh.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                deps.onQuit();
                return;
            }
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                deps.onSave();
            }
        });
        box = fresh;
        return fresh;
    }

    function row(state: QuotePopRowState): HTMLElement {
        const acts = el('div', { class: 'aq-acts' });
        if (state.editing) {
            acts.append(
                button('保存', 'act-btn act-pri', '写回这条批注的正文（写前自动备份·正文不得清空）', () =>
                    deps.onSave()
                ),
                button('取消', 'act-btn act-clear', '丢掉框里没保存的字，退回看正文', () => deps.onQuit())
            );
            acts.append(el('span', { class: qp.hint, text: 'Ctrl+Enter 保存 · Esc 退回' }));
            return acts;
        }
        if (state.kind === 'note') {
            acts.append(
                button('修改', 'act-btn', '就地改这条批注的正文（只由负责人改·写回前自动备份）', () => deps.onEdit())
            );
            const cls = state.armedDelete ? 'act-btn act-reject act-armed' : 'act-btn act-reject';
            const tip = state.armedDelete
                ? '再点一次才真的把这条批注从件里摘掉（写前会备份·可从备份拿回）'
                : '把这条批注从件里摘掉（写前会备份·第一下只是提醒·会话框里那条引用也跟着去掉）';
            acts.append(button(state.armedDelete ? '确认删?' : '删除', cls, tip, () => deps.onDelete()));
        }
        // 没有「修改／删除」那两种（位置引用／没查到），原因已经写在正文那一格了，这一行不重复一遍。
        // 详情层只能由点序号开（悬浮不出·负责人 2026-11-29 定），这一行就把出口说清。
        acts.append(
            el('span', {
                class: qp.hint,
                text: state.armedDelete
                    ? '再点一次「确认删?」才真的摘掉（写前会备份）'
                    : '已打开 · 再点序号或点别处收起',
            })
        );
        return acts;
    }

    return {
        row,
        area,
        currentArea(): HTMLTextAreaElement | null {
            return box !== null && box.isConnected ? box : null;
        },
    };
}
