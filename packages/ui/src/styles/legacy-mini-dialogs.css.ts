/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小对话框（新章／新拍／新段）与骨架面的视图切换、待创建拍行**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 小对话框：新章／新拍／新段共用 */
atLegacy('.mkmask', {
    position: 'fixed',
    inset: '0',
    background: 'rgba(42,37,31,.30)',
    zIndex: '80',
    display: 'grid',
    placeItems: 'center',
});
atLegacy('.mkdlg', {
    width: 'min(430px,88vw)',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '6px',
    padding: '18px 18px 14px',
    boxShadow: '0 18px 50px rgba(42,37,31,.35)',
    fontFamily: 'var(--sans)',
});
atLegacy('.mkdlg h3', {
    margin: '0 0 4px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'var(--ink)',
    letterSpacing: '.02em',
});
atLegacy('.mkdlg .mk-sub', {
    fontSize: '11px',
    color: 'var(--ink3)',
    marginBottom: '12px',
    lineHeight: '1.6',
});
atLegacy('.mkdlg .mk-in', {
    width: '100%',
    boxSizing: 'border-box',
    font: 'inherit',
    fontSize: '14px',
    padding: '8px 10px',
    border: '1px solid var(--line2)',
    borderRadius: '4px',
    background: 'var(--layer)',
    color: 'var(--ink)',
});
atLegacy('.mkdlg .mk-in:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});
atLegacy('.mkdlg .mk-acts', {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    marginTop: '14px',
});
/* 待创建拍（选定骨架自带拍号与标题） */
atLegacy('.dfill-h', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: '10px',
    margin: '16px 2px 8px',
});
atLegacy('.dfill-h b', {
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '400',
    color: 'var(--ink)',
});
atLegacy('.dfill-h span', {
    flex: '1 1 240px',
    fontSize: '12px',
    lineHeight: '1.65',
    color: 'var(--ink3)',
});
atLegacy('.dfill-h .act', {
    flex: '0 0 auto',
});
atLegacy('.bitem.fill', {
    border: '0',
    background: 'transparent',
    boxShadow: 'inset 2px 0 0 var(--line2)',
});
/* 骨架面顶部那条视图切换带（骨架选择 ↔ 待生成剧情） */
atLegacy('.skbar', {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    margin: '0 0 12px',
    padding: '0 2px',
});
atLegacy('.skbar>span', {
    flex: '1 1 auto',
    minWidth: '0',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});
atLegacy('.skfill', {
    marginTop: '2px',
});
/* 待创建拍行上的「AI」引用钮：跟同排文本钮同宽同高，图标只当前缀 */
atLegacy('.bitem.fill .bi-acts .bi-ai', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
});
atLegacy('.bitem.fill .bi-acts .bi-ai svg', {
    width: '13px',
    height: '13px',
    flex: 'none',
});
atLegacy('.bitem.fill .bi-ti', {
    color: 'var(--ink2)',
});
atLegacy('.bitem.fill .bi-h .bi-acts', {
    marginLeft: 'auto',
    marginRight: '18px',
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
    flex: '0 0 auto',
});
atLegacy('.bitem.fill .bi-h .bi-acts .act', {
    flex: 'none',
    width: 'auto',
    minWidth: 'max-content',
    padding: '4px 11px',
    textAlign: 'center',
});
/* 剧情面的行头：AI 钮要装得下图标＋两个字（上游 .bi-acts .act 是 28px 方钮口径·会把「AI」顶到框外） */
atLegacy('.bitem .bi-acts .bi-ai', {
    flex: 'none',
    width: 'auto',
    minWidth: 'max-content',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 9px',
});
atLegacy('.bitem .bi-acts .bi-ai svg', {
    width: '13px',
    height: '13px',
    flex: 'none',
});
atLegacy('.bitem.fill .bi-h .bi-wait', {
    flex: '0 0 auto',
});
atLegacy('.bitem.fill .bi-syn', {
    marginTop: '7px',
});
atLegacy('.bitem.fill .bi-syn .synv', {
    fontSize: '13px',
    lineHeight: '1.78',
    color: 'var(--ink2)',
});
atLegacy('.bitem.fill:hover', {
    background: 'var(--wash)',
});
/* 骨架面里已落成的拍：淡一档＋「已落成」标记（落成的也能引用到会话框·负责人 m02747） */
atLegacy('.bitem.fill.done', {
    opacity: '.7',
});
atLegacy('.bitem.fill.done:hover', {
    opacity: '.95',
});
atLegacy('.bitem.fill.done .bi-ti', {
    color: 'var(--ink3)',
});
atLegacy('.bi-land', {
    marginLeft: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.03em',
});
atLegacy('.bi-wait', {
    marginLeft: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--amber)',
});
atLegacy('.mkdlg.wide', {
    width: 'min(560px,92vw)',
});
atLegacy('.mkdlg textarea.mk-in', {
    fontSize: '13px',
    lineHeight: '1.7',
    resize: 'vertical',
    minHeight: '76px',
});
atLegacy('.fill-fix', {
    margin: '12px 0',
    padding: '9px 11px',
    borderLeft: '3px solid var(--amber)',
    background: 'var(--wash)',
});
atLegacy('.fill-fix b', {
    display: 'block',
    fontSize: '13px',
    color: 'var(--ink)',
    marginBottom: '4px',
});
atLegacy('.fill-fix span', {
    display: 'block',
    fontSize: '12px',
    lineHeight: '1.7',
    color: 'var(--ink2)',
});
atLegacy('.fill-lb', {
    display: 'block',
    fontSize: '12px',
    color: 'var(--ink3)',
    marginBottom: '5px',
});
