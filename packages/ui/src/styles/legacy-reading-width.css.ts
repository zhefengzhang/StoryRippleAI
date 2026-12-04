/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**阅读宽度：正文类铺满所在行、左右空余等量**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 阅读宽度：正文类铺满所在行，左右空余等量（行的内边距就是空余） ----------
   阅读宽度不用 ch 单位：ch 是「0」字形宽，中文一个字约 2ch，62ch 实际只有 31 字一行，
   而且它只截不涨——窗口再宽也停在同一个字数上，行数与块高就成了常数的函数。
   生成件里的同类上限（platform.css 的 .para .tx 84ch、.md p 84ch）在这一层一并放开；
   原型定稿后回写 tools/platform_page.py 的 CSS 常量。 */
atLegacy('.md p,.para .tx', {
    maxWidth: 'none',
});
