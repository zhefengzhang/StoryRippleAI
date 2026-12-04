/** 旧平台改版层手写件（旧 `layer.css`）拆成的三段之一——逐字节移植：拆段只为单文件行数，拼回来与旧件逐字节相同。
 *  这一段＝管理页／面板／资产卡那一族规则。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */

/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**原型角标**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 原型角标 ---------- */
atLegacy('.proto-badge', {
    position: 'fixed',
    right: '12px',
    bottom: '34px',
    zIndex: '60',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '7px 10px',
    fontSize: '11px',
    color: 'var(--ink2)',
    background: 'rgba(18,24,31,.92)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    boxShadow: '0 8px 26px rgba(0,0,0,.45)',
    letterSpacing: '.02em',
});
atLegacy('.proto-badge b', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.proto-badge a', {
    color: 'var(--accent)',
    textDecoration: 'none',
    borderBottom: '1px dotted var(--accent)',
});
atLegacy('.proto-badge .dot', {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--warn)',
});
