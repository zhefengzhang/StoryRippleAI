/** 台面三面的「选中哪一条」与「跳转落点」＝把状态贴到 DOM 上（状态本身在台面那一侧）。
 *  使用时机：`deskPanel` 点卡／点行／键盘移动／跳转时调；`deskSkel` 的逐拍行与对比列也走同一套贴 class。
 *  口径：选中不整块重画（重画会丢掉滚动位置、还会把正在划的字清掉）——只按状态贴 class 与 `aria-current`；
 *        跳转落点闪一下就自己退（`.jump` 的动画跑完摘掉·高亮不留在屏上）；
 *        滚动按页面 `zoom` 折算（整页缩放走 `documentElement.style.zoom`·见 `shell/displayCtl.ts`），
 *        跳转类动作把目标顶到列表最上面，键盘移动只做「保证看得见」的最小滚动。 */

/** 一种可选中行的贴法：选择器＋选中 class＋行上的序号／标识（`data-*` 去掉前缀那一段）。 */
export interface RowSel {
    readonly selector: string;
    readonly cls: string;
    readonly dataKey: string;
}

/** 工作台那一屏的四面（`deskPanel` 的 `D.mode` 同一口径）。 */
export type DeskFace = 'flow' | 'skel' | 'beat' | 'prose';

/** 滚到看得见的位置：`none`＝不动（鼠标点到哪条就在哪条）·`nearest`＝只挪出界那一点·`top`＝顶到列表最上面。 */
export type Place = 'none' | 'nearest' | 'top';

/** 骨架面那一侧要给的选中接口（`createSkelFace` 回的就是这几个）。 */
export interface SkelSel {
    rowKeys(): readonly string[];
    selKey(): string;
    setSel(key: string): void;
    mark(host: HTMLElement): HTMLElement | null;
    clearSel(): void;
}

/** `createFaceSel` 的宿主：选中的行在哪一屏、屏里没有行时怎么重画、行数从哪来。 */
export interface FaceSelHost {
    mode(): DeskFace;
    list(): HTMLElement | null;
    repaint(): void;
    beatCount(): number;
    paraCount(): number;
    skel(): SkelSel | null;
    /** 选中那一拍变了（张力曲线跟着画）。 */
    onBeatChange(): void;
}

/** 三面各自的「选中哪一条」：序号在剧情／正文面，骨架拍号在骨架面。
 *  不整块重画：贴 class 与 `aria-current` 就够了（重画会丢滚动位置、还会清掉正在划的字）。 */
export interface FaceSel {
    beat(): number;
    para(): number;
    selectBeat(index: number, place?: Place, flash?: boolean): void;
    selectPara(index: number, place?: Place, flash?: boolean): void;
    /** 当前面里可选中的行数与选中行序（键位与跳转都读这两个数）。 */
    count(): number;
    index(): number;
    moveTo(index: number): void;
    clear(): void;
    /** 换章／重取：行不再是同一批行·越界的序号清掉。 */
    clamp(beatCount: number, paraCount: number): void;
    reset(): void;
}

export function createFaceSel(host: FaceSelHost): FaceSel {
    let beatIndex = -1;
    let paraIndex = -1;

    /** 把选中态贴到当前屏上；行不在屏上就先重画一次再贴。 */
    function markIn(sel: RowSel, key: number | string): HTMLElement | null {
        const box = host.list();
        if (box === null) {
            return null;
        }
        let row = markRow(box, sel, key);
        if (row === null) {
            host.repaint();
            row = host.list() === null ? null : markRow(host.list() as HTMLElement, sel, key);
        }
        return row;
    }

    function settle(which: RowSel, key: number | string, place: Place, flash: boolean): void {
        const box = host.list();
        const row = markIn(which, key);
        if (flash) {
            flashRow(row);
        }
        if (box !== null && place !== 'none') {
            scrollInto(box, row, place);
        }
    }

    function selectBeat(index: number, place: Place = 'nearest', flash: boolean = false): void {
        const count = host.beatCount();
        if (count === 0) {
            return;
        }
        beatIndex = Math.max(0, Math.min(count - 1, index));
        if (host.mode() === 'beat') {
            settle(beatRowSel, beatIndex, place, flash);
        }
        host.onBeatChange();
    }

    function selectPara(index: number, place: Place = 'nearest', flash: boolean = false): void {
        const count = host.paraCount();
        if (count === 0) {
            return;
        }
        paraIndex = Math.max(0, Math.min(count - 1, index));
        if (host.mode() === 'prose') {
            settle(paraRowSel, paraIndex, place, flash);
        }
    }

    function skelKeys(): readonly string[] {
        return host.skel()?.rowKeys() ?? [];
    }

    return {
        beat: () => beatIndex,
        para: () => paraIndex,
        selectBeat,
        selectPara,
        count(): number {
            const face = host.mode();
            if (face === 'beat') {
                return host.beatCount();
            }
            if (face === 'prose') {
                return host.paraCount();
            }
            return face === 'skel' ? skelKeys().length : 0;
        },
        index(): number {
            const face = host.mode();
            if (face === 'beat') {
                return beatIndex;
            }
            if (face === 'prose') {
                return paraIndex;
            }
            return face === 'skel' ? skelKeys().indexOf(host.skel()?.selKey() ?? '') : -1;
        },
        moveTo(index: number): void {
            const face = host.mode();
            if (face === 'beat') {
                selectBeat(index);
                return;
            }
            if (face === 'prose') {
                selectPara(index);
                return;
            }
            const side = host.skel();
            const key = skelKeys()[index];
            if (side === null || key === undefined) {
                return;
            }
            side.setSel(key);
            const box = host.list();
            const row = box === null ? null : side.mark(box);
            if (box !== null) {
                scrollInto(box, row, 'nearest');
            }
        },
        clear(): void {
            const face = host.mode();
            const box = host.list();
            if (face === 'beat') {
                beatIndex = -1;
                if (box !== null) {
                    clearRow(box, beatRowSel);
                }
                host.onBeatChange();
                return;
            }
            if (face === 'prose') {
                paraIndex = -1;
                if (box !== null) {
                    clearRow(box, paraRowSel);
                }
                return;
            }
            if (face === 'skel') {
                host.skel()?.clearSel();
                if (box !== null) {
                    host.skel()?.mark(box);
                }
            }
        },
        clamp(beatCount: number, paraCount: number): void {
            if (beatIndex >= beatCount) {
                beatIndex = -1;
            }
            if (paraIndex >= paraCount) {
                paraIndex = -1;
            }
        },
        reset(): void {
            beatIndex = -1;
            paraIndex = -1;
            host.skel()?.clearSel();
        },
    };
}

