/** 台面列表（`#d-list`）的点击路由＝把一次点击翻成「哪一面的哪个动作」。
 *  使用时机：`deskPanel` 挂载时调一次（`wireDeskList`）·四面共用这一条监听，换面不改监听。
 *  口径：顺序＝从最具体的控件到最泛的落点——控件先拿走点击，最后才是「点到卡／点到行＝选中这一条」；
 *        选中就地贴 class（`desk/deskSelect.ts`）·不整块重画：重画会丢滚动位置、还会把正在划的字清掉；
 *        正在划字与表单里不抢选中；没接的动作摆 disabled 并写明原因，不留假完成（台账 §4 口径）。 */
import type { BeatRowView, ProseRowView } from '@contracts';
import { askNewBeat, askNewPara } from '@ui/common/askEntries';
import { mkDialog } from '@ui/common/mkDialog';
import * as nr from '@ui/common/noteRows.css';
import type { UiContext } from '@ui/common/panelSlot';
import type { DeskFace, FaceSel } from '@ui/desk/deskSelect';
import { selectingText } from '@ui/desk/deskSelect';
import { noteBtn, paraRow } from '@ui/desk/deskProse.css';
import { beatCard, cardDialogue } from '@ui/desk/deskBeats.css';
import { penBtn } from '@ui/desk/deskPanel.css';
import type { NoteScope } from '@ui/desk/deskNoteSheet';
import type { DeskWrites, DialogueField } from '@ui/desk/deskWrites';

/** 骨架面那一侧的点击接口（`createSkelFace` 回的 `click`／`showPick`）。 */
export interface SkelClick {
    click(target: Element): boolean;
    showPick(): void;
}

export interface DeskClickDeps {
    ctx(): UiContext | null;
    mode(): DeskFace;
    beats(): readonly BeatRowView[];
    paras(): readonly ProseRowView[];
    skel(): SkelClick | null;
    sel: FaceSel;
    writes: DeskWrites;
    /** 正文条上那枚「命名」＝就地改这一章的章节名（作者 2026-12-03 提）。 */
    editTitle(btn: HTMLElement | null): void;
    toggleFold(beatId: string, key: 'dlg' | 'prose'): void;
    setMode(mode: DeskFace): void;
    jumpToProseOf(beatId: string): void;
    /** 正文面段上的 ✎＝开旧那张 `#pedit` 改稿抽屉（`desk/deskEditSheet.ts`）。 */
    openEdit(index: number): void;
    /** 正文面段行上那枚「看批注」＝开这一段的正文批注窗（`desk/deskNoteSheet.ts`·`resolve`＝重画后重新找这一枚）。 */
    openNoteSheet(btn: HTMLElement, scope: NoteScope, resolve: () => HTMLElement | null): void;
    repaint(): void;
}

/** 行上的序号（`data-*` 去掉前缀那一段）·拿不到或不是数＝回 -1。 */
function attrIndex(target: HTMLElement, selector: string, dataKey: string): number {
    const hit = target.closest<HTMLElement>(selector);
    if (hit === null) {
        return -1;
    }
    const raw = Number(hit.dataset[dataKey]);
    return Number.isNaN(raw) ? -1 : raw;
}

/** 台词行上那四枚 `.dpen` 的字段名（与契约白名单同名单·认不出的不开框）。 */
const dialogueFieldRe = /^(speaker|to|manner|line)$/;

