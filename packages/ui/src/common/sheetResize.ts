/** 抽屉拖宽＝旧 `tools/web/80-selection-notes.js:198-208` 的 `makeResizable()`（`.rz` 那一握·宽夹在 min／max·落本机）。
 *  口径：位移直接就是布局像素——页面缩放交给浏览器（Ctrl±）后不再有 `zoom` 折算层；
 *        本机键＝`novel-platform:sheetw:<抽屉 id>`（旧 `ncp:sheetw:` 同一用途）。
 *  限制：样式只在逐字节件里（`.sheet .rz`＝`shell-legacy-2.css:29`），这里只写内联宽度·不加新规则。 */
import { localGet, localSet } from '@ui/common/uiState';

export function makeResizable(handle: HTMLElement, sheet: HTMLElement, min: number, max: number): void {
    const clamp = (w: number): number => Math.max(min, Math.min(max, w));
    const key = `novel-platform:sheetw:${sheet.id}`;
    handle.addEventListener('mousedown', (event: MouseEvent) => {
        event.preventDefault();
        const start = event.clientX;
        const width0 = sheet.offsetWidth;
        const move = (eventMove: MouseEvent): void => {
            const w = clamp(width0 - (eventMove.clientX - start));
            sheet.style.width = `${w}px`;
            localSet(key, String(w));
        };
        const up = (): void => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    });
    const saved = Number(localGet(key));
    if (Number.isFinite(saved) && saved > 0) {
        sheet.style.width = `${clamp(saved)}px`;
    }
}
