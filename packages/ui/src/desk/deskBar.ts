/** 台面那条 `.dtbar`＝四面页签＋张力曲线钮＋去阅读钮＋「待处理批注」胶囊（类名照旧平台：
 *  `.dtbar` > `.dseg` > `.dseg-b[data-mode]`、`#d-curve`、`#d-toread`、`#d-note`）。
 *  使用时机：`desk/deskPanel.ts` 挂载时建一份、把 `node` 挂进屏里；读数变了调 `setReadings()` 重画。
 *  分工：这一件只管「画这一条 bar」与「哪一面被选中」的显示态——不取数、不写数据件、不重画屏里内容：
 *        本章待处理批注数由台面取到后传进来；换面之后重取与重画那一面交回 `pickFace`；
 *        曲线开关的状态也在台面（它翻完把读数 `setReadings` 回来·钮的按下态另走 `setCurvePressed`）。
 *  口径：页签序＝负责人 2026-11-22 定的那一排（创作流程｜骨架｜剧情｜正文）；开局停哪一面＝`?face=` 优先
 *        （旧写法 `?w=flow` 也算·并进工作台后旧深链照旧能用）→ 本机记的 → 默认「剧情」；
 *        旧样式按 `body[data-mode]`／`body[data-curve]` 排（`ink.css:127`、`legacy-1.css:431`）·这两个写入点在本件；
 *        曲线钮的按下态（`.on`）只有点过才贴（旧版开局不贴·别在重画里补·补了像素就变）。 */
import { localGet, localSet, urlParam } from '@ui/common/uiState';
import { bar, note, seg, segBtn } from '@ui/desk/deskBar.css';
import type { DeskFace } from '@ui/desk/deskSelect';

/** 页签序（`locate` 也按它认面名）。 */
export const faceOrder: readonly DeskFace[] = ['flow', 'skel', 'beat', 'prose'];

const modeWords: Record<DeskFace, string> = { flow: '创作流程', skel: '骨架', beat: '剧情', prose: '正文' };
const modeTips: Record<DeskFace, string> = {
    flow: '看这一章的十一歩流程与没归零的事务（旧平台的「创作流程」窗·已并进工作台）',
    skel: '看这一章的骨架：候选、选型留痕、逐拍设计',
    beat: '按拍审剧情（设计件·梗概·台本）',
    prose: '按段审正文（锚拍·验收·批注）',
};

/** 开局停哪一面记本机（与旧台面同一个键）。 */
const modeKey = 'novel-platform:face';

/** 重画这一条 bar 要的读数（都由台面取好传进来）。 */
export interface DeskBarReadings {
    /** 张力曲线开关（决定钮的显隐与 `body[data-curve]`）。 */
    curve: boolean;
    /** 本章正文上挂着的未收口批注数（那一枚胶囊的文案·负责人 2026-11-29 定：胶囊只报这个数）。 */
    proseOpenNotes: number;
}

export interface DeskBarDeps {
    /** 开局曲线开着与否（只用来贴 `body[data-curve]`·状态本身归台面）。 */
    readonly initialCurve: boolean;
    /** 点了另一面：本件已把选中态／本机／地址栏／`body[data-mode]` 写好·调用侧只管重取与重画那一面。 */
    pickFace(face: DeskFace): void;
    /** 张力曲线钮按下去＝交回台面翻开关。 */
    toggleCurve(): void;
    /** 胶囊那点＝开／收「本章正文待处理批注」窗（`desk/deskNoteSheet.ts`·J 键才是跳下一处）。 */
    openNoteSheet(): void;
}

export interface DeskBar {
    readonly node: HTMLElement;
    /** 当前哪一面。 */
    mode(): DeskFace;
    /** 那枚「本章正文待处理批注」胶囊（浮窗摆在它下面·`desk/deskNoteSheet.ts`）。 */
    noteButton(): HTMLElement | null;
    /** 换一面：写本机与地址栏、贴 `body[data-mode]`、重画页签，再交回 `pickFace`。 */
    setMode(next: DeskFace): void;
    /** 这一排页签认不认这个面名（深链 `?face=`／右栏「定位」用它把守）。 */
    knows(face: string): boolean;
    /** 按传入的读数重画（胶囊文案、曲线钮显隐、`body[data-curve]`）。 */
    setReadings(next: DeskBarReadings): void;
    /** 曲线钮的按下态（旧版只有点过才贴·这里照旧不在重画里补）。 */
    setCurvePressed(on: boolean): void;
}

