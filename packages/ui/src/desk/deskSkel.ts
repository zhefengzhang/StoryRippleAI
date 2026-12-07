/** 台面第三面＝骨架评审台的状态与动作（选型只由负责人判·每章一次）。
 *  使用时机：`deskPanel` 的 `mode === 'skel'` 时调 `load()` 取骨架件、`html()` 填进 `#d-list`、点击交给 `click()`。
 *  分工：画与读数在 `desk/deskSkelView.ts`（纯函数）·这一件只管状态、取件、写盘与把点击翻成动作。
 *  限制：写盘只有两条（选定／撤回）且只页面同源（`POST /api/skeleton`·带骨架件指纹·409 走共用冲突提示条）；
 *        「请落候选」「按选定填拍」「提意见交回」都走会话请求队列（不代写创作事实）；这一条还没接上右栏「交给 AI」那条投递出口→状态记「转人工」；
 *        「把会话里的候选贴进来」这条通道未迁（要不要留这个双写入口等负责人裁）·卡照常摆但钮禁点并写明原因，不留假完成。 */
import type { BeatRowView, SkeletonChoiceWriteResult } from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import type { UiContext } from '@ui/common/panelSlot';
import { queueSessionRequest } from '@ui/common/sessReqQueue';
import { esc } from '@ui/desk/deskHtml';
import { requestApi } from '@ui/common/requestApi';
import { urlParam } from '@ui/common/uiState';
import { markRow, skelBeatRowSel, skelFillRowSel } from '@ui/desk/deskSelect';
import { fillFaceHtml, optionOf, pickFaceHtml, planRows, skBarHtml, type SkelState } from '@ui/desk/deskSkelView';
import * as sk from '@ui/desk/deskSkel.css';
import * as skd from '@ui/desk/deskSkelRows.css';
import { beatCard, fillCard } from '@ui/desk/deskBeats.css';
import { guide as guideCls } from '@ui/desk/deskGuide.css';

interface SkelHooks {
    pick(id: string): void;
    unpick(): void;
    requireOptions(): void;
}

