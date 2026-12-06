/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**外部改动落到实体时的闪烁提示，与卡头、键位提示**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
/* 本件的规则已全部清空（M5-4 换符号）：卡头一族与 `livehit` 因零产出者当死样式删掉；
   键位提示迁进 `design-system/kbd.css.ts`；读数行迁进 `desk/deskFlow.css.ts`；
   创作流程面那一族（`.flowcols`／`.trow`／`.trow .tk`／`.trow .tk em`）迁进 `desk/deskFlow.css.ts`。
   样板函数与 import 随之退出（已清空件的统一写法）。

   件暂时留空作占位：等 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */

/* `.livehit`（含 keyframes `liveflash`）已删：全仓零产出者、页面实测 0——外部改动落到某一格的闪现现在没接。 */
/* 旧外壳的卡头一族（`.card .h`／`.card .id`／`.card .h b`／`.card .syn`）已删：`card` 零产出者
   （资产卡现在在 `assets/assetsView.css.ts` 里写定）。 */
/* 流程面底部那一行读数（旧 `.keys` 本体）已随 M5-4 换符号迁进 `desk/deskFlow.css.ts`（`keys`）：
   产出者只有 `desk/deskFlow.ts`。字号不在这里——旧侧由后面的大组合与 `fontScale` 的标尺接管·
   屏件里引的是同一个标尺。 */
/* 键位提示（旧 `.kbd`）已随 M5-4 换符号迁进 `design-system/kbd.css.ts`。 */
/* 创作流程面那一族（旧 `.flowcols`／`.trow`／`.trow .tk`／`.trow .tk em`）已随 M5-4 换符号迁进
   `desk/deskFlow.css.ts`：产出者只有 `desk/deskFlow.ts`（含三处拿 `.trow[data-tid]` 做 409 锚的
   `querySelector`·同步换成符号）。本体与 `base.css` 那条 `body[data-win=desk][data-mode=flow]` 的覆盖
   按生效值合成一份·`.tk`／`.tk em` 的字号取 12px（`--fs-meta`·不是本体的 `--fs2`／11px）。 */
/* 流程列那一族（旧 `.fcol`／`.fcol h4`／`.fcol h4 em`）已随 M5-4 换符号迁进 `desk/deskFlow.css.ts`：
   产出者只有 `desk/deskFlow.ts`。`h4` 的字号不在本件（是 `legacy-skel-fine-print.css.ts` 那条大组合给的
   12px·现场 computed 证实）·屏件里按生效值写。 */
/* 事务行那一族（`.trow`／`.trow .tk`／`.trow .tk em`）同上·已迁进 `desk/deskFlow.css.ts`。 */
/* 旧阅读／正文面的工具条一族（`.readbar` 及 `input`、`.vbtn` 及 `.on`、`.prose`、`.proselist`、`.vwrap`）已删：
   代码与页面两侧都零命中——新平台的正文面在 `body/prosePanel.ts`、阅读屏在 `read/`·用的是另一套类名。 */