export function wireDeskList(list: HTMLElement, deps: DeskClickDeps): void {
    list.addEventListener('click', (event) => {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const target = event.target as HTMLElement;
        const beats = deps.beats();
        const paras = deps.paras();
        const beatIndex = attrIndex(target, '[data-bacc]', 'bacc');
        if (beatIndex >= 0 && beats[beatIndex] !== undefined) {
            deps.sel.selectBeat(beatIndex, 'none');
            deps.writes.flipBeat(beats[beatIndex]);
            return;
        }
        const paraIndex = attrIndex(target, '[data-pacc]', 'pacc');
        if (paraIndex >= 0 && paras[paraIndex] !== undefined) {
            deps.sel.selectPara(paraIndex, 'none');
            deps.writes.flipPara(paras[paraIndex]);
            return;
        }
        const fold = target.closest<HTMLElement>('[data-fold]');
        if (fold !== null) {
            const card = fold.closest<HTMLElement>(`.${beatCard}`);
            if (card !== null) {
                const key = fold.dataset.fold === 'dlg' ? 'dlg' : 'prose';
                deps.toggleFold(card.dataset.bid ?? '', key);
            }
            return;
        }
        const jump = target.closest<HTMLElement>('[data-jb]');
        if (jump !== null) {
            const bid = jump.dataset.jb ?? '';
            const at = beats.findIndex((row) => row.beatId === bid);
            if (at >= 0) {
                deps.setMode('beat');
                deps.sel.selectBeat(at, 'top', true);
            }
            return;
        }
        const titleBtn = target.closest<HTMLElement>('[data-pv-title]');
        if (titleBtn !== null) {
            deps.editTitle(titleBtn);
            return;
        }
        const exportBook = target.closest('[data-pexport-book]');
        if (exportBook !== null) {
            void deps.writes.exportBookProse();
            return;
        }
        const exportBtn = target.closest('[data-pexport]');
        if (exportBtn !== null) {
            void deps.writes.exportProse();
            return;
        }
        const pview = attrIndex(target, '[data-pview]', 'pview');
        if (pview >= 0 && paras[pview] !== undefined) {
            const btn = target.closest<HTMLElement>('[data-pview]');
            const pid = paras[pview].paraId;
            if (btn !== null) {
                deps.openNoteSheet(btn, { kind: 'para', pid, paraIndex: paras[pview].paraIndex }, () =>
                    document.querySelector<HTMLElement>(`.${paraRow}[data-pid="${pid}"] .${noteBtn}`)
                );
            }
            return;
        }
        const ai = target.closest<HTMLElement>('[data-ai]');
        if (ai !== null) {
            ctx.cite(`${ctx.chapter.current()}·拍${ai.dataset['ai'] ?? ''}`);
            return;
        }
        const newBeat = target.closest('[data-newbeat]');
        if (newBeat !== null) {
            // 旧 `newBeatDialog()`（`99b-layer.js:3567`）：标题必填（旧 `:3570` 同一句）·确认后落台账＋真投递
            mkDialog({
                title: '新建一张拍',
                sub: '拍骨架交剧情总监会话按工序建：这里只把标题带给它。',
                placeholder: '这张拍要发生什么（一句话当标题）',
                ok: '交给会话',
                emptyTip: '给这张拍一句话标题',
                notify: (message, level) => ctx.notify(message, level),
                onOk: (text) => askNewBeat(ctx, text),
            });
            return;
        }
        const newPara = target.closest('[data-newpara]');
        if (newPara !== null) {
            // 旧 `newParaDialog()`（`99b-layer.js:3581`）：开头**可选**（`allowEmpty`·这一格不带必填的 `emptyTip`）
            mkDialog({
                title: '新建一段正文',
                sub: '落笔归作家会话：这里只把开头带给它。',
                placeholder: '（可选）先写一句开头',
                ok: '交给会话',
                allowEmpty: true,
                notify: (message, level) => ctx.notify(message, level),
                onOk: (opening) => askNewPara(ctx, opening),
            });
            return;
        }
        if (target.closest('[data-goto-skel]') !== null) {
            deps.skel()?.showPick();
            deps.setMode('skel');
            return;
        }
        if (deps.mode() === 'skel' && deps.skel()?.click(target) === true) {
            deps.repaint();
            return;
        }
        const bnote = attrIndex(target, '[data-bnote]', 'bnote');
        if (bnote >= 0 && beats[bnote] !== undefined) {
            deps.sel.selectBeat(bnote, 'none');
            deps.writes.noteOnBeat(beats[bnote]);
            return;
        }
        const jp = target.closest<HTMLElement>('[data-jp]');
        if (jp !== null) {
            deps.jumpToProseOf(String(jp.dataset['jp'] ?? ''));
            return;
        }
        const pnote = attrIndex(target, '[data-pnote]', 'pnote');
        if (pnote >= 0 && paras[pnote] !== undefined) {
            deps.writes.noteOnPara(paras[pnote]);
            return;
        }
        if (target.closest('[data-goto-mode]') !== null) {
            deps.setMode('beat');
            return;
        }
        const bed = target.closest<HTMLElement>('[data-bed]');
        if (bed !== null) {
            // 卡头那一枚 ✎＝就地改梗概（旧 `editSyn()`）。框已开着时这一点就是「保存」：
            // 提交由钮自己的 onclick 做（`common/inlineEdit.ts`），这里不能再开一个框。
            if (bed.dataset.edkeep === '1') {
                return;
            }
            const at = Number(bed.dataset['bed']);
            const row = Number.isNaN(at) ? undefined : beats[at];
            const synv = bed.closest<HTMLElement>(`.${beatCard}`)?.querySelector<HTMLElement>('.synv') ?? null;
            if (row !== undefined && synv !== null) {
                deps.writes.editBeatSyn(row, synv, bed);
            }
            return;
        }
        // 这里必须用符号——`deskBeats` 挂上去的是 `penBtn` 的哈希类名，不再是旧字面量 `.dpen`。
        // （M6-2 换符号时漏了这处查询点：挂的改了、查的还是旧字面·点上去 closest() 永远回 null·
        //   于是「台本改不了」——这正是 AGENTS.md 「换一族必搜旧字面量的查询与监听」那条纪律。）
        const pen = target.closest<HTMLElement>(`.${penBtn}[data-dv]`);
        if (pen !== null) {
            if (pen.dataset.edkeep === '1') {
                return;
            }
            const card = pen.closest<HTMLElement>(`.${beatCard}[data-i]`);
            const lineEl = pen.closest<HTMLElement>(`.${cardDialogue}`);
            const at = card === null ? Number.NaN : Number(card.dataset['i']);
            const row = Number.isNaN(at) ? undefined : beats[at];
            const rawField = pen.dataset.dv ?? '';
            const did = lineEl?.dataset.did ?? '';
            if (row === undefined || !dialogueFieldRe.test(rawField)) {
                return;
            }
            if (did === '') {
                ctx.notify('这一句没有 did·改不动（老数据）', 'warn');
                return;
            }
            const field = rawField as DialogueField;
            const shown = lineEl?.querySelector<HTMLElement>(`.dv[data-dv="${field}"]`) ?? null;
            if (shown === null) {
                return; // 这一字段已在改（框开着）
            }
            deps.writes.editBeatDialogue(row, did, field, shown, pen);
            return;
        }
        const pedit = attrIndex(target, '[data-pedit]', 'pedit');
        if (pedit >= 0 && paras[pedit] !== undefined) {
            deps.openEdit(pedit);
            return;
        }
        // 点到卡／行本身＝选中这一条（三面都有落点）：表单里与正在划字时不抢
        if (target.closest(`.${nr.noteForm}, textarea, input, select, [contenteditable="true"]`) !== null) {
            return;
        }
        if (selectingText()) {
            return;
        }
        const card = target.closest<HTMLElement>(`.${beatCard}[data-i]`);
        if (card !== null) {
            const at = Number(card.dataset['i']);
            if (!Number.isNaN(at)) {
                deps.sel.selectBeat(at, 'none');
            }
            return;
        }
        const paraRowEl = target.closest<HTMLElement>(`.${paraRow}[data-pi]`);
        if (paraRowEl !== null) {
            const at = Number(paraRowEl.dataset['pi']);
            if (!Number.isNaN(at)) {
                deps.sel.selectPara(at, 'none');
            }
        }
    });
}