/** 开局停哪一面＝`?face=` 优先（旧写法 `?w=flow` 也算）→ 本机记的 → 默认「剧情」（旧台面同一判序）。 */
function readMode(): DeskFace {
    const fromUrl = urlParam('face') !== '' ? urlParam('face') : urlParam('w') === 'flow' ? 'flow' : '';
    const want = fromUrl !== '' ? fromUrl : localGet(modeKey);
    return (faceOrder as readonly string[]).includes(want) ? (want as DeskFace) : 'beat';
}

export function createDeskBar(deps: DeskBarDeps): DeskBar {
    let mode: DeskFace = readMode();
    const node = document.createElement('div');
    node.className = bar;
    node.innerHTML =
        `<div class="${seg}" role="group" aria-label="审查面">` +
        faceOrder
            .map(
                (key) =>
                    `<button class="${segBtn}${key === mode ? ' on' : ''}" data-mode="${key}" type="button" aria-pressed="${key === mode}" ` +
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
        `<button class="${note} zero" id="d-note" type="button"></button>`;
    const curveBtn = node.querySelector<HTMLElement>('#d-curve');
    const noteBtn = node.querySelector<HTMLElement>('#d-note');

    /** 重画页签的选中态（点面签与换面都走这一条）。 */
    function paintTabs(): void {
        for (const one of node.querySelectorAll<HTMLElement>(`.${segBtn}`)) {
            const on = one.dataset['mode'] === mode;
            one.classList.toggle('on', on);
            one.setAttribute('aria-pressed', String(on));
        }
    }

    function setMode(next: DeskFace): void {
        mode = next;
        localSet(modeKey, next);
        const url = new URL(window.location.href);
        url.searchParams.set('face', next);
        window.history.replaceState(null, '', url);
        document.body.dataset.mode = next;
        paintTabs();
        deps.pickFace(next);
    }

    function setReadings(next: DeskBarReadings): void {
        // 旧样式按 `body[data-curve]` 收放曲线带（`ink.css:127`、`legacy-1.css:431`）·每次重画都重申一遍。
        document.body.dataset.curve = next.curve ? 'on' : 'off';
        if (noteBtn !== null) {
            // 只一枚胶囊、报的是本章正文上的未收口批注（负责人 2026-11-29 定：全书那一枚删掉·读数条上那一枚也删）。
            noteBtn.innerHTML = next.proseOpenNotes
                ? `本章正文待处理批注 <b>${next.proseOpenNotes}</b>`
                : '本章正文无待处理批注';
            noteBtn.classList.toggle('zero', !next.proseOpenNotes);
            noteBtn.setAttribute(
                'title',
                `本章正文上挂着的待处理批注 ${next.proseOpenNotes} 条：点这里开／收这一窗（就地翻状态／改正文／删／回方案·P 键同这一钮·J 键才是逐段跳落点）`
            );
        }
        if (curveBtn !== null) {
            curveBtn.style.display = mode === 'beat' ? '' : 'none';
        }
    }

    // 监听只挂在自己那几枚钮上（屏拆掉就跟着没了·不挂 `document`）。
    // 注意查询用的是符号类名：换符号后 DOM 上不再有 `dseg-b` 这个字面量，
    // 按旧类名查询会查到空集合、监听静默挂不上（页签点了没反应·2026-12-05 实测）。
    for (const btn of node.querySelectorAll<HTMLElement>(`.${segBtn}`)) {
        btn.addEventListener('click', () => {
            const key = btn.dataset['mode'] as DeskFace | undefined;
            if (key !== undefined && faceOrder.includes(key)) {
                setMode(key);
            }
        });
    }
    curveBtn?.addEventListener('click', () => {
        deps.toggleCurve();
    });
    node.querySelector<HTMLElement>('#d-toread')?.addEventListener('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('w', 'read');
        window.history.replaceState(null, '', url);
        window.location.reload();
    });
    noteBtn?.addEventListener('click', () => {
        deps.openNoteSheet();
    });
    document.body.dataset.mode = mode;
    document.body.dataset.curve = deps.initialCurve ? 'on' : 'off';

    return {
        node,
        mode: () => mode,
        noteButton: () => noteBtn,
        setMode,
        knows: (face: string): boolean => (faceOrder as readonly string[]).includes(face),
        setReadings,
        setCurvePressed(on: boolean): void {
            curveBtn?.classList.toggle('on', on);
        },
    };
}
