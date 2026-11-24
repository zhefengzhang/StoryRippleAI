/** 工作台三面的划词批注＝就地浮框（旧 `tools/web/80-selection-notes.js:3-28` 的 `selTarget()` 认面那一层：
 *  旧版认卡带 `#track .card[data-bid]` 与正文 `.para[data-pi]`·这一版认 `.pv-row[data-pid]`／`.bitem[data-bid]`／
 *  骨架两栅的 `[data-sbbeat]`·`[data-fillid]`）。
 *  使用时机：台面挂载时由 `desk/deskWrites.ts` 建一份·它的 `dispose()` 顺手注销（框自己的监听挂在 `document` 上）。
 *  口径：落点自动填对＝段类给 `pid`（`p3` 这类稳定身份）、拍类给拍号（`2.1` 这类）·
 *        前后各 30 字按「带引文那一块」的 `textContent` 取（`common/selectionNotePop.ts` 里那一份尺）；
 *        流程面按旧口径不做：流程面的行不在上面那几个落点里·认不出＝不起框；
 *        写成后叫台面重取（与「＋加批注」那条同一收尾·不自己改本地那份行数据·免得屏与件各说一套）；
 *        「＋加批注」那种要手选落点的场景照旧走 `common/noteCreateForm.ts` 那张重型表单·两种形态不混用。 */
import { createSelectionNotePop } from '@ui/common/selectionNotePop';
import type { SelNoteDraft, SelNoteHit, SelectionNotePop } from '@ui/common/selectionNotePop';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

export interface DeskSelNoteDeps {
    ctx(): UiContext | null;
    chapter(): string;
    /** 写成之后台面重取（批注计数与生效态都跟着回屏）。 */
    reload(): void;
}

export interface DeskSelNote {
    /** 收框并注销挂在 `document`／`window` 上的监听（台面 `unmount` 经 `deskWrites.dispose()` 调）。 */
    destroy(): void;
}

/** 引文所在那一块（前后 30 字只按它取·卡上的按钮文字与标签不该混进上下文）。
 *  对不上这一块（选区跳了两行／两卡）＝回整行·旧口径同样只给能对上的上下文。 */
function textBlock(host: HTMLElement, row: HTMLElement): HTMLElement {
    return host.closest<HTMLElement>('.synv, .bi-ti, .dv, .bt, .bs') ?? row;
}

/** 认面：选区落在哪一行／哪一张卡（认不出回 null＝不起框）。 */
function selHit(sel: Selection): SelNoteHit | null {
    const host = sel.anchorNode?.parentElement ?? null;
    if (host === null) {
        return null;
    }
    // 正文面：一段一行·`data-pid` 就是这一段的稳定身份·引文取 `.pv-tx` 那一块
    const paraRow = host.closest<HTMLElement>('.pv-row[data-pid]');
    if (paraRow !== null) {
        const where = paraRow.dataset['pid'] ?? '';
        if (where === '') {
            return null;
        }
        const no = paraRow.querySelector<HTMLElement>('.pv-no')?.textContent?.trim() ?? '';
        const block = paraRow.querySelector<HTMLElement>('.pv-tx') ?? paraRow;
        return {
            target: 'para',
            where,
            block,
            placeholder: no === '' ? `给 ${where} 写批注…` : `给 ${no} 写批注…`,
        };
    }
    // 剧情面：一拍一张卡（旧 `#track .card[data-bid]`·新侧 `.bitem[data-bid]`·卡上的标题／梗概／台词都算这一拍）
    const beatCard = host.closest<HTMLElement>('.bitem[data-bid]');
    if (beatCard !== null) {
        const bid = beatCard.dataset['bid'] ?? '';
        if (bid === '') {
            return null;
        }
        return { target: 'beat', where: bid, block: textBlock(host, beatCard), placeholder: `给拍 ${bid} 写批注…` };
    }
    // 骨架面：两栅的行按拍号落（还没落成设计件的拍也先记下·这是给骨架提意见的入口）
    const skelRow = host.closest<HTMLElement>('.sbk2-beats > li[data-sbbeat], .bitem.fill[data-fillid]');
    if (skelRow !== null) {
        const bid = skelRow.dataset['sbbeat'] ?? skelRow.dataset['fillid'] ?? '';
        if (bid === '') {
            return null;
        }
        return {
            target: 'beat',
            where: bid,
            block: textBlock(host, skelRow),
            placeholder: `给骨架里的 ${bid} 写批注…`,
        };
    }
    return null;
}

export function createDeskSelNote(deps: DeskSelNoteDeps): DeskSelNote {
    /** 提交这一笔（落点已由划词填好·锁＝本章批注件的现值指纹）。 */
    async function submit(draft: SelNoteDraft): Promise<boolean> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return false;
        }
        if (draft.where === '') {
            ctx.notify('认不出这一笔要落在哪一拍／那一段——选区可能跨了两行·只划一行里的字', 'warn');
            return false;
        }
        const chapter = deps.chapter();
        try {
            const slice = await ctx.store.loadAs('notes', { chapter, force: true });
            const result = await requestApi('POST /api/note', {
                chapter,
                target: draft.target,
                quote: draft.quote,
                comment: draft.comment,
                prefix: draft.prefix,
                suffix: draft.suffix,
                beatId: draft.target === 'beat' ? draft.where : '',
                sceneId: '',
                path: '',
                pid: draft.target === 'para' ? draft.where : '',
                rev: slice.rev,
            });
            const where = draft.target === 'beat' ? `拍 ${draft.where}` : draft.where;
            // 写完就把这条批注的引用递进右栏会话框（旧 `99b-layer.js:163 addQuote()` 是批注行上那枚手动钮·
            // 划词这一条路自动做：发出去时由 `shell/aiRailAsk` 折成 @ 批注件路径带着走）。
            ctx.cite(`${chapter}#${result.note.id}`);
            ctx.notify(
                `批注 #${result.note.id} 已落盘（${where}）·引用已加到会话框（发出去时折成 @ 批注件路径带着走）`
            );
            deps.reload();
            return true;
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            return false;
        }
    }

    const pop: SelectionNotePop = createSelectionNotePop({ resolve: selHit, submit });

    return {
        destroy(): void {
            pop.destroy();
        },
    };
}
