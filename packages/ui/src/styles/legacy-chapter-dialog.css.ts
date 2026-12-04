/** 旧平台改版层手写件（旧 `layer.css`）拆成的三段之一——逐字节移植：拆段只为单文件行数，拼回来与旧件逐字节相同。
 *  这一段＝建章对话框／骨架评审台那一族规则（含 `.sbk2` 族那两块 `@container` 断点）。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */

/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**建章对话框**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 建章对话框 ---------- */
atLegacy('.mkdlg.nchd', {
    width: 'min(470px,92vw)',
});
atLegacy('.nchd-l', {
    display: 'block',
    fontSize: '10px',
    letterSpacing: '.12em',
    color: 'var(--ink3)',
    margin: '10px 0 4px',
});
atLegacy('.nchd .mk-in', {
    width: '100%',
});
atLegacy('.nchd-note', {
    width: '100%',
    boxSizing: 'border-box',
    resize: 'vertical',
    minHeight: '44px',
    fontSize: '13px',
    fontFamily: 'var(--sans)',
});
atLegacy('.nchd-to', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    marginTop: '11px',
    fontSize: '11.5px',
    color: 'var(--ink2)',
    flexWrap: 'wrap',
});
atLegacy('.nchd-to>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
});
atLegacy('.nchd-to>b', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.nchd-out', {
    display: 'flex',
    gap: '6px',
    alignItems: 'baseline',
    marginTop: '6px',
    fontSize: '10.5px',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
});
atLegacy('.nchd-out>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
});
atLegacy('.nchd-out code', {
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    color: 'var(--ink2)',
    background: 'var(--layer2)',
    padding: '1px 5px',
    borderRadius: '4px',
});
atLegacy('.nchd-warn', {
    marginTop: '9px',
    padding: '6px 9px',
    borderLeft: '3px solid var(--warn)',
    borderRadius: '0 6px 6px 0',
    background: 'rgba(150,101,28,.08)',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
});
