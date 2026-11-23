/** 台面（工作台）＝旧平台那一屏：选章条＋四面页签＋曲线＋逐拍卡带／逐段列表（真源见 `deskBeats`／`deskProse`／`deskChaps`）。
 *  使用时机：顶栏「工作台」进来的默认屏（旧版默认面也是这一屏）。
 *  口径：四面不是四个面板，同一屏里的四种排法（旧 `D.mode`＝flow|beat|prose|skel·`body[data-mode]` 跟着走）；
 *        读数走切片、写回走契约里的写回口（带 `rev`／`force`）；旧版还没迁的动作摆 disabled 或留到后面，不留假完成。
 *  分工：点击路由在 `desk/deskClick.ts`·选中态在 `desk/deskSelect.ts`·写回与批注在 `desk/deskWrites.ts`·
 *        键位在 `desk/deskKeys.ts`·改稿抽屉在 `desk/deskEditSheet.ts`·骨架面在 `desk/deskSkel.ts`＋`desk/deskSkelView.ts`·流程面在 `desk/deskFlow.ts`；
 *        这一件只管：当前面、曲线、重取与画。 */
import type { BeatRowView, ProseRowView, ProseSlice } from '@contracts';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { beatFaceHtml, proseIndexOfBeat } from '@ui/desk/deskBeats';
import type { BeatFaceOpen } from '@ui/desk/deskBeats';
import { createChapStrip } from '@ui/desk/deskChaps';
import { wireDeskList } from '@ui/desk/deskClick';
import { createDeskEditSheet } from '@ui/desk/deskEditSheet';
import { drawDeskCurve } from '@ui/desk/deskCurve';
import { createDeskFlow } from '@ui/desk/deskFlow';
import { createDeskKeys } from '@ui/desk/deskKeys';
import { createBeatLanding } from '@ui/desk/deskLocate';
import { proseFaceHtml, proseFaceOf } from '@ui/desk/deskProse';
import { createFaceSel, flashRow } from '@ui/desk/deskSelect';
import type { DeskFace } from '@ui/desk/deskSelect';
import { createSkelFace } from '@ui/desk/deskSkel';
import { createDeskWrites } from '@ui/desk/deskWrites';
import { localGet, localSet, urlFlag, urlParam } from '@ui/common/uiState';

type FaceMode = DeskFace;

/** 页签序＝负责人 2026-11-22 定的那一排（创作流程｜骨架｜剧情｜正文）；开局默认还是停在「剧情」面。 */
const faceOrder: readonly FaceMode[] = ['flow', 'skel', 'beat', 'prose'];

const modeKey = 'novel-platform:face';

const curveKey = 'novel-platform:curve';

const modeWords: Record<FaceMode, string> = { flow: '创作流程', skel: '骨架', beat: '剧情', prose: '正文' };
const modeTips: Record<FaceMode, string> = {
    flow: '看这一章的九步流程与没归零的事务（旧平台的「创作流程」窗·已并进工作台）',
    skel: '看这一章的骨架：候选、选型留痕、逐拍设计',
    beat: '按拍审剧情（设计件·梗概·台本）',
    prose: '按段审正文（锚拍·验收·批注）',
};

