/** 台面的跳转落点＝「待处理批注」胶囊与 J 键找下一处落点，＋剧情面卡上「正文 N 段 ›」那一条。
 *  使用时机：`desk/deskPanel.ts` 建一份（`createNoteJump`），胶囊点击／J 键都交回 `next()`，卡上那枚交回 `toProseOf()`。
 *  口径：`next()` 按当前在哪一面找对应的 item（正文面＝有待批注的段行·骨架面＝有待批注的骨架拍行·剧情面＝有待批注的拍卡·
 *        旧台面 `:4866` 的拍链），都从选中那一条起往后循环；批注可以划在正文段／骨架候选／拍上——只按拍找，
 *        划在段上、章又没排拍的批注就永远跳不到（负责人报的那条）。
 *  限制：这一件不取数也不重画屏——三面数据、选中态与换面都由台面喂进来（`NoteJumpDeps`）；
 *        骨架面要的那一片（骨架件与本章批注）走切片缓存，不 `force`；
 *        骨架栅里还没这一行（件刚取回没画）只把选中记下·不硬刷整屏，重画归台面。 */
import type { BeatRowView, ProseRowView } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { proseIndexOfBeat } from '@ui/desk/deskBeats';
import { beatKey } from '@ui/desk/deskSkelView';
import * as skd from '@ui/desk/deskSkelRows.css';
import * as sk from '@ui/desk/deskSkel.css';
import { beatCard as beatCardCls, fillCard as fillCardCls } from '@ui/desk/deskBeats.css';
import type { DeskFace, FaceSel, SkelSel } from '@ui/desk/deskSelect';
import { flashRow, markRow, skelBeatRowSel, skelFillRowSel } from '@ui/desk/deskSelect';

/** 骨架面那一侧要的接口：`SkelSel`（行与选中）再加一件「取骨架件」（`createSkelFace` 回的就是这几个）。
 *  不写 `load` 这一条，ESLint 认不出它的返回类型·`await` 就成了未解析调用。 */
export interface SkelJump extends SkelSel {
    load(force: boolean): Promise<void>;
}

export interface NoteJumpDeps {
    ctx(): UiContext | null;
    /** 当前在哪一面（跳转按它选落点类型）。 */
    mode(): DeskFace;
    chapter(): string;
    /** 章级未收口批注读数（只用来把「没处可跳」说准）。 */
    openNotes(): number;
    beats(): readonly BeatRowView[];
    paras(): readonly ProseRowView[];
    /** 段稳定身份 → 它锚的拍号（正文切片现算的·段批注对骨架行靠它）。 */
    beatIdByPid(): ReadonlyMap<string, string>;
    sel: FaceSel;
    /** 骨架面实例（懒建归台面·这里只问它要行与贴选中）。 */
    skel(): SkelJump | null;
    setMode(next: DeskFace): void;
    /** 跳转落点所在的那块列表（`#d-list`）。 */
    list(): HTMLElement | null;
}

export interface NoteJump {
    /** 胶囊／J 键：跳到下一处待处理批注（按当前面落对应的 item）。 */
    next(): Promise<void>;
    /** 剧情面卡上「正文 N 段 ›」：换到正文面、选中这一拍的第一段。 */
    toProseOf(beatId: string): void;
}

