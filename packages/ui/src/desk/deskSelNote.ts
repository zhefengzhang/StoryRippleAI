/** 工作台三面的划词批注＝就地浮框（旧 `tools/web/80-selection-notes.js:3-28` 的 `selTarget()` 认面那一层：
 *  旧版认卡带 `#track .card[data-bid]` 与正文 `.para[data-pi]`·这一版认 `.pv-row[data-pid]`／`.bitem[data-bid]`／
 *  骨架两栅的 `[data-sbbeat]`·`[data-fillid]`）。
 *  骨架面不止认逐拍行：候选级的文字（立论／胜负来源／章末断法／代价与风险／新术语／对比表那一格）也起框·
 *  落点走 `skel` 一类（带候选 id·如 `A1`）——这一笔意见指的就是这一份讲法本身·不是某一拍。
 *  使用时机：台面挂载时由 `desk/deskWrites.ts` 建一份·它的 `dispose()` 顺手注销（框自己的监听挂在 `document` 上）。
 *  口径：落点自动填对＝段类给 `pid`（`p3` 这类稳定身份）、拍类给拍号（`2.1` 这类）·
 *        前后各 30 字按「带引文那一块」的 `textContent` 取（`common/selectionNotePop.ts` 里那一份尺）；
 *        流程面按旧口径不做：流程面的行不在上面那几个落点里·认不出＝不起框；
 *        写成后叫台面重取（与「＋加批注」那条同一收尾·不自己改本地那份行数据·免得屏与件各说一套）；
 *        「＋加批注」那种要手选落点的场景照旧走 `common/noteCreateForm.ts` 那张重型表单·两种形态不混用。 */
import { createSelectionNotePop } from '@ui/common/selectionNotePop';
import * as sk from '@ui/desk/deskSkel.css';
import * as skd from '@ui/desk/deskSkelRows.css';
// 本件局部变量就叫 paraRow·导入用别名。
import { paraNo as paraNoCls, paraRow as paraRowCls, text as paraTextCls } from '@ui/desk/deskProse.css';
import { beatCard as beatCardCls, fillCard as fillCardCls } from '@ui/desk/deskBeats.css';
import type { SelNoteDraft, SelNoteHit, SelectionNotePop } from '@ui/common/selectionNotePop';
import type { NoteTarget } from '@contracts';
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

/** 骨架面候选级那几段文字（字段名＝骨架件里的写法·与契约侧 `skelFields` 同名单）。 */
const skelFieldLabels: readonly { field: string; label: string }[] = [
    { field: 'angle', label: '立论' },
    { field: 'winBy', label: '胜负来源' },
    { field: 'hook', label: '章末断法' },
    { field: 'risk', label: '代价 / 风险' },
];

/** 屏上那个中文标签→字段名（对比表里的行头也是这一串）。 */
function skelFieldOfLabel(label: string): string {
    const want = label.trim();
    for (const row of skelFieldLabels) {
        if (row.label === want) {
            return row.field;
        }
    }
    return '';
}

/** 这一笔落在哪一份候选：对比视图认这一列的表头·单看视图认在看的页签（再兜到详情头）。 */
function skelOptionId(host: HTMLElement): string {
    const cell = host.closest('td');
    if (cell !== null) {
        const row = cell.parentElement;
        const at = row ? Array.from(row.children).indexOf(cell) : -1;
        const th = document.querySelectorAll<HTMLElement>(`.${sk.cmp} thead th[data-sbsel]`)[Math.max(0, at - 1)];
        const fromCol = th?.dataset['sbsel'] ?? '';
        if (fromCol !== '') {
            return fromCol;
        }
    }
    const tab = document.querySelector<HTMLElement>(`.${sk.tab}.on[data-sbsel]`);
    const fromTab = tab?.dataset['sbsel'] ?? '';
    if (fromTab !== '') {
        return fromTab;
    }
    const head = document.querySelector<HTMLElement>(`.${skd.detail} .${skd.detailHead} .${skd.idChip}`);
    return head?.textContent?.trim() ?? '';
}