export function createDeskPanel(): PanelModule {
    let ctx: UiContext | null = null;
    let list: HTMLElement | null = null;
    let curveBox: HTMLElement | null = null;
    let curveSvg: SVGSVGElement | null = null;
    /** 曲线带的宽度观察器（宽度一变就重画）与画过那一幅用的宽。 */
    let curveRo: ResizeObserver | null = null;
    let curveDrawnW = 0;
    let strip: ReturnType<typeof createChapStrip> | null = null;
    let face: ReturnType<typeof createSkelFace> | null = null;
    let flow: ReturnType<typeof createDeskFlow> | null = null;
    let writes: ReturnType<typeof createDeskWrites> | null = null;
    let keys: ReturnType<typeof createDeskKeys> | null = null;
    let editSheet: ReturnType<typeof createDeskEditSheet> | null = null;
    let offChapter: (() => void) | null = null;
    let offStatus: (() => void) | null = null;

    let mode: FaceMode = readMode();
    let curve = urlFlag('curve') ?? localGet(curveKey) === '1';
    let beats: readonly BeatRowView[] = [];
    let paras: readonly ProseRowView[] = [];
    let parasByPid = new Map<string, { row: ProseRowView; index: number }>();
    let beatIdByPid = new Map<string, string>();
    let hasBody = false;
    let designState = false;
    let open: Record<string, BeatFaceOpen> = {};
    let chapter = '';
    let wired = false;
    /** 正文面要的是整片（含章级统计）·这里留一份最近取到的。 */
    let lastProse: ProseSlice | null = null;
    let chapterOpenNotes = 0;

    /** 三面各自的「选中哪一条」（序号在剧情／正文·骨架拍号在骨架面）·见 `desk/deskSelect.ts`。 */
    const sel = createFaceSel({
        mode: () => mode,
        list: () => list,
        repaint: () => paintList(),
        beatCount: () => beats.length,
        paraCount: () => paras.length,
        skel: () => face,
        onBeatChange: () => {
            if (curve) {
                drawCurve();
            }
        },
    });

    /** 落那一拍（深链 `?beat=` 与「定位」共用一段）·见 `desk/deskLocate.ts`。 */
    const landing = createBeatLanding({ beats: () => beats, sel });

    /** 开局停哪一面＝`?face=` 优先（旧写法 `?w=flow` 也算·并进工作台后旧深链照旧能用）→ 本机记的 → 默认「剧情」。 */
    function readMode(): FaceMode {
        const fromUrl = urlParam('face') !== '' ? urlParam('face') : urlParam('w') === 'flow' ? 'flow' : '';
        const want = fromUrl !== '' ? fromUrl : localGet(modeKey);
        return (faceOrder as readonly string[]).includes(want) ? (want as FaceMode) : 'beat';
    }

    /** 四面切换：页签、`body[data-mode]`（旧样式按它排）、地址栏都跟着走。 */
    function setMode(next: FaceMode): void {
        mode = next;
        localSet(modeKey, next);
        const url = new URL(window.location.href);
        url.searchParams.set('face', next);
        window.history.replaceState(null, '', url);
        document.body.dataset.mode = next;
        paintBar();
        void paintList();
    }

    function setCurve(on: boolean): void {
        curve = on;
        localSet(curveKey, on ? '1' : '0');
        document.body.dataset.curve = on ? 'on' : 'off';
        if (curveBox !== null) {
            curveBox.hidden = !on;
            if (on && curveBox.parentNode === null && list !== null) {
                list.parentNode?.insertBefore(curveBox, list);
            } else if (!on && curveBox.parentNode !== null) {
                curveBox.remove();
            }
        }
        const btn = document.getElementById('d-curve');
        btn?.classList.toggle('on', on);
        if (on) {
            drawCurve();
        }
    }

    function drawCurve(): void {
        if (curveSvg === null || ctx === null) {
            return;
        }
        const w = Math.round(curveSvg.getBoundingClientRect().width);
        if (w < 240) {
            // 这一带被收着（正文／骨架面）或还没排好版：不画，宽度到位后由观察器补画
            return;
        }
        curveDrawnW = w;
        drawDeskCurve(curveSvg, {
            rows: beats,
            selIndex: sel.beat(),
            accepted: (row) => row.reviewState === 'ok' || row.reviewState === 'legacy',
            openNotes: (row) => row.openNoteCount,
            onPick: (index) => sel.selectBeat(index, 'top', true),
        });
    }

    /** 曲线带的宽度变了就重画：换面（正文／骨架面把这一带 `display:none`）、窗口改宽、右栏开合、Aa 改字号缩放都走这一条。 */
    function watchCurveWidth(): void {
        if (curveBox === null || curveRo !== null) {
            return;
        }
        curveRo = new ResizeObserver(() => {
            if (curveSvg === null) {
                return;
            }
            const w = Math.round(curveSvg.getBoundingClientRect().width);
            if (w < 240 || Math.abs(w - curveDrawnW) < 1) {
                return;
            }
            drawCurve();
        });
        curveRo.observe(curveBox);
    }

    /** 台本 / 正文两段的展开（旧 `D.open[beatId]`）：台词已在切片里·不再按需取。 */
    function toggleFold(beatId: string, key: 'dlg' | 'prose'): void {
        const cur = open[beatId] ?? {};
        // 没手动折过的行按默认态起步（台本默认展开＝`deskBeats.openOf`）——否则第一下只是把默认值写回去＝点了没反应
        const row = beats.find((item) => item.beatId === beatId);
        const effective = cur[key] ?? (key === 'dlg' ? (row?.dialogue.length ?? 0) > 0 : false);
        open = { ...open, [beatId]: { ...cur, [key]: !effective } };
        paintList();
    }

    /** 骨架面实例（懒建·骨架件状态、写盘与请落候选都在它那一侧）。 */
    function skelFace(context: UiContext): ReturnType<typeof createSkelFace> {
        face ??= createSkelFace(
            context,
            () => chapter,
            () => paintList()
        );
        return face;
    }

    /** 创作流程面实例（懒建·取件、翻状态与改证据都在它那一侧）。 */
    function flowSide(context: UiContext): ReturnType<typeof createDeskFlow> {
        flow ??= createDeskFlow(
            context,
            () => chapter,
            () => paintList()
        );
        return flow;
    }

    /** 剧情面卡上那枚「正文 N 段 ›」＝换到正文面、选中这一拍的第一段、落点闪一下（旧版在卡里内嵌正文·m11298 改成跳转）。
     *  落点不是常驻高亮：选中态跟着走·闪一下就自己退（Esc 也能收掉·换章也清）。 */
    function jumpToProseOf(beatId: string): void {
        const at = proseIndexOfBeat(paras, beatId);
        sel.selectPara(at, 'none');
        setMode('prose');
        if (at < 0) {
            ctx?.notify(`${chapter} 的正文里没有 ${beatId} 这一拍的段·到正文面用「＋ 新段」或让会话接着落笔`, 'info');
            return;
        }
        const row = list?.querySelector<HTMLElement>(`.pv-row[data-pi="${at}"]`) ?? null;
        row?.scrollIntoView({ block: 'center' });
        flashRow(row);
    }

    /** J／「待处理批注」钮：从选中那一拍起往后找下一处待批注的拍（循环·旧台面 `:4866` 同一口径）。 */
    function nextNoteBeat(): void {
        if (beats.length === 0) {
            ctx?.notify('这一章还没有拍·先去剧情面排拍', 'info');
            return;
        }
        const start = mode === 'beat' ? sel.beat() : -1;
        for (let step = 1; step <= beats.length; step += 1) {
            const at = (start + step + beats.length) % beats.length;
            const row = beats[at];
            if (row !== undefined && row.openNoteCount > 0) {
                if (mode !== 'beat') {
                    setMode('beat');
                }
                sel.selectBeat(at, 'top', true);
                ctx?.notify(`下一处待处理批注：拍 ${row.beatId}（${row.openNoteCount} 条）`, 'info');
                return;
            }
        }
        ctx?.notify('本章没有待处理批注', 'info');
    }

    function paintBar(): void {
        // 旧样式按 `body[data-curve]` 收放曲线带（`ink.css:127`、`legacy-1.css:431`）·每次画页签都重申一遍。
        document.body.dataset.curve = curve ? 'on' : 'off';
        const btn = document.getElementById('d-note');
        if (btn !== null) {
            const count = chapterOpenNotes;
            btn.innerHTML = count ? `待处理批注 <b>${count}</b>` : '无待处理批注';
            btn.classList.toggle('zero', !count);
            btn.setAttribute('title', `本章待处理批注 ${count} 条（点这里跳到下一处待批注的拍）`);
        }
        for (const one of document.querySelectorAll<HTMLElement>('.dseg-b')) {
            const on = one.dataset.mode === mode;
            one.classList.toggle('on', on);
            one.setAttribute('aria-pressed', String(on));
        }
        const curveBtn = document.getElementById('d-curve');
        if (curveBtn !== null) {
            curveBtn.style.display = mode === 'beat' ? '' : 'none';
        }
    }

    /** 别处改了批注账（在右栏删一条、在另一屏判一拍）：这一屏那枚「待处理批注」胶囊跟着走·不重画整屏。 */
    function syncNoteCount(): void {
        void ctx?.store.loadAs('chapterstatus').then((slice) => {
            chapterOpenNotes = slice.rows.find((item) => item.chapter === chapter)?.openNotes ?? 0;
            paintBar();
        });
    }

    /** 重取本章的读数与三面。
     *  `swapping`＝换章带来的重取：旧内容先留在屏上（不空一帧），但列表先 `inert` 住——
     *  那几十毫秒里点旧卡上的钮会把上一章的拍号往新章上写，得拦住；取完再把滚动回到顶部（新章从头看）。 */
    async function reload(force: boolean, swapping: boolean = false): Promise<void> {
        if (ctx === null) {
            return;
        }
        if (swapping && list !== null) {
            list.inert = true;
        }
        chapter = ctx.chapter.current();
        const status = await ctx.store.loadAs('chapterstatus', { force }).catch(() => null);
        const row = status?.rows.find((item) => item.chapter === chapter) ?? null;
        chapterOpenNotes = row?.openNotes ?? 0;
        hasBody = row?.files.body ?? false;
        strip?.render(status?.rows ?? [], chapter);
        const design = await ctx.store.loadAs('beats', { chapter, force }).catch(() => null);
        beats = design?.rows ?? [];
        designState = design?.designState ?? false;
        // 骨架面按需取（第三面才读骨架件·其他两面不多打一次）。
        if (mode === 'skel') {
            await skelFace(ctx).load(force);
        }
        face?.setBeats(beats);
        const prose = hasBody ? await ctx.store.loadAs('prose', { chapter, force }).catch(() => null) : null;
        lastProse = prose;
        paras = prose?.rows ?? [];
        parasByPid = new Map(paras.map((item, index) => [item.paraId, { row: item, index }]));
        beatIdByPid = new Map(
            paras.filter((item) => item.beatId !== null).map((item) => [item.paraId, String(item.beatId)])
        );
        // 选中不自动落：起页不给哪一拍盖朱印（旧台面 `D.sel`／`D.psel` 起页都是 -1）·点一下或按 ↑/↓ 才有落点。
        // 重取之后行可能变少·越界的序号清掉（不清就会盖到另一条上）。
        sel.clamp(beats.length, paras.length);
        paintList();
        paintBar();
        if (swapping && list !== null) {
            list.inert = false;
            list.scrollTop = 0;
        }
        // 定位／深链要落的那一拍到这一步才是本章的（`beats` 异步取·选早了空转）。
        landing.settle();
        // 切走再切回时曲线带已在 DOM 里·不重画就是一片空白（负责人 m10764 报的那条）。
        if (curve) {
            drawCurve();
        }
    }

    function paintList(): void {
        if (list === null) {
            return;
        }
        if (mode === 'flow') {
            if (ctx !== null) {
                list.replaceChildren();
                flowSide(ctx).render(list);
            }
            return;
        }
        if (mode === 'skel') {
            if (ctx !== null) {
                const f = skelFace(ctx);
                f.setBeats(beats);
                list.innerHTML = f.html();
            }
            return;
        }
        if (mode === 'prose') {
            list.innerHTML = proseFaceHtml({
                slice: proseFaceOf(paras, lastProse, chapter),
                beatIdByPid,
                selIndex: sel.para(),
                hasBody,
            });
            return;
        }
        list.innerHTML = beatFaceHtml({
            rows: beats,
            selIndex: sel.beat(),
            open,
            parasByPid,
            hasBody,
            designState,
            chapter,
        });
    }

    /** Space：翻当前面里选中那一拍／那一段的验收判定（骨架面不绑·选型只由页面上两步确认）。 */
    function flipSelected(): void {
        if (writes === null) {
            return;
        }
        if (mode === 'beat') {
            const row = beats[sel.beat()];
            if (row !== undefined) {
                writes.flipBeat(row);
            }
            return;
        }
        if (mode === 'prose') {
            const row = paras[sel.para()];
            if (row !== undefined) {
                writes.flipPara(row);
            }
        }
    }

    /** A：给选中那一拍／那一段写批注（还没选中就用第一条·旧台面同口径）。 */
    function noteOnSelected(): void {
        if (writes === null) {
            return;
        }
        if (mode === 'beat') {
            const row = beats[sel.beat() >= 0 ? sel.beat() : 0];
            if (row !== undefined) {
                writes.noteOnBeat(row);
            }
            return;
        }
        if (mode === 'prose') {
            const row = paras[sel.para() >= 0 ? sel.para() : 0];
            if (row !== undefined) {
                writes.noteOnPara(row);
            }
        }
    }

    const panel: PanelModule = {
        id: 'desk',
        title: '工作台',
        group: 'create',
        desc: '逐拍卡带与逐段列表（审查主屏）',
        slices: [],
        // 认章：换章时壳不拆屏，这一屏自己 `reload` 重取（拆屏会让 `#d-list` 空一帧＝换章闪一下）
        chapterLocal: true,
        writes: [
            'POST /api/review',
            'POST /api/note',
            'POST /api/skeleton',
            'POST /api/sessreq',
            'POST /api/flowstep',
            'POST /api/para',
            'POST /api/design/beat',
            'POST /api/design/dialogue',
        ],
        keymap: [
            { keys: '点卡／点行·↑ / ↓', action: '选中那一拍／那一段／那一行骨架拍（Esc 取消选中）' },
            { keys: 'Space', action: '翻选中那一拍／那一段的验收判定（骨架面不绑·选型走两步确认）' },
            { keys: 'A', action: '给选中那一拍／那一段写批注（重型表单·落点可改）' },
            { keys: '划选卡上／行里的文字', action: '就地出批注浮框（剧情／骨架／正文三面·流程面不做）' },
            { keys: '1 / 2 / 3 / 4', action: '按页签序切面（创作流程／骨架／剧情／正文）' },
            { keys: 'C', action: '展开或收起张力曲线' },
            { keys: 'J', action: '下一处待处理批注（从选中那一拍起·循环）' },
            { keys: '✎（正文段）·Ctrl+S／Esc', action: '开改稿抽屉·把抽屉里那一笔写回这一段·收起抽屉' },
            {
                keys: '卡头 ✎／台词行 ✎',
                action: '就地改这一拍的梗概与台本（Ctrl+Enter／Enter 保存·Esc 取消·点框外丢弃）',
            },
            { keys: 'Space / E（流程面的行焦点）', action: '翻这一条事务的状态／改这一条的证据' },
        ],
        headClass: 'desk-head',
        renderHead: (head) => {
            const box = document.createElement('div');
            strip = createChapStrip(box, {
                pick: (name) => ctx?.chapter.set(name),
                newChapter: () =>
                    ctx?.notify(
                        '建章＝把请求交给创作会话（会话请求队列还在·旧「会话请求」那一屏已只删界面·这一条还没接上右栏「交给 AI」那条投递出口）',
                        'info'
                    ),
            });
            head.append(box);
        },
        mount: (host, context) => {
            ctx = context;
            document.body.dataset.mode = mode;
            const bar = document.createElement('div');
            bar.className = 'dtbar';
            bar.innerHTML =
                '<div class="dseg" role="group" aria-label="审查面">' +
                faceOrder
                    .map(
                        (key) =>
                            `<button class="dseg-b${key === mode ? ' on' : ''}" data-mode="${key}" type="button" aria-pressed="${key === mode}" ` +
                            `title="${modeTips[key]}">${modeWords[key]}</button>`
                    )
                    .join('') +
                '</div>' +
                '<button class="act ic" id="d-curve" type="button" title="张力曲线（展开／收起·C 键同这一钮）" aria-label="张力曲线">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></svg></button>' +
                '<button class="act ic" id="d-toread" type="button" title="去阅读页（只读正文）" aria-label="去阅读">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></button>' +
                '<button class="dnote zero" id="d-note" type="button"></button>';
            curveBox = document.createElement('div');
            curveBox.className = 'dcurve';
            curveBox.id = 'd-curvebox';
            curveBox.hidden = !curve;
            curveBox.innerHTML =
                '<div class="dcurve-h">' +
                '<span class="cv-key"><i style="background:var(--amber)"></i>张力</span>' +
                '<span class="cv-key"><i style="background:var(--ok)"></i>已验收</span>' +
                '<span class="cv-key"><i style="background:var(--warn)"></i>待处理批注</span>' +
                '<span class="cv-key">点一个点跳到那一拍</span></div>' +
                '<svg id="d-svg" height="112" role="img" aria-label="本章张力曲线"></svg>';
            curveSvg = curveBox.querySelector<SVGSVGElement>('#d-svg');
            list = document.createElement('div');
            list.className = 'dscroll';
            list.id = 'd-list';
            host.append(bar, list);
            // 曲线带：旧样式靠 `body[data-curve="off"] .dcurve{display:none}` 收（`ink.css:127`、`legacy-1.css:431`）；
            // 过渡期自家样式排在后面、`hidden` 会被拼排规则顶掉→这一版直接按开关决不相接（DOM 层面收放·不靠层叠）。
            if (curve) {
                host.insertBefore(curveBox, list);
            }
            document.body.dataset.curve = curve ? 'on' : 'off';
            watchCurveWidth();
            writes = createDeskWrites({
                ctx: () => ctx,
                chapter: () => chapter,
                list: () => list,
                reload: () => void reload(true),
            });
            if (!wired) {
                wired = true;
                wireDeskList(list, {
                    ctx: () => ctx,
                    mode: () => mode,
                    beats: () => beats,
                    paras: () => paras,
                    skel: () => face,
                    sel,
                    writes,
                    toggleFold: (beatId, key) => toggleFold(beatId, key),
                    setMode: (next) => setMode(next),
                    jumpToProseOf: (beatId) => jumpToProseOf(beatId),
                    openEdit: (at) => editSheet?.open(at),
                    repaint: () => paintList(),
                });
            }
            wireBar();
            // 改稿抽屉（旧 `#pedit`·骨架 `platform_page.py:389-394`）：挂在屏外·写回走 `POST /api/para`
            editSheet = createDeskEditSheet({
                ctx: () => ctx,
                chapter: () => chapter,
                rows: () => paras,
                reload: () => void reload(true),
            });
            document.body.append(editSheet.element);
            keys ??= createDeskKeys({
                rowCount: () => sel.count(),
                selIndex: () => sel.index(),
                moveTo: (index) => sel.moveTo(index),
                flipSel: () => flipSelected(),
                noteOnSel: () => noteOnSelected(),
                pickFace: (order) => {
                    const key = faceOrder[order];
                    if (key !== undefined) {
                        setMode(key);
                    }
                },
                toggleCurve: () => setCurve(!curve),
                nextNoteBeat: () => nextNoteBeat(),
                clearSel: () => sel.clear(),
            });
            keys.attach();
            offChapter?.();
            offChapter = context.chapter.onChanged(() => {
                // 换章＝换一批行：上一章的落点不清掉就把朱印盖到另一章同号的行上（旧台面 pickChapter 也清 D.open）
                sel.reset();
                open = {};
                landing.clear();
                void reload(true, true);
            });
            offStatus = context.store.subscribe('chapterstatus', () => void syncNoteCount());
            // 深链直接落在某一拍（`?beat=`）：到 `reload` 尾取到 `beats` 才落。
            landing.set(urlParam('beat'));
            void reload(true);
        },
        locate: (target) => {
            // 右栏「定位」与插件 `flow:locate` 在原地接：换面只 `setMode`（页签／`body[data-mode]`／地址栏跟着走）·不重挂屏。
            if (target.face !== '' && !(faceOrder as readonly string[]).includes(target.face)) {
                return false;
            }
            if (target.face !== '' && (target.face as FaceMode) !== mode) {
                setMode(target.face as FaceMode);
            }
            landing.set(target.beat);
            landing.settle();
            return true;
        },
        unmount: () => {
            keys?.detach();
            editSheet?.destroy();
            editSheet = null;
            offChapter?.();
            offChapter = null;
            offStatus?.();
            curveRo?.disconnect();
            curveRo = null;
            curveDrawnW = 0;
            writes?.dispose();
            writes = null;
            strip = null;
            list = null;
            curveBox = null;
            curveSvg = null;
            wired = false;
            ctx = null;
        },
    };

    function wireBar(): void {
        document.getElementById('d-curve')?.addEventListener('click', () => setCurve(!curve));
        document.getElementById('d-toread')?.addEventListener('click', () => {
            const url = new URL(window.location.href);
            url.searchParams.set('w', 'read');
            window.history.replaceState(null, '', url);
            window.location.reload();
        });
        document.getElementById('d-note')?.addEventListener('click', () => {
            nextNoteBeat();
        });
        for (const btn of document.querySelectorAll<HTMLElement>('.dseg-b')) {
            btn.addEventListener('click', () => {
                const key = btn.dataset.mode as FaceMode | undefined;
                if (key !== undefined && faceOrder.includes(key)) {
                    setMode(key);
                }
            });
        }
    }

    return panel;
}
