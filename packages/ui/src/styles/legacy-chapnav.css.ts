/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**左栏与网格行：九步图例不占位、待批注只在选章条**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* ---------- B 左栏：九步图例不再占位（本章读数按负责人意见不做） ---------- */
/* body 的网格行：让 .wrap 吃剩余高度、状态条按内容高。
   生成件写的是 auto auto 1fr auto——.wrap 自动、状态条吃 1fr；内容短的窗口（无正文的阅读页）
   会把这 1fr 全给状态条，屏幕上长出一条 190px 高的空底栏。 */
atLegacy('body', {
    gridTemplateRows: 'auto minmax(0,1fr) auto',
});
atLegacy(`.${hostClass.wrap}`, {
    gridTemplateColumns: '186px minmax(0,1fr)',
});
atLegacy(`.${hostClass.nav}`, {
    padding: '10px 8px',
});
/* `.nav .grp` 已删：旧侧栏分组在导航里是 `display:none`·而 `grp` 零产出者、页面上实测命中 0。 */
atLegacy(`.${hostClass.nav} .chap`, {
    padding: '4px 6px',
    fontSize: 'var(--fs2)',
});
atLegacy(`.${hostClass.nav} .chap .${hostClass.stage}`, {
    fontSize: '10px',
});
/* 待处理批注只在选章条上显示·左栅章表不再重复一遍 */
atLegacy(`.${hostClass.nav} .chap .cnt`, {
    display: 'none',
});
