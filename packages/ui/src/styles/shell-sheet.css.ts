/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**弹出面板（`.sheet`：尺寸把手、头、体、脚）**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 抽屉外壳全部 9 条（旧 `.sheet`／`.on`／`.wide`／`.rz`／`.sh`／`.sh .dt`／`.sh .dp`／`.sb`／`.sf`）
   已随 M5-4 换符号迁进 `design-system/sheet.css.ts`（按产物先后与 `ink-rail` 的纸墨浮层、
   `base.css` 的 `top:var(--topbar-h)` 合成一条）。状态短名 `on`／`wide` 在屏件里仍按字面量贴。 */
void atLegacy;
