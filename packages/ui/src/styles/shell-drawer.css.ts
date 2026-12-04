/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**抽屉（`.det`）与台本行的四格（含 M0 撤掉 `!important` 那一条）**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* M0：去掉 `!important`。理由三条——① 全仓 `.det` 自身从不设 `height`，这条 `height:auto` 没有对手，`!important` 从来是空转；
   ② 层内 `!important` 的优先级是**反的**（先声明的层更强），留在 `legacy-old` 里会反过来压过新系统同选择器；
   ③ `.min` 类在新形态里还没有产出者（抽屉是 M3 才做）。去掉后值不变，层级语义变干净。 */
atLegacy('.det.min', {
    height: 'auto',
});
atLegacy('.det.min .rz', {
    display: 'none',
});
atLegacy('.det .dnav', {
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
    padding: '6px var(--s3)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
    flexWrap: 'wrap',
});
atLegacy('.det .dnav select', {
    maxWidth: '150px',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r2)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    padding: '3px 6px',
});
atLegacy('.det .db', {
    padding: 'var(--s3)',
    maxHeight: '56vh',
    overflow: 'auto',
});
atLegacy('.det .line', {
    borderLeft: '2px solid var(--info)',
    padding: '6px var(--s2)',
    marginBottom: 'var(--s2)',
    background: 'var(--layer2)',
});
atLegacy('.det .line b', {
    display: 'block',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.det .line span', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
/* 台本行：四格（说话人／说给谁／怎么说／台词）都是就地改的取值格 */
atLegacy('.det .line b .dlgval', {
    fontSize: 'inherit',
    color: 'inherit',
});