/** 骨架面＝自持状态、自己取件、自己写盘的台面第三面（`onData`＝件取回来后叫台面重画一次）。 */
export function createSkelFace(ctx: UiContext, chapterOf: () => string, onData: () => void) {
    const state: SkelState = {
        slice: null,
        beatsCount: 0,
        selId: '',
        ask: '',
        view: 'list',
        faceView: urlParam('skview') === 'pick' ? 'pick' : 'fill',
        // 地址栏带 `?skview=` 就不让 `setBeats` 的默认判断抢走（深链与分享落回同一栅）
        faceViewSet: urlParam('skview') === 'pick' || urlParam('skview') === 'fill',
        design: [],
        unfilledCount: 0,
        selBeat: '',
        selFill: '',
        lastError: '',
    };
    let loading = false;
    /** 手上这份骨架件是哪一章的（面与章都跟旧台面那样懒取·不对就得重取） */
    let sliceChapter = '';
    /** 取件序号：换章后晚到的回件丢掉（不然旧章的候选会盖到新章上） */
    let loadSeq = 0;

    /** 取骨架件（失败把原文留在屏上与状态条里·不静默换空屏·同一章不重入）。 */
    async function load(force: boolean): Promise<void> {
        const want = chapterOf();
        if (want === '') {
            // 这一本没章：没件可取。也要记账（`sliceChapter`＋`lastError`）·不然 `html()` 那道闸
            // 认不出「已经试过」·`load→onData→html→load` 就连成一串死循环（同流程面卡死那条）。
            state.slice = null;
            sliceChapter = want;
            state.lastError = '这一本还没有章';
            return;
        }
        if (loading && sliceChapter === want) {
            return;
        }
        loading = true;
        const seq = ++loadSeq;
        try {
            const slice = await ctx.store.loadAs('skeleton', { chapter: want, force });
            if (seq !== loadSeq) {
                return;
            }
            if (sliceChapter !== want) {
                // 换章＝换一批候选：上一章的选中与确认态不能跟着漂过来
                state.selId = '';
                state.selBeat = '';
                state.selFill = '';
                state.ask = '';
            }
            state.slice = slice;
            sliceChapter = want;
            state.lastError = '';
            if (!state.slice.options.some((item) => item.id === state.selId)) {
                const chosen = state.slice.choice;
                state.selId = chosen !== null && chosen.id !== '' ? chosen.id : (state.slice.options[0]?.id ?? '');
            }
        } catch (error) {
            if (seq !== loadSeq) {
                return;
            }
            state.slice = null;
            sliceChapter = want;
            state.lastError = error instanceof Error ? error.message : String(error);
            ctx.notify(`骨架件读不到：${state.lastError}`, 'warn');
        } finally {
            if (seq === loadSeq) {
                loading = false;
            }
        }
    }

    /** 选定／撤回：写骨架件（只页面同源·带件指纹），选定后顺手把「按它填拍」的请求进会话请求队列。 */
    async function writeSkel(op: 'choose' | 'unpick', id: string, force?: boolean): Promise<void> {
        if (state.slice === null) {
            return;
        }
        const chapter = chapterOf();
        const done = await writeVia(
            ctx,
            'skeleton',
            () =>
                requestApi('POST /api/skeleton', {
                    chapter,
                    op,
                    id,
                    rev: state.slice?.rev ?? '',
                    ...(force === true ? { force: true } : {}),
                }),
            {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => void writeSkel(op, id, true),
                reload: () => void load(true),
                anchor: () => document.querySelector('.' + sk.face),
            }
        );
        if (done === null) {
            return;
        }
        const result: SkeletonChoiceWriteResult = done;
        state.slice = { ...state.slice, choice: result.choice, options: result.options };
        ctx.notify(
            op === 'choose'
                ? `已选定 ${result.choice?.id ?? ''}（写进骨架件 · 只负责人判 · 写前已备份）`
                : '选型已撤回（件里的选型记录已清·可另选）'
        );
        if (op === 'choose') {
            await queueSessionRequest(ctx, {
                kind: 'choice',
                name: chapter,
                title: `按 ${result.choice?.id ?? ''} 填拍`,
                ask: `「${chapter}」骨架选型已定：选定 ${result.choice?.id ?? ''}，请落账并按这份候选填逐拍`,
                expect: '设计件按选定骨架填拍',
            });
        }
    }

    /** 本章没有候选时：请剧情总监把候选落进骨架件（走会话请求·不代写创作事实）。 */
    async function askSkeletonOptions(): Promise<void> {
        const chapter = chapterOf();
        await queueSessionRequest(ctx, {
            kind: 'skel',
            name: chapter,
            title: `骨架候选（${chapter}）`,
            ask: `请把「${chapter}」的骨架候选写进本章骨架件的 options（按 id 追加与更新·不删历史候选）`,
            expect: '骨架件里有候选可比',
        });
    }

    /** 逐拍剧情：把没落成的那一拍交给会话（旧 `fillBeatDialog()` 走对话框·这一版直接进会话请求队列）。 */
    async function askFillBeat(bid: string): Promise<void> {
        const row = planRows(state).find((item) => item.id === bid);
        if (row === undefined) {
            return;
        }
        await queueSessionRequest(ctx, {
            kind: 'beat',
            name: chapterOf(),
            title: `补拍 ${row.did !== '' ? row.did : row.id}`,
            ask:
                `请按已选定骨架 ${state.slice?.choice?.id ?? ''} 把这一拍的剧情梗概与台本写进设计件：${row.id}` +
                `${row.title === '' ? '' : ' ' + row.title}（骨架给的梗概＝${row.syn === '' ? '没给' : row.syn}）`,
            expect: `设计件里有 ${row.id} 这一拍`,
        });
    }

    /** 整章交给会话补齐（旧 `designAsk()` 同一段话·只列前 12 拍）。 */
    async function askFillAll(): Promise<void> {
        const miss = planRows(state).filter((row) => !row.done);
        if (miss.length === 0) {
            return;
        }
        const cid = state.slice?.choice?.id ?? '';
        await queueSessionRequest(ctx, {
            kind: 'design',
            name: chapterOf(),
            title: `按骨架 ${cid} 补齐 ${miss.length} 拍`,
            ask:
                `请按已选定骨架 ${cid}，把这些拍的剧情梗概与台本写进设计件：` +
                miss
                    .slice(0, 12)
                    .map((row) => `${row.id}${row.title === '' ? '' : ' ' + row.title}`)
                    .join('、') +
                (miss.length > 12 ? `…（共 ${miss.length} 拍）` : '') +
                '。设计件里的拍按本章的批与拍编号（1.1、2.1…），顺序与标题对上骨架那一份就行。',
            expect: '设计件补齐缺的拍',
        });
    }

    /** 对这一份候选提意见＝交回剧情总监重出（走会话请求·不代写创作事实）。 */
    async function askFeedback(optionId: string): Promise<void> {
        const box = document.getElementById('sb-fb');
        const text = box instanceof HTMLTextAreaElement ? box.value.trim() : '';
        if (text === '') {
            ctx.notify('先把意见写进「对这一份骨架提意见」那一格·写了才交得出去', 'warn');
            return;
        }
        const chapter = chapterOf();
        await queueSessionRequest(ctx, {
            kind: 'skel',
            name: chapter,
            title: `按意见重出骨架 ${optionId}`,
            ask: `「${chapter}」骨架候选 ${optionId} 的意见（只改这一份的讲法·不改信息层）：${text}`,
            expect: '骨架件里这一份候选按意见重出',
        });
    }

    const hooks: SkelHooks = {
        pick: (id) => void writeSkel('choose', id),
        unpick: () => void writeSkel('unpick', ''),
        requireOptions: () => void askSkeletonOptions(),
    };

    return {
        load,
        setBeats(rows: readonly BeatRowView[]): void {
            state.design = rows;
            state.beatsCount = rows.length;
            state.unfilledCount = planRows(state).filter((row) => !row.done).length;
            // 旧口径（`sbViewOf`）：选定已落账、骨架自带拍＝默认落到逐拍那一栅·手动切过就不再跟着改。
            if (!state.faceViewSet) {
                state.faceView = state.unfilledCount > 0 || rows.length > 0 ? 'fill' : 'pick';
            }
        },
        html(): string {
            const want = chapterOf();
            const slice = state.slice;
            if (slice === null || sliceChapter !== want) {
                // 章不对就不画：换章时这一面不在场（`reload` 只在骨架面取件）·上一章的候选不能留在屏上
                // （负责人报的那条：17 章没骨架却显示着 19 章的候选）；占位自己把本章的件取回来·取到再叫台面重画。
                if (sliceChapter !== want || state.lastError === '') {
                    void load(false).then(() => onData());
                }
                const stale = sliceChapter !== want;
                const why =
                    !stale && state.lastError !== ''
                        ? `骨架件读不到：${state.lastError}`
                        : `取「${want}」的骨架件中…（候选与选型都在骨架件里·现读）`;
                return `<div class="dempty${!stale && state.lastError !== '' ? ` ${guideCls}` : ''}">${esc(why)}</div>`;
            }
            const bar = skBarHtml(state);
            return state.faceView === 'fill'
                ? `${bar}<div class="${sk.fillWrap}">${fillFaceHtml(state)}</div>`
                : `${bar}${pickFaceHtml(state)}`;
        },
        /** 返回 true＝这一击要重画（选中类动作就地贴 class·回 false）。 */
        click(target: Element): boolean {
            const near = (selector: string): HTMLElement | null => target.closest<HTMLElement>(selector);
            const mode = near('[data-sbmode]');
            if (mode !== null) {
                state.view = mode.dataset['sbmode'] === 'cmp' ? 'cmp' : 'list';
                return true;
            }
            const view = near('[data-skview]');
            if (view !== null) {
                state.faceView = view.dataset['skview'] === 'fill' ? 'fill' : 'pick';
                state.faceViewSet = true;
                return true;
            }
            const sel = near('[data-sbsel]');
            if (sel !== null) {
                state.selId = String(sel.dataset['sbsel'] ?? '');
                state.ask = '';
                state.selBeat = '';
                return true;
            }
            const pick = near('[data-sbpick]');
            if (pick !== null) {
                const id = String(pick.dataset['sbpick'] ?? '');
                if (state.ask === id) {
                    state.ask = '';
                    hooks.pick(id);
                } else {
                    state.ask = id;
                }
                return true;
            }
            const go = near('[data-sbgo]');
            if (go !== null) {
                state.ask = '';
                hooks.pick(String(go.dataset['sbgo'] ?? ''));
                return true;
            }
            if (near('[data-sbcancel]') !== null) {
                state.ask = '';
                return true;
            }
            if (near('[data-sbunpick]') !== null) {
                hooks.unpick();
                return true;
            }
            const fillOne = near('[data-fill]');
            if (fillOne !== null) {
                void askFillBeat(String(fillOne.dataset['fill'] ?? ''));
                return true;
            }
            if (near('[data-fillall]') !== null) {
                void askFillAll();
                return true;
            }
            const ai = near('[data-ai]');
            if (ai !== null) {
                ctx.cite(`${chapterOf()}·拍${String(ai.dataset['ai'] ?? '')}`);
                return true;
            }
            if (near('[data-sbreq]') !== null) {
                hooks.requireOptions();
                return true;
            }
            if (near('[data-sbfocus]') !== null) {
                document.getElementById('sb-fb')?.focus();
                return true;
            }
            const fb = near('[data-sbfback]');
            if (fb !== null) {
                void askFeedback(String(fb.dataset['sbfback'] ?? ''));
                return true;
            }
            // 选中哪一行就地贴 class（不递回台面重画：重画会丢掉滚动位置与正在划的字）
            const beatRow = near(`.${skd.beats} > li[data-sbbeat]`);
            if (beatRow !== null) {
                state.selBeat = String(beatRow.dataset['sbbeat'] ?? '');
                const box = beatRow.closest(`.${skd.beats}`);
                if (box !== null) {
                    markRow(box as HTMLElement, skelBeatRowSel, state.selBeat);
                }
                return false;
            }
            const fillRow = near(`.${beatCard}.${fillCard}[data-fillid]`);
            if (fillRow !== null) {
                state.selFill = String(fillRow.dataset['fillid'] ?? '');
                const box = fillRow.closest(`.${sk.fillWrap}`);
                if (box !== null) {
                    markRow(box as HTMLElement, skelFillRowSel, state.selFill);
                }
                return false;
            }
            return false;
        },
        /** 键盘 ↑/↓ 要走的行（当前那一栅里可选中的行·顺序＝屏上的顺序）。 */
        rowKeys(): readonly string[] {
            const slice = state.slice;
            if (slice === null) {
                return [];
            }
            if (state.faceView === 'fill') {
                return planRows(state).map((row) => row.id);
            }
            const option = optionOf(slice, state.selId);
            return option === null ? [] : option.beats.map((beat) => beat.id);
        },
        selKey(): string {
            return state.faceView === 'fill' ? state.selFill : state.selBeat;
        },
        setSel(key: string): void {
            if (state.faceView === 'fill') {
                state.selFill = key;
            } else {
                state.selBeat = key;
            }
        },
        /** 把选中态贴到屏上（键盘移动后调·不整块重画）。 */
        mark(host: HTMLElement): HTMLElement | null {
            return state.faceView === 'fill'
                ? markRow(host, skelFillRowSel, state.selFill)
                : markRow(host, skelBeatRowSel, state.selBeat);
        },
        /** 换章：两栅的选中都清掉（下一栅重画时自然没行贴）。 */
        clearSel(): void {
            state.selBeat = '';
            state.selFill = '';
        },
        /** 递到「骨架选择」那一栅（剧情面的引导钮走这一条）。 */
        showPick(): void {
            state.faceView = 'pick';
            state.faceViewSet = true;
        },
    };
}
