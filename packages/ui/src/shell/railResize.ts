/** 右栏（AI 会话）栏宽＝旧 `99b-layer.js` 那一条「拖这一栏的左边缘」（样式早留在 `styles/legacy-1.css:125-129`
 *  的 `.ar-rz`／`body.ar-resizing`，迁移时只造了把手没接线＝hover 有提示、拖不动·负责人 2026-11-29 报的那条）。
 *  使用时机：壳装配（`ui.ts`）在 `createAiRail` 之后 `wireRailWidthDrag()` 一次——把手是右栏自己造的 `#ar-rz`；
 *            开局（或换偏好）要接回上次拖过的宽，调 `applySavedRailWidth()`；顶栏「恢复默认」调 `clearSavedRailWidth()`。
 *  口径：栏宽只有一处真值＝根元素的 `--railw`（`legacy-1.css:91-94` 与 `legacy-2.css:17-18` 那四条 `.wrap` 网格都吃它），
 *        拖完写内联值就盖过样式表里按视口宽的 `clamp()` 默认；本机键＝`novel-platform:railw`。
 *  限制：没拖过就不写内联值——样式表里那三档 `@media` 默认照旧生效（开局宽与旧侧一致·`ui:diff` 的基线不动）；
 *        拖过之后按视口宽封顶（窄屏不许把正文挤没·上限与样式表那三档的最大值同排），窗口改宽了自己回弹；
 *        位移直接就是布局像素（页面缩放交给浏览器·不再有 `zoom` 折算层）。 */
import { localGet, localSet } from '@ui/common/uiState';
import { wireResizeHandle } from '@ui/spatial/resizeHandle';
import { railWidthVar } from '@ui/design-system/railWidth.css';
import { draggingClass as railDraggingClass } from '@ui/shell/railDrag.css';
import { hostId } from '@ui/shell/scaffold';

const railwKey = 'novel-platform:railw';

/** 拖宽的下限（再窄栏里的芯片与输入框就读不动了）。 */
const railwMin = 240;

/** 样式表里那三档 `@media` 的最大值（`legacy-1.css:5`／`:13`／`:14`／`:17`）——拖过的宽按视口档封顶。 */
function railwCap(): number {
    const w = window.innerWidth;
    if (w <= 620) {
        return 260;
    }
    if (w <= 860) {
        return 300;
    }
    if (w <= 1180) {
        return 380;
    }
    return 420;
}

/** 本机存的那一笔拖宽（没存过／存坏了＝0·0 表示「照样式表的默认」）。 */
function savedRailWidth(): number {
    const n = Number(localGet(railwKey));
    return Number.isFinite(n) && n >= railwMin ? n : 0;
}

/** 把某一笔栏宽落到根元素（0＝摘掉内联值·回样式表那三档 `@media` 默认）。 */
function writeRailWidth(width: number): void {
    const root = document.documentElement;
    if (width <= 0) {
        root.style.removeProperty(railWidthVar);
        return;
    }
    root.style.setProperty(railWidthVar, `${Math.round(width)}px`);
}

/** 接回上次拖过的宽（开局一次·窗口改宽时也走这一条·按视口档封顶后回弹）。 */
export function applySavedRailWidth(): void {
    const saved = savedRailWidth();
    if (saved === 0) {
        return;
    }
    writeRailWidth(Math.min(saved, railwCap()));
}

/** 恢复默认：本机那笔与内联值一起摘（顶栏「恢复默认」那一档）。 */
export function clearSavedRailWidth(): void {
    localSet(railwKey, '');
    writeRailWidth(0);
}

/** 挂把手：`#ar-rz` 在右栏挂载之后才存在·拿不到就什么都不做（不报错·把手本来就不在这一屏）。
 *  拖动骨架在 `spatial/resizeHandle.ts`；这一份只留「右栏宽」这一件事：真值写 `--railw`、上限随视口档。 */
export function wireRailWidthDrag(): void {
    const grip = document.getElementById('ar-rz');
    if (grip === null) {
        return;
    }
    applySavedRailWidth();
    let dragged = 0;
    wireResizeHandle(grip, {
        min: railwMin,
        // 上限随视口档变（窄屏不许把正文挤没）。
        max: () => railwCap(),
        // 把手在栏的左边缘：往左拖＝栏变宽（与旧侧同一方向）。
        direction: -1,
        draggingClass: railDraggingClass,
        cursor: 'col-resize',
        start: () => {
            const rail = document.getElementById(hostId.rail);
            const width = rail?.offsetWidth ?? savedRailWidth();
            dragged = width;
            return width;
        },
        apply: (width) => {
            dragged = width;
            writeRailWidth(width);
        },
        commit: () => {
            // `commit` 拿到的就是最后一次 `apply` 的值；`dragged` 只是留个读数给调试。
            void dragged;
            localSet(railwKey, String(Math.round(dragged)));
        },
    });
    // 双击把手＝回默认（不用去顶栏那一档·旧侧同一手势）。
    grip.addEventListener('dblclick', () => {
        clearSavedRailWidth();
    });
    // 窗口改宽／改窄：拖过的宽按新视口档封顶或放回（没拖过就不掺·让 `@media` 自己走）。
    window.addEventListener('resize', () => {
        if (savedRailWidth() !== 0) {
            applySavedRailWidth();
        }
    });
}
