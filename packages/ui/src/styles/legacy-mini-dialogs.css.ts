/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小对话框（新章／新拍／新段）与骨架面的视图切换、待创建拍行**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
/* 本件的规则已全部清空（M5-4 换符号）：小对话框一族迁进 `design-system/mkDialog.css.ts`·
   待创建拍与骨架面那一栏迁进 `desk/deskSkel.css.ts`·卡与状态迁进 `desk/deskBeats.css.ts`·
   零产出者的几条（`.mkdlg.wide`、`.mkdlg textarea.mk-in`、`.fill-fix`、`.fill-lb`、`.bi-wait`）已删。
   样板函数与 import 随之退出（已清空件的统一写法）。

   件暂时留空作占位：等 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */

/* 小对话框：新章／新拍／新段共用 */
/* 小对话框那一族（旧 `.mkmask`／`.mkdlg` 及 `h3`／`.mk-sub`／`.mk-in` 及 `:focus`／`.mk-acts`·共 7 条）
   已随 M5-4 换符号迁进 `design-system/mkDialog.css.ts`（共用微件·按已裁定归属进设计系统）：
   产出者只有 `common/mkDialog.ts`。字号两条（`h3`／`.mk-in`）在屏件里引同一个标尺·
   `fontScale.css.ts` 里相应条目同步摘掉。下面两条零挂点（`.mkdlg.wide` 与 `.mkdlg textarea.mk-in`·
   `mkDialog.ts` 只建 `input`、不带 `wide`）按口径不搬死样式、留在本件等接上产出者时一起换。 */
/* `.mk-in:focus` 与 `.mk-acts` 同上、已迁进 `design-system/mkDialog.css.ts`。 */
/* 待创建拍那一行（旧 `.dfill-h` 及 `b`／`span`／`.act`）与骨架面顶部那一栏（旧 `.skbar` 及 `>span`）、
   逐拍那一栅的包裹层（旧 `.skfill`）已随 M5-4 换符号迁进 `desk/deskSkel.css.ts`（共七条·同一刀搬完）：
   产出者全在 `desk/`（`deskSkelView.fillFaceHtml`／`skBarHtml`、`deskSkel.ts` 的包裹层与 `closest`、
   `deskNoteJump.ts` 里的定位选择器）。
 * 注：`.dfill-h .act` 压的是共用类 `.act`（不换）·屏件里用「符号＋共用类字面量」接着写；
   `b`／`span` 的字号本来被 `fontScale` 压成 `--fs-body`／`--fs-meta`（与本体同值）·屏件里直接引标尺。 */
/* 卡的排版与状态（旧 `.bitem.fill` 及 `:hover`／`.done`／`.done:hover`）已随 M5-4 换符号迁进
   `desk/deskBeats.css.ts`（`beatCard`＋`fillCard`）。本件剩下的 `.bitem.fill .bi-*` 那组（卡内结构）
   归下一刀。 */
/* 骨架面顶部那一栏（旧 `.skbar` 及 `>span`）与包裹层 `.skfill` 同上·已迁进 `desk/deskSkel.css.ts`。 */
/* 待创建拍行上那几条（旧 `.bitem.fill .bi-acts .bi-ai` 及 `svg`、`.bitem.fill .bi-ti`、
   `.bitem.fill .bi-h .bi-acts`）已补回 `desk/deskBeats.css.ts`：`.bitem` 换符号后本件这几条
   按字面量写、在页面上命不中（实测旧 `.bitem.fill`=0）·属于换符号时漏改的引用。 */
/* 卡内动作排与引用钮那一闭环（旧 `.bitem.fill .bi-h .bi-acts`、其中 `.act`、`.bitem .bi-acts .bi-ai`
   及 `svg`、`.bitem.fill .bi-syn` 及 `.synv`、`.bitem.fill.done .bi-ti`、`.bi-land`）已随 M5-4 换符号
   整体迁进 `desk/deskBeats.css.ts`：必须一起搬·因为 `.bi-acts .act`（2 个类）与 `.bi-ai`（3 个类）
   靠特异性互相压·只搬其中一层到 `components` 层就会改变胜负（实测：AI 钮被压成 28px）。
   旧注释也说明这一点：「AI 钮要装得下图标＋两个字·上游 .bi-acts .act 是 28px 方钮口径·会把 AI 顶到框外」。 */
/* `.bi-wait`（等待项中性态）已删：零产出者、页面实测 0。 */
/* `.mkdlg.wide` 与 `.mkdlg textarea.mk-in` 也已删：两条零挂点的死规则（`common/mkDialog.ts` 只建
   单行 `input`、不带 `wide`·全仓零产出者、页面实测 0）。`mkDialog` 本体已迁进
   `design-system/mkDialog.css.ts`·将来真要宽版／多行草稿位时在屏件里重写（值在 git 历史里）。
   由 `ci:arch` 的失效引用闸门证实并拓出。 */
/* 旧「补位修正」块（`.fill-fix` 及 `b`／`span`）与 `.fill-lb` 已删：零产出者、页面实测 0。 */
