/** 台面（工作台）＝旧平台那一屏：选章条＋三面页签＋曲线＋逐拍卡带／逐段列表（真源见 `deskBeats`／`deskProse`／`deskChaps`）。
 *  使用时机：顶栏「工作台」进来的默认屏（旧版默认面也是这一屏）。
 *  口径：三面不是三个面板，同一屏里的三种排法（旧 `D.mode`＝beat|prose|skel·`body[data-mode]` 跟着走）；
 *        读数走切片、写回走契约里的写回口（带 `rev`／`force`）；旧版还没迁的动作摆 disabled 或留到后面，不留假完成。 */
import type { ProseSlice, BeatRowView, ProseRowView, ApiRequestInputOf } from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createNoteForm } from '@ui/common/noteCreateForm';
import type { NoteFormHandle } from '@ui/common/noteCreateForm';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { beatFaceHtml, highlightProseRow, proseIndexOfBeat } from '@ui/desk/deskBeats';
import type { BeatFaceOpen } from '@ui/desk/deskBeats';
import { createChapStrip } from '@ui/desk/deskChaps';
import { drawDeskCurve } from '@ui/desk/deskCurve';
import { deskStateKey } from '@ui/desk/deskProse';
import { proseFaceHtml, proseFaceOf } from '@ui/desk/deskProse';
import { createDeskFlow } from '@ui/desk/deskFlow';
import { createSkelFace } from '@ui/desk/deskSkel';
import { localGet, localSet, urlFlag, urlParam } from '@ui/common/uiState';

