/** 资产窗的虚拟画布＝旧 `tools/web/30-assets.js:88-137` 的对应件：卡片网格（`.vwrap` › `.vgrid` › `.acard`）
 *  与列表（`.scroll` › `.vrow` ＋ `.spacer`）都只画屏上那几十张，上下留高走容器 padding／spacer。
 *  列数与排距只量一次定住（`AV.COLS`／`AV.PITCH`）：每次滚动都重量会把亚像素误差当成变化，
 *  于是每帧重画→顶部那行位置闪；「上次画到哪」的键（`AV.WK`）也一样，换筛选／换视图时必须清掉，
 *  否则新容器是空壳而键没变，画出来一片空白（旧 `99b-layer.js:33-40` 踩过的坑）。
 *  限制：卡片高度按旧 ink 层的读数（`99b-layer.js:29` 把 `AV.CARDH` 从 118 改成 94·卡底路径行不显示）。 */
import type { AssetIndexRow } from '@contracts';
import * as aview from './assetsView.css';

export type AssetView = 'card' | 'list';

const cardHeight = 94;
const rowHeight = 34;
const gap = 12;
const minCardWidth = 268;

/** 卡面与行面的 DOM（旧 `assetCardHtml`／`assetRowHtml`＋`opsHtml('asset', …)`）。 */
function cardNode(row: AssetIndexRow): HTMLElement {
    const card = document.createElement('div');
    card.className = aview.card;
    card.dataset.apath = row.path;
    card.dataset.area = row.area;
    card.style.height = `${cardHeight}px`;
    card.append(
        Object.assign(document.createElement('div'), { className: 't', textContent: row.title }),
        Object.assign(document.createElement('div'), { className: 's', textContent: `${row.lib} · ${row.area}` }),
        Object.assign(document.createElement('div'), { className: 'm', textContent: row.path })
    );
    card.append(opsNode(row));
    return card;
}

function rowNode(row: AssetIndexRow): HTMLElement {
    const line = document.createElement('div');
    line.className = aview.row;
    line.dataset.apath = row.path;
    line.style.height = `${rowHeight}px`;
    const name = Object.assign(document.createElement('span'), { className: 'nm' });
    name.append(document.createTextNode(`${row.title} `));
    name.append(
        Object.assign(document.createElement('span'), { className: 'chip', textContent: `${row.lib}·${row.area}` })
    );
    line.append(name, opsNode(row));
    return line;
}

/** 悬停才出的两个动作（旧 `opsHtml`：✎ 就地改／🗑 删除·`.ops` 的透明度由 `shell-legacy-1.css` 管）。 */
function opsNode(row: AssetIndexRow): HTMLElement {
    const ops = Object.assign(document.createElement('span'), { className: 'ops' });
    const edit = document.createElement('button');
    edit.className = 'act';
    edit.type = 'button';
    edit.dataset.edit = 'asset';
    edit.dataset.path = row.path;
    edit.dataset.key = row.path;
    edit.dataset.area = row.area;
    edit.title = '就地改';
    edit.textContent = '✎';
    const del = document.createElement('button');
    del.className = 'act dan';
    del.type = 'button';
    del.dataset.delop = 'asset';
    del.dataset.path = row.path;
    del.dataset.key = row.path;
    del.dataset.area = row.area;
    del.title = '删除（二次确认）';
    del.textContent = '🗑';
    ops.append(edit, del);
    return ops;
}

export interface AssetGrid {
    /** 按容器当前的滚动位置画一屏（窗口没变就直接返回·不重建 DOM）。 */
    paint(items: readonly AssetIndexRow[]): void;
    /** 换视图／换筛选／重取：清掉「上次画到哪」与量到的列数排距。 */
    reset(): void;
    /** 上一次画出来的现场读数（旧 `#agridinfo` 那一格）。 */
    info(): string;
}

