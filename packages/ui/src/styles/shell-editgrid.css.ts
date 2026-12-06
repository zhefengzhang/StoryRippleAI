/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**就地编辑栅格（`.editgrid`：textarea 与预览对照）**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 就地编辑栅格那一族（旧 `.editgrid` 及 `textarea`／`.pv` 及 `table`／`del`／`ins`·共 6 条）已随 M5-4
   换符号迁进 `design-system/editGrid.css.ts`（跨两个功能域共用：`desk/deskEditSheet.ts` 与
   `prefs/prefsSheet.ts`）·本件清空。`.pv` 本轮不换（调用侧挂的是字面量·两半一致就不会断）。 */
void atLegacy;
