/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**建章对话框**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`），规则顺序与原文完全一致、切点只落在
 *  原注释分区的边界上 → `legacy-unmigrated` 层内先后不变。挂 `legacy-unmigrated` 层的口径与过渡件身份见
 *  `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *
 *  **本件的规则已全部删除**（M5-4 清理·2026-12-05）：`.mkdlg.nchd`、`.nchd-l`、`.nchd .mk-in`、`.nchd-note`、
 *  `.nchd-to`（含 `>i`／`>b`）、`.nchd-out`（含 `>i`／`code`）、`.nchd-warn` 共 11 条——`nchd` 这一族在全仓
 *  **零产出者**（按挂法搜、全仓字符串、以及页面实测三道口径都是 0）。注意 `.mkdlg` 本身是活的
 *  （`common/mkDialog.ts`）·只是它不再带 `nchd` 这一型：建章对话框在新平台走 `desk/deskNewChapter` 那条流程，
 *  用的是另一套结构。
 *
 *  件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
