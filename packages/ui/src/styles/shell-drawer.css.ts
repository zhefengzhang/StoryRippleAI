/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**抽屉（`.det`）与台本行的四格（含 M0 撤掉 `!important` 那一条）**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 旧抽屉的「最小化」与内部结构（`.det.min`、`.det.min .rz`、`.det .dnav` 及 `select`、`.det .db`）已删：
   代码与页面两侧都零命中——实测把抽屉打开后（`.det`／`.sheet` 各命中 1）里面并没有 `.db`／`.dnav`／`.min`
   这些子结构；新平台的抽屉在 `desk/deskEditSheet.ts`·不做最小化、也没有导航行。 */
atLegacy(`.${hostClass.detail} .line`, {
    borderLeft: '2px solid var(--info)',
    padding: '6px var(--s2)',
    marginBottom: 'var(--s2)',
    background: 'var(--layer2)',
});
atLegacy(`.${hostClass.detail} .line b`, {
    display: 'block',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy(`.${hostClass.detail} .line span`, {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
/* 台本行里那一格取值（`.det .line b .dlgval`）同族已删（`dlgval` 零产出者·抽屉打开状态下实测 0）。 */
