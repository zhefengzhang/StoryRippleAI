/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小字债收尾：键盘提示／品牌行／原型徽标抬到 12px**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 小字债：键盘提示／品牌行／原型徽标抬到 12px（生成件里是 10–11px，定稿后回写 platform.css） */
atLegacy('.kbd', {
    fontSize: '12px',
});
atLegacy('.brand span', {
    fontSize: '12px',
});
atLegacy('#proto-badge', {
    fontSize: '12px',
});
atLegacy('.dtbar-hint', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
});
atLegacy('.dcurve', {
    flex: '0 0 auto',
    position: 'relative',
    zIndex: '1',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    padding: '6px var(--cvpad, 12px) 2px',
    overflow: 'hidden',
});
atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});
atLegacy('.dscroll', {
    flex: '1 1 auto',
    minHeight: '0',
    overflow: 'auto',
    position: 'relative',
    zIndex: '0',
    background: 'var(--bg)',
});
atLegacy('.dcurve-h', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
    marginBottom: '4px',
});
atLegacy('#d-svg', {
    width: '100%',
    display: 'block',
    cursor: 'crosshair',
});
atLegacy('.cv-grid', {
    stroke: '#242e39',
    strokeWidth: '1',
});
atLegacy('.cv-batch', {
    stroke: '#33404e',
    strokeWidth: '1',
    strokeDasharray: '3 3',
});
atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--accent)',
    strokeWidth: '2',
});
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});
atLegacy('.cv-wash-a', {
    stopColor: 'var(--accent)',
    stopOpacity: '.22',
});
atLegacy('.cv-wash-b', {
    stopColor: 'var(--accent)',
    stopOpacity: '.02',
});
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad, 12px)',
    right: 'var(--cvpad, 12px)',
    bottom: '0',
    height: '2px',
    background: 'var(--accent)',
    opacity: '.6',
});
atLegacy('.cv-pt', {
    fill: 'var(--accent)',
    cursor: 'pointer',
});
atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});
atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});
atLegacy('.cv-blab', {
    fill: '#1b1206',
    fontSize: '9px',
});
atLegacy('.cv-lab', {
    fill: '#7b8899',
    fontSize: '10px',
});
atLegacy('.dscroll', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
});
atLegacy('.dempty', {
    padding: 'var(--s5)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
});
atLegacy('.bitem', {
    borderBottom: '1px solid var(--line)',
    padding: '12px 18px 14px',
    position: 'relative',
});
atLegacy('.bitem.gstart', {
    borderTop: '2px solid var(--line2)',
});
atLegacy('.bitem.cur', {
    background: 'linear-gradient(90deg,var(--accent-soft),transparent 55%)',
    boxShadow: 'inset 3px 0 0 var(--accent)',
});
atLegacy('.bi-batch', {
    display: 'flex',
    gap: '12px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
    margin: '0 0 10px',
    padding: '0 0 6px',
    borderBottom: '1px dashed var(--line)',
});
atLegacy('.bi-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
});
atLegacy('.bi-id', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
    fontSize: 'var(--fs3)',
});
atLegacy('.bi-ti', {
    margin: '0',
    fontSize: 'var(--fs4)',
    fontWeight: '600',
    color: 'var(--ink)',
});
atLegacy('.bi-tens', {
    display: 'inline-flex',
    gap: '3px',
    alignItems: 'center',
});
atLegacy('.bi-tens i', {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
});
atLegacy('.bi-tens i.on', {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
});
atLegacy('.bi-chips', {
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
});
atLegacy('.bi-acts', {
    marginLeft: 'auto',
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
});
atLegacy('.bi-syn .synv', {
    cursor: 'text',
});
atLegacy('.bi-lab', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    margin: '12px 0 6px',
});
atLegacy('.bi-dl', {
    padding: '6px 10px',
    borderLeft: '2px solid var(--info)',
    background: 'var(--layer2)',
    marginBottom: '6px',
    borderRadius: '0 6px 6px 0',
});
atLegacy('.bi-who', {
    display: 'flex',
    gap: '5px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
});
atLegacy('.bi-who .did', {
    fontFamily: 'var(--mono)',
});
atLegacy('.bi-who .dv', {
    color: 'var(--ink2)',
});
atLegacy('.bi-who .man', {
    fontStyle: 'italic',
    color: 'var(--ink3)',
});
atLegacy('.dpen', {
    opacity: '.45',
    width: '22px',
    padding: '1px 4px',
    fontSize: '10px',
    lineHeight: '1.4',
});
atLegacy('.dpen:hover', {
    opacity: '1',
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
atLegacy('.bi-say', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    marginTop: '4px',
    lineHeight: '1.8',
    display: 'flex',
    gap: '6px',
    alignItems: 'baseline',
});
atLegacy('.bi-say .dv', {
    cursor: 'text',
});
atLegacy('.bi-prose .para', {
    gridTemplateColumns: '46px minmax(0,1fr) auto',
    padding: '8px 0',
});
atLegacy('.bi-p', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
    padding: '6px 0',
});
atLegacy('textarea.inl,input.inl', {
    width: '100%',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    borderRadius: 'var(--r2)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '6px 8px',
    boxSizing: 'border-box',
});
