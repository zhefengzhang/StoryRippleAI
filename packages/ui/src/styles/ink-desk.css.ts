/** 旧平台「纸墨」层（手写件·令牌与纸面·逐字节搬进来）——这一段装的是**工作台留白、台本段的斜体与主题色淡底、曲线下方暖墨面与选中拍**。
 *  由 `ink.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* ---------- 工作台：留白是结构 ---------- */
/* 卡内结构那一族（旧 `.bi-h`／`.bi-id`／`.bi-ti`／`.bi-syn`／`.bi-time`／`.bi-fold` 及 `b`／`span`／`:hover`／
   `span[data-fold="dlg"]`、`.bi-dl`／`.bi-who` 及 `.did`／`.dv.spk`／`.dv.to`／`.man`／`.bi-say`）已随 M5-4
   换符号迁进 `desk/deskBeats.css.ts`：屏件按四份过渡件叠完的最末生效值写（不是某一份的原样）。 */
/* `.bi-prose .para .tx` 已删（`bi-prose` 零产出者）。 */
/* 曲线带外壳（旧 `.dcurve` 的 var／背景与内边距、`body[data-curve="off"] .dcurve` 显隐、`.dcurve::after`
   下边缘）已随 M5-4 迁进 `desk/deskCurve.css.ts`：本族同名五条散在 5 份过渡件互压·屏件按现场 computed
   合成一份（`tmp/m5/dcurve-probe.json`）。本件至此清空（`.dscroll` 在 `legacy-fine-print.css.ts`）·
   文件按口径留着不删·下面一行只为保住 import 不报未使用。 */
void atLegacy;
/* `.dcurve::after` 同上、已迁进 `desk/deskCurve.css.ts`（生效值是 `ink-desk` 那份：amber／opacity .85）。 */
/* 曲线族剩下的几条（`.cv-pt` 及三档状态、`.cv-badge`／`.cv-blab`／`.cv-grid`／`.cv-batch`／`.cv-lab`／
   `.cv-key`）同上、已迁进 `desk/deskCurve.css.ts`。 */
/* `.dtbar` 的 `padding:10px 26px` 已删：换符号后旧字面量不再命中（屏件 `desk/deskBar.css.ts` 按生效值写
   `5px 14px`——本件那一条在层内被后面的 `desk.css` 压过、从来没落到过台面上）。 */
/* 选章条胶囊一族（旧 `.cchip` 及 `:hover`／`.cdot`／四个章态小点／`.on`）已随 M5-4 换符号迁进
   `desk/deskChaps.css.ts`：屏件按叠完的最终生效值写（小点尺寸取 `desk.css` 在后头压过的 5px／marginRight 6px·
   不是本件的 6px／7px）。 */
/* `.cchip .ccnt` 已删（`ccnt` 零产出者、页面实测 0）。 */
