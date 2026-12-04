/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**书切换器与书库行（状态色条、圆点）**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- v2：书切换器 / 小对话框 / 列表尾部的「＋」行 ---------- */
atLegacy('.bkbtn', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    height: '30px',
    padding: '0 9px 0 5px',
    marginLeft: '12px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'border-color .2s,box-shadow .2s,background .2s',
});
atLegacy('.bkic', {
    flex: 'none',
    width: '20px',
    height: '20px',
    borderRadius: '6px',
    display: 'grid',
    placeItems: 'center',
    background: 'linear-gradient(150deg,var(--accent),var(--info))',
    color: 'var(--on)',
    fontSize: '11px',
    fontWeight: '600',
    lineHeight: '1',
    textShadow: '0 1px 1px rgba(0,0,0,.12)',
});
atLegacy('.bkbtn b', {
    fontWeight: '600',
    color: 'var(--ink)',
    maxWidth: '140px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.bkar', {
    flex: 'none',
    width: '13px',
    height: '13px',
    color: 'var(--ink3)',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.6',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    transition: 'color .2s,transform .2s',
});
atLegacy('.bkbtn:hover', {
    borderColor: 'var(--ink3)',
    boxShadow: '0 2px 10px rgba(42,37,31,.10)',
});
atLegacy('.bkbtn:hover .bkar', {
    color: 'var(--ink2)',
    transform: 'translateY(1px)',
});
atLegacy('#bkpop', {
    position: 'fixed',
    zIndex: '90',
    width: '302px',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '6px',
    boxShadow: '0 14px 40px rgba(42,37,31,.30)',
    padding: '6px',
    fontFamily: 'var(--sans)',
});
atLegacy('.bkpop-h', {
    fontSize: '10px',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    padding: '6px 8px 4px',
});
/* 书库行：颜色随书的状态走——左色条＋圆点＝「在写 / 新书 / 其它」 */
atLegacy('.bkrow', {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    padding: '8px 10px',
    border: '0',
    borderRadius: '6px',
    background: 'none',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--ink2)',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background .18s',
});
atLegacy('.bkrow:hover', {
    background: 'var(--wash)',
});
atLegacy('.bkdot', {
    flex: 'none',
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: 'var(--line2)',
    transition: 'background .18s,box-shadow .18s',
});
atLegacy('.bkrow.fresh .bkdot', {
    background: 'var(--warn)',
});
atLegacy('.bkrow.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.bkrow.on .bkdot', {
    background: 'var(--accent)',
    boxShadow: '0 0 0 3px var(--accent-soft)',
});
atLegacy('.bkrow b', {
    flex: '1',
    minWidth: '0',
    fontWeight: '600',
    color: 'var(--ink)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    textAlign: 'left',
});
atLegacy('.bkrow span', {
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.bkflag', {
    flex: 'none',
    fontStyle: 'normal',
    fontSize: '9.5px',
    lineHeight: '1.6',
    padding: '1px 6px',
    borderRadius: '999px',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
});
atLegacy('.bkflag.cur', {
    background: 'var(--accent)',
    color: '#fff',
});
atLegacy('.bkflag.new', {
    background: 'var(--warn)',
    color: '#fff',
});
