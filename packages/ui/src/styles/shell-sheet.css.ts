/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**弹出面板（`.sheet`：尺寸把手、头、体、脚）**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.sheet', {
    position: 'fixed',
    top: '0',
    bottom: '0',
    right: '0',
    width: 'min(720px,56vw)',
    background: 'var(--layer)',
    borderLeft: '1px solid var(--line2)',
    boxShadow: '-18px 0 60px rgba(0,0,0,.45)',
    zIndex: '45',
    display: 'none',
    flexDirection: 'column',
    minHeight: '0',
});
atLegacy('.sheet.on', {
    display: 'flex',
});
atLegacy('.sheet.wide', {
    width: 'min(860px,62vw)',
});
atLegacy('.sheet .rz', {
    position: 'absolute',
    left: '-4px',
    top: '0',
    bottom: '0',
    width: '8px',
    cursor: 'col-resize',
});
atLegacy('.sheet .sh', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    padding: 'var(--s3) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    flexWrap: 'wrap',
});
atLegacy('.sheet .sh .dt', {
    fontSize: 'var(--fs4)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.sheet .sh .dp', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.sheet .sb', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
});
atLegacy('.sheet .sf', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    padding: 'var(--s3) var(--s4)',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer2)',
    flexWrap: 'wrap',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
