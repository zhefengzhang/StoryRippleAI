/** 旧外壳基础 CSS（旧平台 `tools/platform_page.py` 里的样式串）拆成的两件之一——逐字节移植。
 *  这一段＝外壳的窄档自适应（几处 `@media`）。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-unmigrated` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */

/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**抽屉里的取值格（说话人／说给谁／怎么说／台词）与梗概字号乘子**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
/* 旧抽屉里的「取值格」（`.det .line .dlgval` 及 `:hover`、`.det .line .dlgpen` 及 `:hover`）与
   详情面板梗概格（`.det .kv-syn>span`、`.kv-syn .inl`）已全部删除：把抽屉真正打开后这些子结构
   命中为 0（代码口径也零产出者）——台词的改字与梗概字号乘子现在在屏件里按哈希类写。
   `atLegacy` 样板与 import 随之退出（已清空件的统一写法）。

   件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
/* 旧抽屉里的「取值格」（`.det .line .dlgval` 及 `:hover`、`.det .line .dlgpen`）已删：把抽屉真正打开后这些
   子结构命中为 0（代码口径也零产出者）——台词的改字现在在 `desk/deskEditSheet.ts` 里、用另一套类名。 */
/* `.det .line:hover .dlgpen` 同族一并删（上面那条取值格已删·`dlgpen` 零产出者）。 */
/* 详情面板梗概那一格（`.det .kv-syn>span` 与 `.kv-syn .inl`）已删：抽屉打开状态下实测 `.kv-syn` 命中 0、
   代码也零产出者——梗概字号乘子现在在屏件里按哈希类写。 */
