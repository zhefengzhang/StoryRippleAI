/** 顶栏的高写回根元素 `--topbar-h`（令牌默认 66px 只在壳起来前兜底）。
 *  为什么量而不是写死：顶栏是内容撑高的（`legacy-1.css:39` 允许换行·窄屏与读数多少都会变高），
 *  而右侧抽屉（`.sheet`＝文档／资产卡／偏好三张）要从顶栏下面起——旧基线写死 `top:0`，
 *  抽屉的 `.sh`（标题＋页签＋✕）就被 `z-index:70` 的顶栏盖住按不到。
 *  用 `offsetHeight`（布局像素）而不是 `getBoundingClientRect`（视觉像素）：整页 zoom 不为 1 时两者不等。 */
export function watchTopBarHeight(): void {
    const top = document.querySelector<HTMLElement>('.top');
    if (top === null) {
        return;
    }
    const apply = (): void => {
        const height = top.offsetHeight;
        if (height > 0) {
            document.documentElement.style.setProperty('--topbar-h', `${height}px`);
        }
    };
    apply();
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(apply).observe(top);
    }
    window.addEventListener('resize', apply);
}
