/** 台面列表（`#d-list`）的点击路由＝把一次点击翻成「哪一面的哪个动作」。
 *  使用时机：`deskPanel` 挂载时调一次（`wireDeskList`）·四面共用这一条监听，换面不改监听。
 *  口径：顺序＝从最具体的控件到最泛的落点——控件先拿走点击，最后才是「点到卡／点到行＝选中这一条」；
 *        选中就地贴 class（`desk/deskSelect.ts`）·不整块重画：重画会丢滚动位置、还会把正在划的字清掉；
 *        正在划字与表单里不抢选中；没接的动作摆 disabled 并写明原因，不留假完成（台账 §4 口径）。 */
import type { BeatRowView, ProseRowView } from '@contracts';
import { mkDialog } from '@ui/common/mkDialog';
import type { UiContext } from '@ui/common/panelSlot';
import { queueSessionRequest } from '@ui/common/sessReqQueue';
import type { DeskFace, FaceSel } from '@ui/desk/deskSelect';
import { selectingText } from '@ui/desk/deskSelect';
import type { DeskWrites } from '@ui/desk/deskWrites';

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
    toggleFold(beatId: string, key: 'dlg' | 'prose'): void;
    setMode(mode: DeskFace): void;
    jumpToProseOf(beatId: string): void;
    /** 正文面段上的 ✎＝开旧那张 `#pedit` 改稿抽屉（`desk/deskEditSheet.ts`）。 */
    openEdit(index: number): void;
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
            const card = fold.closest<HTMLElement>('.bitem');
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
        const ai = target.closest<HTMLElement>('[data-ai]');
        if (ai !== null) {
            ctx.cite(`${ctx.chapter.current()}·拍${ai.dataset['ai'] ?? ''}`);
            return;
        }
        const newBeat = target.closest('[data-newbeat]');
        if (newBeat !== null) {
            // 旧 `newBeatDialog()`（`99b-layer.js:3567`）：先给一句话标题·再把请求送进会话
            mkDialog({
                title: '新建一张拍',
                sub: '拍骨架交剧情总监会话按工序建：这里只把标题带给它。',
                placeholder: '这张拍要发生什么（一句话当标题）',
                ok: '交给会话',
                emptyTip: '给这张拍一句话标题',
                notify: (message, level) => ctx.notify(message, level),
                onOk: (text) =>
                    queueSessionRequest(ctx, {
                        kind: 'beat',
                        name: ctx.chapter.current(),
                        title: text,
                        ask: `请在「${ctx.chapter.current()}」按现有的批与场景接着排下一张拍「${text}」（先给梗概与台本）`,
                        expect: '本章多出一拍',
                    }),
            });
            return;
        }
        const newPara = target.closest('[data-newpara]');
        if (newPara !== null) {
            // 旧 `newParaDialog()`（`99b-layer.js:3581`）：先给一句开头·落笔归作家会话
            mkDialog({
                title: '新建一段正文',
                sub: '落笔归作家会话：这里只把开头带给它。',
                placeholder: '（可选）先写一句开头',
                ok: '交给会话',
                emptyTip: '先给这一段一句话开头',
                notify: (message, level) => ctx.notify(message, level),
                onOk: (text) =>
                    queueSessionRequest(ctx, {
                        kind: 'para',
                        name: ctx.chapter.current(),
                        title: text.slice(0, 30),
                        ask: `请在「${ctx.chapter.current()}」正文新增一段，开头：「${text}」（按已落成的拍接着写）`,
                        expect: '本章正文多出一段',
                    }),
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
        const bed = attrIndex(target, '[data-bed]', 'bed');
        if (bed >= 0 && beats[bed] !== undefined) {
            ctx.notify('改梗概要接旧平台的就地编辑（S7 的四张抽屉同批接）·这一版先用剧情面的详情钮（E 键）', 'info');
            return;
        }
        const pedit = attrIndex(target, '[data-pedit]', 'pedit');
        if (pedit >= 0 && paras[pedit] !== undefined) {
            deps.openEdit(pedit);
            return;
        }
        // 点到卡／行本身＝选中这一条（三面都有落点）：表单里与正在划字时不抢
        if (target.closest('.note-form, textarea, input, select, [contenteditable="true"]') !== null) {
            return;
        }
        if (selectingText()) {
            return;
        }
        const card = target.closest<HTMLElement>('.bitem[data-i]');
        if (card !== null) {
            const at = Number(card.dataset['i']);
            if (!Number.isNaN(at)) {
                deps.sel.selectBeat(at, 'none');
            }
            return;
        }
        const paraRow = target.closest<HTMLElement>('.pv-row[data-pi]');
        if (paraRow !== null) {
            const at = Number(paraRow.dataset['pi']);
            if (!Number.isNaN(at)) {
                deps.sel.selectPara(at, 'none');
            }
        }
    });
}
