/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**上下文条、曲线画布、内联输入与一条 `.det .kv`**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

atLegacy('.ctxbar', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
});
/* `.curve canvas` 已删（`curve` 零产出者·页面上实测 0）。 */
atLegacy('.det .kv', {
    position: 'relative',
});
atLegacy('.inl', {
    display: 'block',
    width: '100%',
    margin: '2px 0',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    borderRadius: '4px',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    lineHeight: '1.6',
    padding: '4px 6px',
    resize: 'vertical',
});
