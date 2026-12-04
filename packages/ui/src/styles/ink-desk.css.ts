/** 旧平台「纸墨」层（手写件·令牌与纸面·逐字节搬进来）——这一段装的是**工作台留白、台本段的斜体与主题色淡底、曲线下方暖墨面与选中拍**。
 *  由 `ink.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 工作台：留白是结构 ---------- */
atLegacy('.bi-h', {
    gap: '12px',
});
atLegacy('.bi-id', {
    fontFamily: 'var(--mono)',
    color: 'var(--amber)',
    fontSize: 'var(--fs2)',
    letterSpacing: '.06em',
});
atLegacy('.bi-ti', {
    fontSize: 'var(--fs4)',
    fontWeight: '400',
    letterSpacing: '.03em',
    color: 'var(--ink)',
});
atLegacy('.bi-syn', {
    fontSize: 'var(--fs-syn)',
    lineHeight: '2.05',
    color: 'var(--ink)',
    marginTop: '10px',
    letterSpacing: '.012em',
});
atLegacy('.bi-time', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
    letterSpacing: '.04em',
});
atLegacy('.bi-fold', {
    display: 'flex',
    gap: '14px',
    marginTop: '14px',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.bi-fold b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '500',
});
atLegacy('.bi-fold span', {
    cursor: 'pointer',
    borderBottom: '1px solid transparent',
    paddingBottom: '2px',
});
atLegacy('.bi-fold span:hover', {
    color: 'var(--ink)',
    borderBottomColor: 'var(--line2)',
});
/* 台本：这一段是「说出来的话」，用斜体＋主题色淡底标出来。
   底色走 --accent（紫毫）而不是 --accent-soft（那一层是「当前拍」的朱光），两者不打架。 */
atLegacy('.bi-dl', {
    background:
        'linear-gradient(100deg, color-mix(in srgb, var(--accent) 24%, transparent) 0%, color-mix(in srgb, var(--accent) 9%, transparent) 64%, color-mix(in srgb, var(--accent) 3%, transparent) 100%)',
    borderLeft: '3px solid var(--accent)',
    borderRadius: '0 8px 8px 0',
    padding: '8px 13px 9px 13px',
    margin: '0 0 12px 2px',
    fontStyle: 'italic',
});
atLegacy('.bi-who', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
    letterSpacing: '.03em',
});
atLegacy('.bi-who .did', {
    fontStyle: 'normal',
    fontSize: 'var(--fs1)',
    opacity: '.8',
});
atLegacy('.bi-who .dv.spk,.bi-who .dv.to', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.bi-who .man', {
    color: 'var(--ink2)',
});
atLegacy('.bi-say', {
    fontSize: 'var(--fs-syn)',
    lineHeight: '1.95',
    color: 'var(--ink)',
    marginTop: '5px',
});
/* 台本这一节的开关标签也用主题色，一眼看出「这一节是台词」 */
atLegacy('.bi-fold span[data-fold="dlg"],.bi-fold span[data-fold="dlg"] b', {
    color: 'var(--accent)',
});
atLegacy('.bi-prose .para .tx', {
    fontSize: 'var(--fs3)',
    lineHeight: '2.05',
    color: 'var(--ink)',
});
atLegacy('.dcurve', {
    vars: {
        '--cvpad': '22px',
    },
    background: 'transparent',
    padding: '10px var(--cvpad) 6px',
    flex: '0 0 auto',
    overflow: 'hidden',
});
atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});
atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--amber)',
    strokeWidth: '1.6',
});
/* 曲线下方：一层往下渐隐的暖墨面 */
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});
atLegacy('.cv-wash-a', {
    stopColor: 'var(--amber)',
    stopOpacity: '.26',
});
atLegacy('.cv-wash-b', {
    stopColor: 'var(--amber)',
    stopOpacity: '.07',
});
/* 曲线图窗口的下边缘：与曲线图区域同宽的一条琥珀边缘色（两头不渐隐）*/
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad)',
    right: 'var(--cvpad)',
    bottom: '0',
    height: '2px',
    background: 'var(--amber)',
    opacity: '.85',
});
atLegacy('.cv-pt', {
    fill: 'var(--amber)',
});
atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});
/* 当前被选中的拍：柔和的夕阳黄昏色（与已验收的绿、未验收的赭墨区分开）*/
atLegacy('.cv-pt.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--amber)',
    strokeWidth: '1.4',
    filter: 'drop-shadow(0 0 5px rgba(224,163,90,.7))',
});
atLegacy('.cv-pt.ok.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--ok)',
    strokeWidth: '1.6',
});
atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});
atLegacy('.cv-blab', {
    fill: 'var(--bg)',
    fontSize: '9px',
});
atLegacy('.cv-grid', {
    stroke: 'var(--line)',
});
atLegacy('.cv-batch', {
    stroke: 'var(--line2)',
    strokeDasharray: '2 4',
});
atLegacy('.cv-lab', {
    fill: 'var(--ink3)',
    fontSize: '10px',
    fontFamily: 'var(--sans)',
});
atLegacy('.cv-key', {
    display: 'inline-flex',
    gap: '5px',
    alignItems: 'center',
    marginRight: '14px',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.dtbar', {
    padding: '10px 26px',
});
atLegacy('.cchip', {
    padding: '4px 11px',
    fontSize: 'var(--fs2)',
    borderColor: 'transparent',
    background: 'transparent',
    color: 'var(--ink3)',
    position: 'relative',
    borderRadius: '2px',
});
atLegacy('.cchip:hover', {
    color: 'var(--ink)',
    background: 'var(--wash)',
});
atLegacy('.cchip .cdot', {
    display: 'inline-block',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    marginRight: '7px',
    verticalAlign: '1px',
});
atLegacy('.cchip.arch .cdot', {
    background: 'var(--ok)',
});
atLegacy('.cchip.design .cdot', {
    background: 'var(--warn)',
});
atLegacy('.cchip.written .cdot', {
    background: 'var(--info)',
});
atLegacy('.cchip.none .cdot', {
    background: 'transparent',
    border: '1px solid var(--ink3)',
});
atLegacy('.cchip.on', {
    background: 'transparent',
    color: 'var(--ink)',
    borderColor: 'var(--seal)',
});
atLegacy('.cchip .ccnt', {
    background: 'transparent',
    color: 'var(--warn)',
    marginLeft: '7px',
    fontFamily: 'var(--mono)',
});
