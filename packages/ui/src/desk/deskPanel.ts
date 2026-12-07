/** 台面（工作台）＝旧平台那一屏：选章条＋四面页签＋曲线＋逐拍卡带／逐段列表（真源见 `deskBeats`／`deskProse`／`deskChaps`）。
 *  使用时机：顶栏「工作台」进来的默认屏（旧版默认面也是这一屏）。
 *  口径：四面不是四个面板，同一屏里的四种排法（旧 `D.mode`＝flow|beat|prose|skel·`body[data-mode]` 跟着走）；
 *        读数走切片、写回走契约里的写回口（带 `rev`／`force`）；旧版还没迁的动作摆 disabled 或留到后面，不留假完成。
 *  分工：页签条与「待处理批注」胶囊在 `desk/deskBar.ts`·点击路由在 `desk/deskClick.ts`·跳转落点在 `desk/deskNoteJump.ts`·选中态在 `desk/deskSelect.ts`·写回与批注在 `desk/deskWrites.ts`·
 *        键位在 `desk/deskKeys.ts`·改稿抽屉在 `desk/deskEditSheet.ts`·骨架面在 `desk/deskSkel.ts`＋`desk/deskSkelView.ts`·流程面在 `desk/deskFlow.ts`；
 *        这一件只管：当前面、曲线、重取与画。 */
import type { BeatRowView, ProseRowView, ProseSlice } from '@contracts';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { beatFaceHtml } from '@ui/desk/deskBeats';
import type { BeatFaceOpen } from '@ui/desk/deskBeats';
import { createChapStrip } from '@ui/desk/deskChaps';
import { wireDeskList } from '@ui/desk/deskClick';
import { createDeskBar, faceOrder } from '@ui/desk/deskBar';
import type { DeskBar } from '@ui/desk/deskBar';
import { createDeskEditSheet } from '@ui/desk/deskEditSheet';
import { drawDeskCurve } from '@ui/desk/deskCurve';
import * as cv from '@ui/desk/deskCurve.css';
import { guide as guideCls } from '@ui/desk/deskGuide.css';
import { createDeskFlow } from '@ui/desk/deskFlow';
import { createDeskKeys } from '@ui/desk/deskKeys';
import { createDeskLive } from '@ui/desk/deskLive';
import { inlineEditOpen } from '@ui/common/inlineEdit';
import { createBeatLanding } from '@ui/desk/deskLocate';
import { renderProseFace } from '@ui/desk/deskProse';
import { createFaceSel } from '@ui/desk/deskSelect';
import type { DeskFace } from '@ui/desk/deskSelect';
import { createSkelFace } from '@ui/desk/deskSkel';
import { createNoteJump } from '@ui/desk/deskNoteJump';
import { createNoteSheet } from '@ui/desk/deskNoteSheet';
import { createDeskWrites } from '@ui/desk/deskWrites';
import { localGet, localSet, urlFlag, urlParam } from '@ui/common/uiState';
import { faceScroll } from '@ui/desk/deskPanel.css';

type FaceMode = DeskFace;

const curveKey = 'novel-platform:curve';