export function createNoteJump(deps: NoteJumpDeps): NoteJump {
    /** 跳到正文面里下一处有待批注的段（从选中那段起·循环）。回 true＝落了点。 */
    function jumpNextOpenPara(): boolean {
        const rows = deps.paras();
        const sel = deps.sel;
        const mode = deps.mode();
        const start = mode === 'prose' ? sel.para() : -1;
        for (let step = 1; step <= rows.length; step += 1) {
            const at = (start + step + rows.length) % rows.length;
            const row = rows[at];
            if (row !== undefined && row.openNoteCount > 0) {
                if (mode !== 'prose') {
                    deps.setMode('prose');
                }
                sel.selectPara(at, 'top', true);
                deps.ctx()?.notify(`下一处待处理批注：第 ${row.paraIndex} 段（${row.openNoteCount} 条）`, 'info');
                return true;
            }
        }
        return false;
    }

    /** 骨架面：从选中那一行起找下一处挂着待批注的骨架拍行（段批注按它锚的拍对上行）；
     *  对不上行时：划在段上的→换正文面落那段·候选级的意见（立论／对比表那一格）只说清在哪一份候选上。 */
    async function jumpNextOpenSkelBeat(): Promise<void> {
        const ctx = deps.ctx();
        const f = deps.skel();
        if (ctx === null || f === null) {
            return;
        }
        await f.load(false);
        const keys = f.rowKeys();
        const notes = await ctx.store.loadAs('notes', { chapter: deps.chapter() }).catch(() => null);
        if (notes === null) {
            ctx.notify('取不到本章批注·没法定位落点', 'warn');
            return;
        }
        const open = notes.rows.filter((row) => row.open);
        const beats = deps.beats();
        /** 设计件里的拍对上骨架行没（旧 `matchRows` 那套：整号·尾号·标题）。 */
        const hitsSkelKey = (beatId: string, key: string): boolean => {
            if (beatId === key || (beatId.split('.').pop() ?? beatId) === key) {
                return true;
            }
            const row = beats.find((item) => item.beatId === beatId);
            return row !== undefined && beatKey(row.title) !== '' && beatKey(row.title) === beatKey(key);
        };
        // 这一行（骨架拍号）挂没挂批注：拍类批注直接对拍号·段类批注按它所在段的锚拍对上。
        const beatHasNote = (key: string): boolean =>
            open.some((note) => {
                if (note.target === 'beat') {
                    return note.beatId !== undefined && hitsSkelKey(String(note.beatId), key);
                }
                if (note.target === undefined || note.target === 'para') {
                    const pid = note.pid ?? '';
                    if (pid !== '' && deps.beatIdByPid().get(pid) === key) {
                        return true;
                    }
                    return deps
                        .paras()
                        .some(
                            (item, index) =>
                                item.beatId !== null &&
                                hitsSkelKey(String(item.beatId), key) &&
                                (note.pid !== undefined
                                    ? item.paraId === String(note.pid)
                                    : note.paraId !== undefined && note.paraId === index + 1)
                        );
                }
                return false;
            });
        const start = keys.indexOf(f.selKey());
        for (let step = 1; step <= keys.length; step += 1) {
            const key = keys[(start + step + keys.length) % keys.length];
            if (key === undefined || !beatHasNote(key)) {
                continue;
            }
            f.setSel(key);
            const box = deps.list();
            let hit: HTMLElement | null =
                box === null ? null : (markRow(box, skelBeatRowSel, key) ?? markRow(box, skelFillRowSel, key));
            if (hit === null && box !== null) {
                // 重画归台面（这一件不刷整屏）：行到下一轮重画才贴得上，这里先把落点记下。
                hit =
                    box.querySelector<HTMLElement>(
                        `.${skd.beats} > li[data-sbbeat="${key}"], .${sk.fillWrap} .${beatCardCls}.${fillCardCls}[data-fillid="${key}"]`
                    ) ?? null;
            }
            if (hit !== null) {
                hit.scrollIntoView({ block: 'center' });
                flashRow(hit);
            }
            ctx.notify(`下一处待处理批注：骨架里的 ${key} 这一拍`, 'info');
            return;
        }
        // 骨架行都对不上：未收口的批注可能划在正文段上（本章还没落拍·段没锚到拍）·换到正文面落那一行（与剧情面同一兜底）。
        if (open.some((note) => note.target === undefined || note.target === 'para')) {
            if (jumpNextOpenPara()) {
                ctx.notify('这一处待处理批注划在正文段上（骨架里没有对应的行）·已换到正文面', 'info');
                return;
            }
        }
        // 没对上行的未收口批注＝候选级的意见（立论／对比表那一格）：骨架面里没有可选中的行可落，说清楚它在哪一份候选上。
        const skelNote = open.find((note) => note.target === 'skel');
        if (skelNote !== undefined) {
            ctx.notify(
                `还有一条待处理批注落在骨架候选 ${skelNote.optionId ?? '?'} 上（候选级的意见·逐拍行里没有这一条·去批注屏看）`,
                'info'
            );
            return;
        }
        ctx.notify('骨架面没有待处理批注的行', 'info');
    }

    async function next(): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null || deps.chapter() === '') {
            ctx?.notify('这一本还没有章·先去章轨「＋ 新章」', 'info');
            return;
        }
        const mode = deps.mode();
        if (mode === 'prose') {
            if (!jumpNextOpenPara()) {
                ctx.notify('正文面没有待处理批注的段', 'info');
            }
            return;
        }
        if (mode === 'skel') {
            await jumpNextOpenSkelBeat();
            return;
        }
        const beats = deps.beats();
        const sel = deps.sel;
        // 剧情面／流程面：从选中那一拍起往后找（旧口径）；本章没排拍就直接落正文面的段。
        if (beats.length === 0) {
            if (jumpNextOpenPara()) {
                return;
            }
            ctx.notify(deps.openNotes() > 0 ? '这一章没排拍·待处理批注都在正文段上' : '本章没有待处理批注', 'info');
            return;
        }
        const start = mode === 'beat' ? sel.beat() : -1;
        for (let step = 1; step <= beats.length; step += 1) {
            const at = (start + step + beats.length) % beats.length;
            const row = beats[at];
            if (row !== undefined && row.openNoteCount > 0) {
                if (mode !== 'beat') {
                    deps.setMode('beat');
                }
                sel.selectBeat(at, 'top', true);
                ctx.notify(`下一处待处理批注：拍 ${row.beatId}（${row.openNoteCount} 条）`, 'info');
                return;
            }
        }
        // 拍卡上都没挂批注：批注可能划在正文段上（拍卡计数只盖落在这一拍 `paraIds` 上的段批注·划词起的不一定进得了）。
        if (jumpNextOpenPara()) {
            return;
        }
        ctx.notify('本章没有待处理批注', 'info');
    }

    /** 剧情面卡上那枚「正文 N 段 ›」＝换到正文面、选中这一拍的第一段、落点闪一下（旧版在卡里内嵌正文·m11298 改成跳转）。
     *  落点不是常驻高亮：选中态跟着走·闪一下就自己退（Esc 也能收掉·换章也清）。 */
    function toProseOf(beatId: string): void {
        const paras = deps.paras();
        const at = proseIndexOfBeat(paras, beatId);
        if (at < 0) {
            deps.ctx()?.notify(
                `${deps.chapter()} 的正文里没有 ${beatId} 这一拍的段·到正文面用「＋ 新段」或让会话接着落笔`,
                'info'
            );
            return;
        }
        deps.setMode('prose');
        // 落点交给 `selectPara` 的 `flash`（与上面 `jumpNextOpenPara` 同一走法）。
        // 先前这里是「自己 querySelector 找行 + flashRow」·但换面要取数重画·那一刷是异步的·
        // 查询落在重画之前必然拿到 null·于是能选中能滚、就是闪不动（负责人 2026-12-05 真机指出）。
        deps.sel.selectPara(at, 'top', true);
    }

    return { next, toProseOf };
}
