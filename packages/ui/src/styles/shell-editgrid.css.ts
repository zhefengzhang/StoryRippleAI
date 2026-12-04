/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**就地编辑栅格（`.editgrid`：textarea 与预览对照）**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.editgrid', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
    gap: 'var(--s3)',
    padding: 'var(--s3) var(--s4)',
    flex: '1',
    minHeight: '0',
});
atLegacy('.editgrid textarea', {
    width: '100%',
    height: '100%',
    minHeight: '0',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r2)',
    padding: '10px',
    font: 'inherit',
    fontSize: 'var(--fs3)',
    lineHeight: '1.8',
    resize: 'none',
});
atLegacy('.editgrid .pv', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    padding: '10px',
    overflow: 'auto',
    fontSize: 'var(--fs3)',
    lineHeight: '1.8',
    color: 'var(--ink2)',
    whiteSpace: 'normal',
});
atLegacy('.editgrid .pv table', {
    width: '100%',
    tableLayout: 'auto',
});
atLegacy('.editgrid .pv del', {
    color: '#e05a4e',
});
atLegacy('.editgrid .pv ins', {
    color: '#8fe3b4',
    textDecoration: 'none',
    background: '#274434',
});