export function createDeskPanel(): PanelModule {
    let ctx: UiContext | null = null;
    let list: HTMLElement | null = null;
    let curveBox: HTMLElement | null = null;
    let curveSvg: SVGSVGElement | null = null;
    /** 曲线带的宽度观察器（宽度一变就重画）与画过那一幅用的宽。 */
    let curveRo: ResizeObserver | null = null;
    let curveDrawnW = 0;
    /** 面板宿主（观察器也盯它一份：带子自己不报尺吋变化时·排版挖了照样补画）。 */
    let hostNode: HTMLElement | null = null;
    let strip: ReturnType<typeof createChapStrip> | null = null;
    let face: ReturnType<typeof createSkelFace> | null = null;
    let flow: ReturnType<typeof createDeskFlow> | null = null;
    let writes: ReturnType<typeof createDeskWrites> | null = null;
    let keys: ReturnType<typeof createDeskKeys> | null = null;
    let editSheet: ReturnType<typeof createDeskEditSheet> | null = null;
    let offChapter: (() => void) | null = null;
    let offStatus: (() => void) | null = null;
    /** 「盘上被别人改过就自己重画」那一层（`desk/deskLive.ts`）。 */
    let live: ReturnType<typeof createDeskLive> | null = null;

    let bar: DeskBar | null = null;
    let mode: FaceMode = 'beat';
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
    /** 本章正文上挂着的未收口批注数（台面那枚胶囊的文案·从段行求和·不多打一次请求）。 */
    let proseOpenNotes = 0;
    /** 正文待批注的浮窗（读数条上那枚钮点开·`desk/deskNoteSheet.ts`）。 */
    let noteSheet: ReturnType<typeof createNoteSheet> | null = null;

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

    /** 四面切换：页签选中态、`body[data-mode]`（旧样式按它排）、本机与地址栏都在 `desk/deskBar.ts`·这里只重画那一面。 */
    function setMode(next: FaceMode): void {
        bar?.setMode(next);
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
        bar?.setCurvePressed(on);
        if (on) {
            // 刚插回 DOM：先按现宽画一次，下一帧再按排版稳后的宽画一次（不相等也画·不让它停在旧宽上）。
            drawCurve();
            requestAnimationFrame(() => drawCurve());
        }
    }

    /** 带子内容宽＝带子框宽减左右内边距（与带底那条线 `--cvpad` 同一个量）。
     *  不拿 svg 自己的框当尺：它的框可能被上一次写进去的 `width` 属性拽住·越量越旧（两头各短一截那条）。 */
    function curveContentWidth(): number {
        if (curveBox === null) {
            return 0;
        }
        const cs = getComputedStyle(curveBox);
        const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        return Math.round(curveBox.getBoundingClientRect().width - pad);
    }

    function drawCurve(): void {
        if (curveSvg === null || ctx === null) {
            return;
        }
        const w = curveContentWidth();
        if (w < 240) {
            // 这一带被收着（正文／骨架面）或还没排好版：不画，宽度到位后由观察器补画
            return;
        }
        curveDrawnW = w;
        drawDeskCurve(curveSvg, {
            rows: beats,
            width: w,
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
            const w = curveContentWidth();
            if (w < 240 || Math.abs(w - curveDrawnW) < 1) {
                return;
            }
            drawCurve();
        });
        curveRo.observe(curveBox);
        if (hostNode !== null) {
            curveRo.observe(hostNode);
        }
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

    /** 跳转落点（「待处理批注」胶囊／J 键·剧情面卡上「正文 N 段 ›」）在 `desk/deskNoteJump.ts`：
     *  按当前面落对应的 item（正文面跳段行·骨架面跳骨架拍行·剧情面跳拍卡）。 */
    const noteJump = createNoteJump({
        ctx: () => ctx,
        mode: () => mode,
        chapter: () => chapter,
        openNotes: () => chapterOpenNotes,
        beats: () => beats,
        paras: () => paras,
        beatIdByPid: () => beatIdByPid,
        sel,
        skel: () => face,
        setMode: (next) => setMode(next),
        list: () => list,
    });

    /** 把这一屏的读数交给 bar 重画（胶囊文案、曲线钮显隐与 `body[data-curve]`）。 */
    function paintReadings(): void {
        bar?.setReadings({ curve, proseOpenNotes });
    }

    /** 别处改了批注账（在右栏删一条、在另一屏判一拍）：这一屏那枚「待处理总批注」胶囊跟着走·不重画整屏。 */
    function syncNoteCount(): void {
        void ctx?.store.loadAs('chapterstatus').then((slice) => {
            chapterOpenNotes = slice.rows.find((item) => item.chapter === chapter)?.openNotes ?? 0;
            paintReadings();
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
        // 这一本没章（清空内容重写·新书·章清单取不到）：章是空串·按章的端点只会回 404·一发也不打；不拦的话流程面会「取不到→重画→再取」一轮轮转下去（页面卡死那条的源头之一）。
        const noChapter = chapter === '';
        const status = await ctx.store.loadAs('chapterstatus', { force }).catch(() => null);
        const row = status?.rows.find((item) => item.chapter === chapter) ?? null;
        chapterOpenNotes = row?.openNotes ?? 0;
        hasBody = row?.files.body ?? false;
        strip?.render(status?.rows ?? [], chapter);
        const design = noChapter ? null : await ctx.store.loadAs('beats', { chapter, force }).catch(() => null);
        beats = design?.rows ?? [];
        designState = design?.designState ?? false;
        // 骨架面按需取（第三面才读骨架件·其他两面不多打一次）。
        if (mode === 'skel' && !noChapter) {
            await skelFace(ctx).load(force);
        }
        face?.setBeats(beats);
        const prose =
            hasBody && !noChapter ? await ctx.store.loadAs('prose', { chapter, force }).catch(() => null) : null;
        lastProse = prose;
        paras = prose?.rows ?? [];
        parasByPid = new Map(paras.map((item, index) => [item.paraId, { row: item, index }]));
        beatIdByPid = new Map(
            paras.filter((item) => item.beatId !== null).map((item) => [item.paraId, String(item.beatId)])
        );
        // 台面那枚胶囊的数＝本章段行上的未收口批注求和（切片里已经带着·不再另取一份）。
        proseOpenNotes = paras.reduce((sum, item) => sum + item.openNoteCount, 0);
        noteSheet?.refresh();
        // 选中不自动落：起页不给哪一拍盖朱印（旧台面 `D.sel`／`D.psel` 起页都是 -1）·点一下或按 ↑/↓ 才有落点。
        // 重取之后行可能变少·越界的序号清掉（不清就会盖到另一条上）。
        sel.clamp(beats.length, paras.length);
        paintList();
        paintReadings();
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
        if (chapter === '') {
            // 没章：四面都没东西可画·只摆一句引导（章轨上的「＋ 新章」是入口）·不进各面的自愈。
            list.innerHTML =
                `<div class="dempty ${guideCls}"><b>这一本还没有章。</b>` +
                '<span>先用上方章轨的「＋ 新章」把建章请求交给创作会话·章落了盘这一屏就有东西了。</span></div>';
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
            if (list !== null) {
                renderProseFace(list, paras, lastProse, chapter, beatIdByPid, sel.para(), hasBody);
            }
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

    /** A：给选中那一拍／那一段／骨架面选中那一行写批注（还没选中就用第一条·旧台面同口径）。 */
    function noteOnSelected(): void {
        if (writes === null) {
            return;
        }
        if (mode === 'skel') {
            writes.noteOnSkelBeat(face?.selKey() ?? '');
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

    /** 台面那枚胶囊（重画不会换掉它·给一份回叫省得拿旧节点）。 */
    function resolveBarNoteBtn(): HTMLElement | null {
        return bar?.noteButton() ?? null;
    }

    const panel: PanelModule = {
        id: 'desk',
        surface: 'content',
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
            'POST /api/prose/export',
            'POST /api/design/beat',
            'POST /api/design/dialogue',
            // 正文面那枚「待批注」钮开的那一窗（`desk/deskNoteSheet.ts`）就地管批注
            'POST /api/note/status',
            'POST /api/note/edit',
            'POST /api/note/delete',
            'POST /api/note/bind',
            'POST /api/note/reply',
        ],
        keymap: [
            { keys: '点卡／点行·↑ / ↓', action: '选中那一拍／那一段／那一行骨架拍（Esc 取消选中）' },
            { keys: 'Space', action: '翻选中那一拍／那一段的验收判定（骨架面不绑·选型走两步确认）' },
            {
                keys: 'A',
                action: '给选中那一拍／那一段／骨架面选中那一行写批注（重型表单·落点可改·段行上那枚「＋」已摘·只走这一条与划词）',
            },
            {
                keys: '划选卡上／行里的文字',
                action: '就地出批注浮框（剧情／骨架／正文三面·骨架面连候选级的立论与对比表也能划·流程面不做）',
            },
            {
                keys: 'P',
                action: '开／收「本章正文待处理批注」浮窗（就地翻状态／改正文／删／回方案·只正文面有这一钮）',
            },
            { keys: '1 / 2 / 3 / 4', action: '按页签序切面（创作流程／骨架／剧情／正文）' },
            { keys: 'C', action: '展开或收起张力曲线' },
            {
                keys: 'J',
                action: '下一处待处理批注（按当前面跳对应的 item：正文面跳段行·骨架面跳骨架拍行·剧情面跳拍卡·从选中那条起·循环）',
            },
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
            hostNode = host;
            bar = createDeskBar({
                initialCurve: curve,
                pickFace: (next) => {
                    mode = next;
                    void paintList();
                },
                toggleCurve: () => setCurve(!curve),
                openNoteSheet: () => noteSheet?.toggle(bar?.noteButton() ?? undefined, undefined, resolveBarNoteBtn),
            });
            mode = bar.mode();
            curveBox = document.createElement('div');
            curveBox.className = cv.band;
            curveBox.id = 'd-curvebox';
            curveBox.hidden = !curve;
            curveBox.innerHTML =
                `<div class="${cv.bandHead}">` +
                `<span class="${cv.key}"><i style="background:var(--amber)"></i>张力</span>` +
                `<span class="${cv.key}"><i style="background:var(--ok)"></i>已验收</span>` +
                `<span class="${cv.key}"><i style="background:var(--warn)"></i>待处理批注</span>` +
                `<span class="${cv.key}">点一个点跳到那一拍</span></div>` +
                '<svg id="d-svg" height="112" preserveAspectRatio="none" role="img" aria-label="本章张力曲线"></svg>';
            curveSvg = curveBox.querySelector<SVGSVGElement>('#d-svg');
            list = document.createElement('div');
            list.className = faceScroll;
            list.id = 'd-list';
            host.append(bar.node, list);
            // 曲线带：旧样式靠 `body[data-curve="off"] .dcurve{display:none}` 收（`ink.css:127`、`legacy-1.css:431`）；
            // 过渡期自家样式排在后面、`hidden` 会被拼排规则顶掉→这一版直接按开关决不相接（DOM 层面收放·不靠层叠）。
            if (curve) {
                host.insertBefore(curveBox, list);
            }
            watchCurveWidth();
            // 挂载这一帧排版还没稳（右栏、章轨、滚动条都在挨带子宽）·下一帧再按最终宽画一次。
            requestAnimationFrame(() => drawCurve());
            writes = createDeskWrites({
                ctx: () => ctx,
                chapter: () => chapter,
                list: () => list,
                reload: () => void reload(true),
            });
            noteSheet = createNoteSheet({
                ctx: () => ctx,
                chapter: () => chapter,
                onChanged: () => void syncNoteCount(),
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
                    jumpToProseOf: (beatId) => noteJump.toProseOf(beatId),
                    openEdit: (at) => editSheet?.open(at),
                    openNoteSheet: (btn, scope, resolve) => noteSheet?.toggle(btn, scope, resolve),
                    repaint: () => paintList(),
                });
            }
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
                nextOpenNote: () => void noteJump.next(),
                openNoteSheet: () => noteSheet?.toggle(undefined, undefined, resolveBarNoteBtn),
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
            // 盘上被别人改过（会话侧直写／编辑器保存／另一个标页写回）：这一屏自己重取重画（负责人 2026-11-28 报的
            // 「正文页开着、外部改了正文.json，得手动刷新才看得到」）。压成一笔：一次落盘会带好几条切片事件。
            // 手上有没落的字（改稿抽屉开着）就先让住，收笔后自己补刷一次（见 `deskLive` 的限制）。
            live?.dispose();
            live = createDeskLive({
                subscribe: (slice, listener) => context.store.subscribe(slice, listener),
                slices: ['prose', 'beats', 'notes', 'check', 'chapters', 'chapterstatus'],
                busy: () => editSheet?.isOpen() === true || inlineEditOpen(),
                refresh: () => void reload(true),
                notice: (message) => context.notify(message, 'warn'),
            });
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
            live?.dispose();
            live = null;
            keys?.detach();
            noteSheet?.destroy();
            noteSheet = null;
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
            bar = null;
            list = null;
            curveBox = null;
            curveSvg = null;
            hostNode = null;
            wired = false;
            ctx = null;
        },
    };

    return panel;
}
