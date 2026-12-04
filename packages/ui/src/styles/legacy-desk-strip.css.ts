/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**工作台：横向选章条、张力曲线带、本章待批小注**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- D 工作台：横向选章条＋曲线可展开＋一个合并大列表 ---------- */
atLegacy('.desk-head', {
    gap: '10px',
    padding: '8px 14px',
});
atLegacy('.chapstrip', {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
    overflowY: 'hidden',
    flex: '1',
    minWidth: '0',
    padding: '2px 0',
});
atLegacy('.cchip', {
    position: 'relative',
    flex: '0 0 auto',
    padding: '5px 11px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    background: 'var(--layer2)',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});
atLegacy('.cchip:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--line2)',
});
atLegacy('.cchip.none', {
    color: 'var(--ink3)',
});
atLegacy('.cchip.newchap', {
    color: 'var(--ink3)',
    border: '1px dashed var(--line2)',
});
atLegacy('.cchip.newchap:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--ink3)',
    background: 'transparent',
});
atLegacy('.cchip .ccnt', {
    display: 'inline-block',
    marginLeft: '6px',
    minWidth: '14px',
    padding: '0 4px',
    borderRadius: '99px',
    background: 'var(--warn)',
    color: '#1b1206',
    fontSize: '10px',
    fontFamily: 'var(--mono)',
});
/* 工作台：曲线是一条自己的带·不盖列表·列表在带下面自己滚 */
atLegacy('body[data-win="desk"] #body', {
    overflow: 'hidden',
});
atLegacy('.dtbar', {
    flex: '0 0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    rowGap: '6px',
    gap: '10px',
    alignItems: 'center',
    padding: '8px 14px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.dtbar .act.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.dtbar .act.ic', {
    width: '32px',
    height: '26px',
    padding: '0',
    borderColor: 'transparent',
    background: 'transparent',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
});
atLegacy('.dtbar .act.ic:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.dtbar .act.ic.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.dtbar .act.ic svg', {
    width: '17px',
    height: '17px',
    display: 'block',
});
/* 本章待处理批注：张力曲线那一行右侧的一行小注（无框无底无圆点·不跟图标钮争） */
atLegacy('.dtbar .dnote', {
    marginLeft: 'auto',
    flex: '0 0 auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    minHeight: '26px',
    padding: '0 2px',
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
    letterSpacing: '.02em',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
});
atLegacy('.dtbar .dnote b', {
    fontFamily: 'var(--mono)',
    fontWeight: '600',
    color: 'var(--warn)',
});
atLegacy('.dtbar .dnote .dnote-h', {
    opacity: '.72',
});
atLegacy('.dtbar .dnote:hover', {
    color: 'var(--ink2)',
});
