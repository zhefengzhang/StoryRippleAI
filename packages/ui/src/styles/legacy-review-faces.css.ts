/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**两个审查面：剧情（按拍）／正文（按段）的列表、审批态与验收钮**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 工作台两个审查面：剧情（按拍）／正文（按段） ---------- */
atLegacy('.dtbar .dseg', {
    display: 'inline-flex',
    border: '1px solid var(--line2)',
    borderRadius: '8px',
    overflow: 'hidden',
    flex: '0 0 auto',
});
atLegacy('.dtbar .dseg-b', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '5px 14px',
    minWidth: '52px',
    cursor: 'pointer',
});
atLegacy('.dtbar .dseg-b + .dseg-b', {
    borderLeft: '1px solid var(--line)',
});
atLegacy('.dtbar .dseg-b.on,.dtbar .dseg-b[aria-pressed="true"]', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.dtbar .dseg-b:hover', {
    color: 'var(--ink)',
});
atLegacy('body[data-mode="prose"] #d-curve,body[data-mode="prose"] .dcurve', {
    display: 'none',
});
atLegacy('.pv-row', {
    display: 'grid',
    gridTemplateColumns: '136px minmax(0,1fr) 100px',
    gap: '12px',
    alignItems: 'start',
    padding: '13px 18px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.pv-row:hover', {
    background: 'var(--wash)',
});
atLegacy('.pv-row.sel', {
    background: 'var(--accent-soft)',
    boxShadow: 'inset 3px 0 0 var(--seal)',
});
atLegacy('.pv-layer', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 18px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--wash)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.pv-layer-k', {
    fontSize: '10px',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
    border: '1px solid var(--line)',
    borderRadius: '99px',
    padding: '2px 7px',
    whiteSpace: 'nowrap',
});
atLegacy('.pv-layer b', {
    color: 'var(--ink2)',
    fontWeight: '600',
});
atLegacy('.pv-layer-m', {
    color: 'var(--ink3)',
});
atLegacy('.pv-layer .act', {
    marginLeft: 'auto',
});
atLegacy('.pv-layer.stale', {
    background: 'rgba(217,155,54,.10)',
});
atLegacy('.pv-layer.stale b,.pv-layer.stale .pv-layer-k', {
    color: 'var(--warn)',
});
atLegacy('.pv-layer.stale .pv-layer-k', {
    borderColor: 'rgba(217,155,54,.45)',
});
atLegacy('.pv-gut', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px',
    paddingTop: '3px',
});
atLegacy('.pv-no', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--ink3)',
});
/* 段落审批态：只显示状态，不在这里点（改态走右侧 ✓／✗） */
/* 段落审批态（负责人 2026-11-18）：不包围框、不占位——只当一行小字注在段号后面，
   靠颜色分态（待验收=琥珀·处理中=蓝·已验收=绿·驳回=红）；写成胶囊会把左栏撑宽、和正文抢眼 */
atLegacy('.pv-st', {
    border: '0',
    background: 'none',
    color: 'var(--warn)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    whiteSpace: 'nowrap',
    display: 'inline-block',
    lineHeight: '1.5',
    letterSpacing: '.03em',
});
atLegacy('.pv-st.ok', {
    color: 'var(--ok)',
});
atLegacy('.pv-st.proc', {
    color: 'var(--info)',
});
atLegacy('.pv-st.no', {
    color: 'var(--todo)',
});
atLegacy('.pv-st.stale', {
    color: 'var(--ink3)',
    textDecoration: 'line-through dotted var(--warn) 1px',
    textUnderlineOffset: '3px',
});
atLegacy('.pv-row.stale', {
    background: 'rgba(176,134,52,.055)',
});
atLegacy('.pv-layer-v', {
    fontSize: '11px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    letterSpacing: '.02em',
});
atLegacy('.pv-layer-v.stale', {
    color: 'var(--warn)',
});
/* 段上验收钮（正文面·主行动）：不盒不底、与状态小字和同一调子——虚线代可点；已验收时换成「↺ 撤销」 */
atLegacy('.pv-acc', {
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    cursor: 'pointer',
    letterSpacing: '.03em',
    borderBottom: '1px dashed var(--line2)',
    lineHeight: '1.5',
    whiteSpace: 'nowrap',
});
atLegacy('.pv-acc:hover', {
    color: 'var(--accent)',
    borderBottomColor: 'var(--accent)',
});
atLegacy('.pv-acc.on', {
    color: 'var(--ink3)',
});
atLegacy('.pv-acts', {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '10px',
});
atLegacy('.pv-acc', {
    opacity: '.66',
});
atLegacy('.pv-row:hover .pv-acc,.pv-row.sel .pv-acc', {
    opacity: '1',
});
atLegacy('.pv-acc.on:hover', {
    color: 'var(--warn)',
    borderBottomColor: 'var(--warn)',
});
atLegacy('.pv-acc.no', {
    color: 'var(--todo)',
});
atLegacy('.stbtn.stale', {
    opacity: '.62',
    textDecoration: 'line-through dotted var(--warn) 1px',
    textUnderlineOffset: '3px',
});
/* 锚拍小标（1.1→去剧情面）：与状态小字同一调子——无底无框，虚线示可点，别在这一行里抢眼 */
atLegacy('.pv-bt', {
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    cursor: 'pointer',
    letterSpacing: '.02em',
    borderBottom: '1px dashed var(--line2)',
    lineHeight: '1.5',
});
atLegacy('.pv-bt:hover', {
    color: 'var(--accent)',
    borderBottomColor: 'var(--accent)',
});
atLegacy('.pv-nt', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--warn)',
});
atLegacy('.pv-tx', {
    margin: '0',
    fontSize: '15px',
    lineHeight: '1.85',
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
    textWrap: 'pretty',
});
atLegacy('.pv-act', {
    display: 'flex',
    gap: '4px',
    justifyContent: 'flex-end',
    opacity: '0',
    transition: 'opacity .12s',
});
atLegacy('.pv-act .act', {
    padding: '4px 5px',
    minWidth: '25px',
    textAlign: 'center',
    fontSize: '11px',
    lineHeight: '1.3',
});
atLegacy('.pv-row:hover .pv-act,.pv-row:focus-within .pv-act', {
    opacity: '1',
});