/** 骨架面里候选级的文字（逐拍行之外那一层）：认不出回 null（`block`＝引文所在那一块·前后 30 字按它取）。 */
function skelFieldHit(host: HTMLElement): { field: string; label: string; block: HTMLElement } | null {
    const term = host.closest<HTMLElement>(`.${sk.terms} span`);
    if (term !== null) {
        return { field: 'newTerms', label: '新术语', block: term.closest<HTMLElement>(`.${sk.terms}`) ?? term };
    }
    const angle = host.closest<HTMLElement>(`.${sk.angle}`);
    if (angle !== null) {
        return { field: 'angle', label: '立论', block: angle };
    }
    const fact = host.closest<HTMLElement>(`.${sk.factRow}`);
    if (fact !== null) {
        const field = skelFieldOfLabel(fact.querySelector('i')?.textContent ?? '');
        if (field === '') {
            return null;
        }
        const named = skelFieldLabels.find((row) => row.field === field);
        // 引文所在那一块＝值那一格（标签「胜负来源」不混进上下文）
        return { field, label: named?.label ?? field, block: fact.querySelector<HTMLElement>('span') ?? fact };
    }
    const cell = host.closest<HTMLElement>(`.${sk.cmp} td`);
    if (cell !== null) {
        const row = cell.parentElement;
        const field = skelFieldOfLabel(row?.querySelector('th')?.textContent ?? '');
        if (field === '') {
            return null;
        }
        const named = skelFieldLabels.find((one) => one.field === field);
        return { field, label: named?.label ?? field, block: cell };
    }
    return null;
}

/** 这一笔落在哪儿的一句说法（浮框悬停与落盘后的提示共用·与批注屏 `targetLabel` 同一口径）。 */
export function describeWhere(target: NoteTarget, where: string): string {
    if (target === 'beat') {
        return `拍 ${where}`;
    }
    if (target === 'scene') {
        return `批 ${where}`;
    }
    if (target === 'skel') {
        return `骨架候选 ${where}`;
    }
    if (target === 'chapter') {
        return '整章';
    }
    return where;
}

/** 认面：选区落在哪一行／哪一张卡（认不出回 null＝不起框）。 */
function selHit(sel: Selection): SelNoteHit | null {
    const host = sel.anchorNode?.parentElement ?? null;
    if (host === null) {
        return null;
    }
    // 正文面：一段一行·`data-pid` 就是这一段的稳定身份·引文取 `.pv-tx` 那一块
    const paraRow = host.closest<HTMLElement>(`.${paraRowCls}[data-pid]`);
    if (paraRow !== null) {
        const where = paraRow.dataset['pid'] ?? '';
        if (where === '') {
            return null;
        }
        const no = paraRow.querySelector<HTMLElement>(`.${paraNoCls}`)?.textContent?.trim() ?? '';
        const block = paraRow.querySelector<HTMLElement>(`.${paraTextCls}`) ?? paraRow;
        return {
            target: 'para',
            where,
            block,
            placeholder: no === '' ? `给 ${where} 写批注…` : `给 ${no} 写批注…`,
        };
    }
    // 剧情面：一拍一张卡（旧 `#track .card[data-bid]`·新侧 `.bitem[data-bid]`·卡上的标题／梗概／台词都算这一拍）
    const beatCardEl = host.closest<HTMLElement>(`.${beatCardCls}[data-bid]`);
    if (beatCardEl !== null) {
        const bid = beatCardEl.dataset['bid'] ?? '';
        if (bid === '') {
            return null;
        }
        return { target: 'beat', where: bid, block: textBlock(host, beatCardEl), placeholder: `给拍 ${bid} 写批注…` };
    }
    // 骨架面：两栅的行按拍号落（还没落成设计件的拍也先记下·这是给骨架提意见的入口）
    const skelRow = host.closest<HTMLElement>(
        `.${skd.beats} > li[data-sbbeat], .${beatCardCls}.${fillCardCls}[data-fillid]`
    );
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
    // 骨架面候选级的文字（立论／胜负来源／章末断法／代价与风险／新术语／对比表那一格）：
    // 这一笔意见不指到某一拍·指的就是这一份讲法本身（落点＝候选 id·带字段名给会话指到要改哪一段）
    const field = skelFieldHit(host);
    if (field !== null) {
        const optionId = skelOptionId(host);
        if (optionId === '') {
            return null;
        }
        return {
            target: 'skel',
            where: optionId,
            field: field.field,
            block: field.block,
            placeholder: `给骨架 ${optionId} 的「${field.label}」写批注…`,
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
                optionId: draft.target === 'skel' ? draft.where : '',
                sceneId: '',
                path: '',
                pid: draft.target === 'para' ? draft.where : '',
                field: draft.target === 'skel' ? (draft.field ?? '') : '',
                rev: slice.rev,
            });
            const where = describeWhere(draft.target, draft.where);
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
