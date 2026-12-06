/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**会话绑定控件：顶栏绑定钮、会话 chip、批注框里的绑定行**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
/* 本件的规则已全部迁完（M6-2·B 段）：`.schip`／`.nbind` 迁进 `common/sessBind.css.ts`·
   `.sess` 那一族早因零挂点删掉。
   样板函数与 import 随之退出（已清空件的统一写法）。

   件暂时留空作占位：等旧层收完时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */

/* 会话绑定（批注交给哪个会话处理）：顶栏绑定控件·会话 chip·批注框里的绑定行 */
/* `.sess` 已删（零挂点的死规则）：旧顶栏「会话绑定」控件的外层容器·那一族（`.sessbtn` 及 `.ic`／
   `.lab`／`.nm`／`.rl` 等）早已整族退出·会话绑定现在在右栏 `shell/railSettings.ts` 里按符号画。
   双重证据：按挂法搜无产 `.sess` 类的地方（`'sess'` 只出现在面板 id 里）·含展开右栏的实测均 0。
   注：`.schip`／`.nbind` 没删·它们在划选批注浮层（`common/selectionNotePop.ts`）里有挂法·
   默认屏上实测 0 只是因为浮层没起——实测 0 不等于死。 */
/* 旧顶栏的「会话绑定」钮一族已删（`.sessbtn` 及 `.ic`／`.lab`／`.nm`／`.rl`／`.on`／`.on .ic`／`.need`／
   `.need .lab`／`.need .ic`）：按挂法搜（现在也扫 `apps/` 与 `templates/`）与页面实测都是 0。
   `.needbind` 与 `.noteadd .nbind` 同族也删（`needbind`／`noteadd` 零产出者）。保留 `.schip` 与 `.nbind`：
   本轮没逐个核过它们的产出者，不动。 */
/* `.schip`（含 `.none` 态）与 `.nbind`（含 `.lab` 子孙）已随 M6-2·B 段迁进
   `common/sessBind.css.ts`（`sessChip`／`bindRow`）：单一归属·只在 本 件、挂点只在
   `common/selectionNotePop.ts`（划选批注浮层里「绑定到哪个会话」那一行）。
   `.lab` 仍是字面量（木件里用「符号＋字面量」写子孙选择器）。 */
/* `.schip.me` 已删：`schip` 容器在划选批注浮层里有挂法（`selectionNotePop.ts` 产 `schip none`）·
   但 `me` 这一态全仓零挂法（按挂法搜与页面实测都是 0）·不会有人把芯片标成「自己」。 */
