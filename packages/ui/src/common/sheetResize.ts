/** 抽屉拖宽＝旧 `tools/web/80-selection-notes.js:198-208` 的 `makeResizable()`（`.rz` 那一握·宽夹在 min／max·落本机）。
 *  口径：位移要按整页 `zoom` 折算（旧 `zoomF()` 同一件事·新平台的缩放写在根元素的 `zoom` 上·见 `shell/displayCtl.ts:78`）；
 *        本机键＝`novel-platform:sheetw:<抽屉 id>`（旧 `ncp:sheetw:` 同一用途）。
 *  限制：样式只在逐字节件里（`.sheet .rz`＝`shell-legacy-2.css:29`），这里只写内联宽度·不加新规则。 */

/** 整页缩放因子（拿不到＝1）。 */
function pageZoom(): number {
    const raw = getComputedStyle(document.documentElement).zoom;
    const n = Number.parseFloat(raw);
    return Number.isFinite(n) && n > 0 ? n : 1;
}

export function makeResizable(handle: HTMLElement, sheet: HTMLElement, min: number, max: number): void {
    const clamp = (w: number): number => Math.max(min, Math.min(max, w));
    handle.addEventListener('mousedown', (event: MouseEvent) => {
        event.preventDefault();
        const start = event.clientX;
        const width0 = sheet.offsetWidth;
        const move = (eventMove: MouseEvent): void => {
            const w = clamp(width0 - (eventMove.clientX - start) / pageZoom());
            sheet.style.width = `${w}px`;
            try {
                window.localStorage.setItem(`novel-platform:sheetw:${sheet.id}`, String(w));
            } catch {
                // 存不进去只影响下次打开的宽度。
            }
        };
        const up = (): void => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    });
    try {
        const saved = Number(window.localStorage.getItem(`novel-platform:sheetw:${sheet.id}`));
        if (Number.isFinite(saved) && saved > 0) {
            sheet.style.width = `${clamp(saved)}px`;
        }
    } catch {
        // 本机读数读不出来就按样式里的默认宽。
    }
}