/** 挂进 `#alist` 的虚拟画布。`viewOf` 每次画时现取（卡片／列表共用同一个容器）。 */
export function createAssetGrid(box: HTMLElement, viewOf: () => AssetView): AssetGrid {
    let cols = 0;
    let pitch = 0;
    let measureKey = '';
    let windowKey = '';
    let infoText = '网格';

    function paintCard(items: readonly AssetIndexRow[], forcedCols: number, forcedPitch: number): void {
        const vh = box.clientHeight || 430;
        // 容器自己的 padding-top 也算在滚动内容里·不减去就会整排偏位
        const padTop = parseFloat(getComputedStyle(box).paddingTop) || 0;
        const y = Math.max(0, box.scrollTop - padTop);
        // 列数**每帧按容器现宽算**，不缓存。
        // 以前是「第一次量出来就记住（cols）」，而挂载那一瞬容器还没定宽（右栏宽是 clamp 出来的），
        // 记下的那个值会一直用下去——实测同一屏三种运行分别得到 cols=4/3/2，像素差 0.13%。
        // 容器宽度一变列数就该变，缓存它只会把「首帧的临时值」固化成长期状态。
        const colsUsed =
            forcedCols > 0 ? forcedCols : Math.max(1, Math.floor((box.clientWidth - 32 + gap) / (minCardWidth + gap)));
        const rowH = forcedPitch > 0 ? forcedPitch : pitch > 0 ? pitch : cardHeight + gap;
        const first = Math.max(0, Math.floor(y / rowH) - 2);
        const rows = Math.ceil(vh / rowH) + 4;
        const from = first * colsUsed;
        const to = Math.min(items.length, (first + rows) * colsUsed);
        const topPad = first * rowH;
        const botPad = Math.max(0, Math.ceil(items.length / colsUsed) * rowH - (first + rows) * rowH);
        const key = `c|${from}|${to}|${items.length}|${colsUsed}|${rowH}`;
        if (windowKey === key) {
            return;
        }
        windowKey = key;
        const grid = Object.assign(document.createElement('div'), { className: aview.grid });
        grid.style.paddingTop = `${topPad}px`;
        grid.style.paddingBottom = `${botPad}px`;
        for (const item of items.slice(from, to)) {
            grid.append(cardNode(item));
        }
        box.replaceChildren(grid);
        // 列数与排距只量一次定住
        const measureKeyNow = `card:${box.clientWidth}x${box.clientHeight}`;
        if (measureKey !== measureKeyNow) {
            measureKey = measureKeyNow;
            const rects = Array.from(grid.children, (node) => (node as HTMLElement).getBoundingClientRect());
            if (rects.length > 0) {
                const top0 = Math.round(rects[0]?.top ?? 0);
                const measuredCols = rects.filter((r) => Math.abs(r.top - top0) < 2).length || colsUsed;
                const second = rects.find((r) => Math.round(r.top) > top0 + 2);
                const measuredPitch = second === undefined ? rowH : Math.round(second.top - top0);
                if (measuredCols !== colsUsed || Math.abs(measuredPitch - rowH) > 2) {
                    cols = measuredCols;
                    pitch = measuredPitch;
                    paintCard(items, measuredCols, measuredPitch);
                    return;
                }
            }
        }
        infoText = `cols=${cols > 0 ? cols : colsUsed} · 排距 ${rowH}px · 在架 ${to - from}/${items.length} · 容器 ${box.clientWidth}×${vh}`;
    }

    function paintList(items: readonly AssetIndexRow[]): void {
        const vh = box.clientHeight || 430;
        const padTop = parseFloat(getComputedStyle(box).paddingTop) || 0;
        const from = Math.max(0, Math.floor((box.scrollTop - padTop) / rowHeight) - 4);
        const to = Math.min(items.length, from + Math.ceil(vh / rowHeight) + 8);
        const key = `l|${from}|${to}|${items.length}`;
        if (windowKey === key) {
            return;
        }
        windowKey = key;
        const top = Object.assign(document.createElement('div'), { className: 'spacer' });
        top.style.height = `${from * rowHeight}px`;
        const bottom = Object.assign(document.createElement('div'), { className: 'spacer' });
        bottom.style.height = `${(items.length - to) * rowHeight}px`;
        const nodes: Node[] = [top];
        for (const item of items.slice(from, to)) {
            nodes.push(rowNode(item));
        }
        nodes.push(bottom);
        box.replaceChildren(...nodes);
        infoText = `行高 ${rowHeight}px · 在架 ${to - from}/${items.length}`;
    }

    return {
        paint(items) {
            if (viewOf() === 'card') {
                paintCard(items, 0, 0);
                return;
            }
            paintList(items);
        },
        reset() {
            cols = 0;
            pitch = 0;
            measureKey = '';
            windowKey = '';
        },
        info() {
            return infoText;
        },
    };
}