type FaceMode = 'flow' | 'skel' | 'beat' | 'prose';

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
    let strip: ReturnType<typeof createChapStrip> | null = null;
    let face: ReturnType<typeof createSkelFace> | null = null;
    let flow: ReturnType<typeof createDeskFlow> | null = null;

    let mode: FaceMode = readMode();
    let curve = urlFlag('curve') ?? localGet(curveKey) === '1';
    let beats: readonly BeatRowView[] = [];
    let paras: readonly ProseRowView[] = [];
    let parasByPid = new Map<string, { row: ProseRowView; index: number }>();
    let beatIdByPid = new Map<string, string>();
    let selIndex = -1;
    let pselIndex = -1;
    let hasBody = false;
    let designState = false;
    let open: Record<string, BeatFaceOpen> = {};
    let chapter = '';
    let wired = false;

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
        drawDeskCurve(curveSvg, {
            rows: beats,
            selIndex,
            accepted: (row) => row.reviewState === 'ok' || row.reviewState === 'legacy',
            openNotes: (row) => row.openNoteCount,
            onPick: (index) => selectBeat(index, false),
        });
    }

    /** 选中某一拍（旧 `selBeat()`：保住滚动位置·曲线跟着画·按这一拍筛的批注跟着刷）。 */
    function selectBeat(index: number, quiet: boolean): void {
        if (beats.length === 0) {
            return;
        }
        selIndex = Math.max(0, Math.min(beats.length - 1, index));
        void paintList();
        if (curve) {
            drawCurve();
        }
        if (!quiet && list !== null) {
            const row = list.querySelector<HTMLElement>('.bitem.cur');
            if (row !== null) {
                const box = list.getBoundingClientRect();
                const hit = row.getBoundingClientRect();
                if (hit.top < box.top) {
                    list.scrollTop += hit.top - box.top - 2;
                } else if (hit.bottom > box.bottom) {
                    list.scrollTop += hit.bottom - box.bottom + 2;
                }
            }
        }
    }

    async function flipBeat(row: BeatRowView): Promise<void> {
        if (ctx === null) {
            return;
        }
        const st = row.reviewState;
        const next =
            st === 'ok' || st === 'legacy' ? (row.ownState !== null ? '' : 'no') : st === 'rejected' ? '' : 'ok';
        const body: ApiRequestInputOf<'POST /api/review'> = {
            chapter,
            kind: 'beat',
            ident: row.beatId,
            state: next,
            rev: row.entityHash,
        };
        await writeReview(body, `拍 ${row.beatId}`);
    }

    async function flipPara(row: ProseRowView): Promise<void> {
        if (ctx === null) {
            return;
        }
        const st = deskStateKey(row);
        const next = st === 'ok' ? (row.ownState !== null ? '' : 'no') : st === 'no' ? '' : 'ok';
        const body: ApiRequestInputOf<'POST /api/review'> = {
            chapter,
            kind: 'para',
            ident: row.paraId,
            state: next,
            rev: row.hash,
        };
        await writeReview(body, `¶${row.paraIndex}`);
    }

    async function writeReview(body: ApiRequestInputOf<'POST /api/review'>, label: string): Promise<void> {
        if (ctx === null) {
            return;
        }
        try {
            const out = await requestApi('POST /api/review', body);
            ctx.notify(
                `${label} → ${out.state === 'ok' ? '已验收' : out.state === 'no' ? '已驳回' : '已撤销判定'}`,
                'info'
            );
            await reload(true);
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx?.notify(message, level),
                forceRetry: () => void writeReview({ ...body, force: true }, label),
                reload: () => void reload(true),
                anchor: () => list,
            });
        }
    }

    function noteOnBeat(row: BeatRowView): void {
        if (ctx === null) {
            return;
        }
        const anchor = list?.querySelector<HTMLElement>(`.bitem[data-bid="${row.beatId}"] .synv`) ?? null;
        openNoteForm(anchor, { target: 'beat', where: row.beatId, quote: `拍 ${row.beatId} ${row.title}` });
    }

    function noteOnPara(row: ProseRowView): void {
        if (ctx === null) {
            return;
        }
        const anchor = list?.querySelector<HTMLElement>(`.pv-row[data-pid="${row.paraId}"] .pv-tx`) ?? null;
        openNoteForm(anchor, { target: 'para', where: row.paraId, quote: row.text.slice(0, 120) });
    }

    let form: NoteFormHandle | null = null;

    function openNoteForm(
        anchor: HTMLElement | null,
        at: { target: 'beat' | 'para'; where: string; quote: string }
    ): void {
        if (ctx === null) {
            return;
        }
        const bound = ctx;
        form?.node.remove();
        const box = createNoteForm(async (draft) => {
            try {
                const slice = await bound.store.loadAs('notes', { chapter, force: true });
                await requestApi('POST /api/note', {
                    chapter,
                    target: draft.target,
                    quote: draft.quote,
                    comment: draft.comment,
                    prefix: draft.prefix,
                    suffix: draft.suffix,
                    beatId: draft.beatId,
                    sceneId: draft.sceneId,
                    path: draft.path,
                    pid: draft.pid,
                    paraId: draft.paraId,
                    rev: slice.rev,
                });
                bound.notify('批注已落下·在右边那栁能看到', 'info');
                box.node.remove();
                form = null;
                await reload(true);
                return true;
            } catch (error) {
                bound.notify(error instanceof Error ? error.message : String(error), 'error');
                return false;
            }
        });
        form = box;
        box.setTarget(at.target, at.where);
        box.setQuote(at.quote, '', '');
        const host = anchor?.closest('.bitem, .pv-row') ?? list;
        host?.append(box.node);
        box.focus();
    }

    /** 台本 / 正文两段的展开（旧 `D.open[beatId]`）：台词已在切片里·不再按需取。 */
    function toggleFold(beatId: string, key: 'dlg' | 'prose'): void {
        const cur = open[beatId] ?? {};
        open = { ...open, [beatId]: { ...cur, [key]: !cur[key] } };
        paintList();
    }

    function wireList(): void {
        if (list === null || wired) {
            return;
        }
        wired = true;
        list.addEventListener('click', (event) => {
            const target = event.target as HTMLElement;
            const beatIndex = attrIndex(target, '[data-bacc]', 'bacc');
            if (beatIndex >= 0 && beats[beatIndex] !== undefined) {
                selectBeat(beatIndex, true);
                void flipBeat(beats[beatIndex]);
                return;
            }
            const paraIndex = attrIndex(target, '[data-pacc]', 'pacc');
            if (paraIndex >= 0 && paras[paraIndex] !== undefined) {
                pselIndex = paraIndex;
                void flipPara(paras[paraIndex]);
                return;
            }
            const fold = target.closest<HTMLElement>('[data-fold]');
            if (fold !== null) {
                const card = fold.closest<HTMLElement>('.bitem');
                if (card !== null) {
                    const key = fold.dataset.fold === 'dlg' ? 'dlg' : 'prose';
                    toggleFold(card.dataset.bid ?? '', key);
                }
                return;
            }
            const jump = target.closest<HTMLElement>('[data-jb]');
            if (jump !== null) {
                const bid = jump.dataset.jb ?? '';
                const at = beats.findIndex((row) => row.beatId === bid);
                if (at >= 0) {
                    setMode('beat');
                    window.setTimeout(() => selectBeat(at, false), 30);
                }
                return;
            }
            if (mode === 'skel' && face !== null && face.click(target)) {
                paintList();
                return;
            }
            const bnote = attrIndex(target, '[data-bnote]', 'bnote');
            if (bnote >= 0 && beats[bnote] !== undefined) {
                selectBeat(bnote, true);
                noteOnBeat(beats[bnote]);
                return;
            }
            const jp = target.closest<HTMLElement>('[data-jp]');
            if (jp !== null) {
                jumpToProseOf(String(jp.dataset['jp'] ?? ''));
                return;
            }
            const pnote = attrIndex(target, '[data-pnote]', 'pnote');
            if (pnote >= 0 && paras[pnote] !== undefined) {
                noteOnPara(paras[pnote]);
                return;
            }
            if (target.closest('[data-goto-mode]') !== null) {
                setMode('beat');
                return;
            }
            const bed = attrIndex(target, '[data-bed]', 'bed');
            if (bed >= 0 && beats[bed] !== undefined) {
                ctx?.notify(
                    '改梗概要接旧平台的就地编辑（S7 的四张抽屉同批接）·这一版先用剧情面的详情钮（E 键）',
                    'info'
                );
                return;
            }
            const pedit = attrIndex(target, '[data-pedit]', 'pedit');
            if (pedit >= 0 && paras[pedit] !== undefined) {
                ctx?.notify('改正文段的抽屉在 S7 接（旧 `#pedit` 改稿抽屉）·这一版可用正文面的「改正文」', 'info');
                return;
            }
        });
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

    /** 剧情面卡上那枚「正文 N 段 ›」＝换到正文面、选中这一拍的第一段并滚进视口（旧版在卡里内嵌正文·m11298 改成跳转）。 */
    function jumpToProseOf(beatId: string): void {
        pselIndex = proseIndexOfBeat(paras, beatId);
        setMode('prose');
        paintList();
        highlightProseRow(list, pselIndex);
    }

    function attrIndex(target: HTMLElement, selector: string, dataKey: string): number {
        const hit = target.closest<HTMLElement>(selector);
        if (hit === null) {
            return -1;
        }
        const raw = Number(hit.dataset[dataKey]);
        return Number.isNaN(raw) ? -1 : raw;
    }

    function paintBar(): void {
        // 旧样式按 `body[data-curve]` 收放曲线带（`ink.css:127`、`legacy-1.css:431`）·每次画页签都重申一遍。
        document.body.dataset.curve = curve ? 'on' : 'off';
        const btn = document.getElementById('d-note');
        if (btn !== null) {
            const count = chapterOpenNotes;
            btn.innerHTML = count ? `待处理批注 <b>${count}</b>` : '无待处理批注';
            btn.classList.toggle('zero', !count);
            btn.setAttribute('title', `本章待处理批注 ${count} 条（点这里跳到本章排序最前的待批注拍）`);
        }
        for (const btn of document.querySelectorAll<HTMLElement>('.dseg-b')) {
            const on = btn.dataset.mode === mode;
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-pressed', String(on));
        }
        const curveBtn = document.getElementById('d-curve');
        if (curveBtn !== null) {
            curveBtn.style.display = mode === 'beat' ? '' : 'none';
        }
    }

    let chapterOpenNotes = 0;

    async function reload(force: boolean): Promise<void> {
        if (ctx === null) {
            return;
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
        if (selIndex >= beats.length) {
            selIndex = -1;
        }
        if (selIndex < 0) {
            const first = beats.findIndex((item) => item.openNoteCount > 0);
            selIndex = first >= 0 ? first : beats.length > 0 ? 0 : -1;
        }
        paintList();
        paintBar();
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
                selIndex: pselIndex,
                hasBody,
            });
            return;
        }
        list.innerHTML = beatFaceHtml({
            rows: beats,
            selIndex,
            open,
            parasByPid,
            hasBody,
            designState,
            chapter,
        });
    }

    /** 正文面要的是整片（含章级统计）·这里留一份最近取到的。 */
    let lastProse: ProseSlice | null = null;

    const panel: PanelModule = {
        id: 'desk',
        title: '工作台',
        group: 'create',
        desc: '逐拍卡带与逐段列表（审查主屏）',
        slices: [],
        writes: ['POST /api/review', 'POST /api/note', 'POST /api/skeleton', 'POST /api/sessreq', 'POST /api/flowstep'],
        keymap: [
            { keys: 'Space', action: '翻选中那一拍／那一段的验收判定' },
            { keys: '1 / 2 / 3 / 4', action: '按页签序切面（创作流程／骨架／剧情／正文）' },
            { keys: 'Space / E（流程面的行焦点）', action: '翻这一条事务的状态／改这一条的证据' },
            { keys: 'C', action: '展开或收起张力曲线' },
            { keys: 'J', action: '跳到本章排序最前的待批注拍' },
            { keys: '↑ / ↓', action: '在卡带里上下选拍' },
        ],
        headClass: 'desk-head',
        renderHead: (head) => {
            const box = document.createElement('div');
            strip = createChapStrip(box, {
                pick: (name) => ctx?.chapter.set(name),
                newChapter: () =>
                    ctx?.notify(
                        '建章走「会话请求」屏（`?w=sessreq`）·旧版那一套发请求进会话的出口在插件侧半（P5）',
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
            wireBar();
            wireList();
            void reload(true);
        },
        unmount: () => {
            form?.node.remove();
            form = null;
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
            const at = beats.findIndex((row) => row.openNoteCount > 0);
            if (at >= 0) {
                setMode('beat');
                window.setTimeout(() => selectBeat(at, false), 30);
            } else {
                ctx?.notify('本章没有待处理批注', 'info');
            }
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
