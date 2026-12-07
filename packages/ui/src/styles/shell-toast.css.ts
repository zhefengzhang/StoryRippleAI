/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**一条提示（`.toast`）**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

atLegacy(`.${hostClass.toast}`, {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    bottom: '44px',
    zIndex: '60',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    color: 'var(--ink)',
    borderRadius: 'var(--r2)',
    padding: '8px 16px',
    fontSize: 'var(--fs2)',
    display: 'none',
    maxWidth: '80vw',
});
atLegacy(`.${hostClass.toast}.on`, {
    display: 'block',
});
