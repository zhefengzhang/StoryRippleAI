/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**骨架评审台：候选卡、详情、动作与状态**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *  **本件的规则已全部迁出**（M5-4 desk 换符号：结构族与详情族进 `desk/deskSkel.css.ts`、详情容器与逐拍族进
 *  `desk/deskSkelRows.css.ts`；零产出者的死规则就地删）·件暂时留空作占位·等 M5-5 `legacy-unmigrated` 归零时
 *  与其余过渡件一起从 barrel 退出。所以这里不再需要 `atLegacy` 样板。 */

/* ---------- 骨架评审台 ---------- */
/* 骨架评审台的结构族（`.sbk2`／`.sbk2-h`／`.sbk2-switch`／`.sbk2-body`）已迁进
   `desk/deskSkel.css.ts`（`components` 层·M5-4 换符号）：屏件里按**生效值**写——本件的
   `max-width:1000px`、标题 15px/10px、`238px minmax(0,1fr)` 都被 `legacy-skel-fine-print` 在后面的
   那组（1780px、17px/11px、单列＋≥1700px 才分两列）压过，从来不是最终值。 */
/* `.sbk2-list`／`.sbk2-c` 一族已删（零产出者）：旧版那一列候选卡（带 `.tt`／`.mt`／`.spark` 子段）在新平台
   换成了 `.sbk2-card`／`.sbk2-t`／`.sbk2-beats` 那一套（`desk/deskSkelView.ts` 里挂）。 */
/* 详情容器与逐拍族（`.oid`／`.spark`／`.sbk2-d`／`.sbk2-dh` 及其 `>h4`／`.met`／`.pk`）已迁进
   `desk/deskSkelRows.css.ts`（`components` 层·M5-4 换符号）：屏件按生效值写——`legacy-skel-fine-print` 在后面
   改过的标题 19px／统计 11.5px／「你选的」11px 才是最终值，本件的 15px／10.5px／10px 从来没赢过。 */
/* 详情族（`.sbk2-angle`／`.sbk2-facts`／`.sbk2-f` 及其 `>i`／`>span`／`.sbk2-terms`／`.sbk2-tens`）已迁进
   `desk/deskSkel.css.ts`：本件里那几个字号与颜色（12.5px／11.5px／10px／`--ink2`）在 `legacy-unmigrated` 层里
   被排在后面的 `legacy-skel-fine-print` 压着（14px／13.5px／11px／`--ink`），从来不是最终值·屏件按生效值写。 */
/* 逐拍列表与动作行（`.sbk2-beats` 族、`.tq` 三组旧声明、`.sbk2-nobeat`／`.sbk2-acts`／`.sbk2-done`／
   `.sbk2-confirm` 族）已迁进 `desk/deskSkelRows.css.ts` 与 `desk/deskSkel.css.ts`。
   本件的 `.tq`（inline-flex／4px 小圆点）是最靠前那一组，被 `legacy-skel-table` 里后两组压过·
   最终生效的是「一条 34px 墨轨」（屏件按它写）；这里三组都不留。 */
