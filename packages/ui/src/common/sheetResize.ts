/** 抽屉拖宽＝旧 `tools/web/80-selection-notes.js:198-208` 的 `makeResizable()`（`.rz` 那一握·宽夹在 min／max·落本机）。
 *  口径：位移直接就是布局像素——页面缩放交给浏览器（Ctrl±）后不再有 `zoom` 折算层；
 *        本机键＝`novel-platform:sheetw:<抽屉 id>`（旧 `ncp:sheetw:` 同一用途）。
 *  限制：样式只在逐字节件里（`.sheet .rz`＝`shell-legacy-2.css:29`），这里只写内联宽度·不加新规则。
 *
 *  拖动骨架（`mousedown` → `document` 上挂 `mousemove`／`mouseup` → 夹 min/max → 写出去 → 落盘）
 *  已收进 `spatial/resizeHandle.ts`；这一份只留「抽屉宽」这一件事的接线与落盘。
 */
import { localGet, localSet } from '@ui/common/uiState';
import { wireResizeHandle } from '@ui/spatial/resizeHandle';

export function makeResizable(handle: HTMLElement, sheet: HTMLElement, min: number, max: number): void {
    const key = `novel-platform:sheetw:${sheet.id}`;
    const clamp = (w: number): number => Math.max(min, Math.min(max, w));
    const saved = Number(localGet(key));
    if (Number.isFinite(saved) && saved > 0) {
        sheet.style.width = `${clamp(saved)}px`;
    }
    wireResizeHandle(handle, {
        min,
        max,
        // 把手在抽屉左边缘：往左拖＝变宽。
        direction: -1,
        start: () => sheet.offsetWidth,
        apply: (width) => {
            sheet.style.width = `${width}px`;
        },
        commit: (width) => {
            localSet(key, String(width));
        },
    });
}