/** 剧情面的拍卡（序号）／正文面的段行（序号）／骨架面单看视图的逐拍行（骨架拍号）。 */
export const beatRowSel: RowSel = { selector: '.bitem[data-i]', cls: 'cur', dataKey: 'i' };
export const paraRowSel: RowSel = { selector: '.pv-row[data-pi]', cls: 'sel', dataKey: 'pi' };
export const skelBeatRowSel: RowSel = {
    selector: '.sbk2-beats > li[data-sbbeat]',
    cls: 'cur',
    dataKey: 'sbbeat',
};
/** 骨架面「逐拍剧情」那一栅的行（骨架拍号）。 */
export const skelFillRowSel: RowSel = { selector: '.bitem.fill[data-fillid]', cls: 'cur', dataKey: 'fillid' };

/** 整页缩放的倍数（`getBoundingClientRect` 给的是缩放后的视觉坐标·`scrollTop` 是元素自己的布局像素）。 */
function pageZoom(): number {
    const raw = window.getComputedStyle(document.documentElement).zoom;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) && value > 0 ? value : 1;
}

/** 把选中态贴到 `host` 里的行上：贴中的那一行回出来（屏上没有这一行＝回 null·调用侧决定要不要重画）。 */
export function markRow(host: HTMLElement, sel: RowSel, key: string | number): HTMLElement | null {
    const want = String(key);
    let hit: HTMLElement | null = null;
    for (const row of host.querySelectorAll<HTMLElement>(sel.selector)) {
        const on = want !== '' && String(row.dataset[sel.dataKey] ?? '') === want;
        row.classList.toggle(sel.cls, on);
        if (on) {
            row.setAttribute('aria-current', 'true');
            hit = row;
        } else {
            row.removeAttribute('aria-current');
        }
    }
    return hit;
}

/** 清掉这一类行上的选中态（换章／Esc）。 */
export function clearRow(host: HTMLElement, sel: RowSel): void {
    for (const row of host.querySelectorAll<HTMLElement>(sel.selector)) {
        row.classList.remove(sel.cls);
        row.removeAttribute('aria-current');
    }
}

/** 跳转落点：朱印框闪一下自己退（同一行连点两次也要重头闪，所以先摘后贴并强制一次布局）。 */
export function flashRow(row: HTMLElement | null): void {
    if (row === null) {
        return;
    }
    row.classList.remove('jump');
    void row.offsetWidth;
    row.classList.add('jump');
    row.addEventListener('animationend', () => row.classList.remove('jump'), { once: true });
}

/** 滚到看得见：`top`＝顶到列表最上面（跳转类动作），`nearest`＝只挪出界的那一点（键盘移动）。 */
export function scrollInto(host: HTMLElement, row: HTMLElement | null, place: 'nearest' | 'top'): void {
    if (row === null) {
        return;
    }
    const zoom = pageZoom();
    const box = host.getBoundingClientRect();
    const hit = row.getBoundingClientRect();
    if (place === 'top') {
        host.scrollTop += (hit.top - box.top) / zoom - 10;
        return;
    }
    if (hit.top < box.top) {
        host.scrollTop += (hit.top - box.top) / zoom - 2;
    } else if (hit.bottom > box.bottom) {
        host.scrollTop += (hit.bottom - box.bottom) / zoom + 2;
    }
}

/** 划词时不抢选中：整块重画会连选区一起清掉（旧台面同一判据）。 */
export function selectingText(): boolean {
    const sel = window.getSelection();
    return sel !== null && String(sel).trim() !== '';
}
