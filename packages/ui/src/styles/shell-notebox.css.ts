/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**划词批注卡（`.notebox`：引文、绑定行、动作、键位）**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 划词批注卡：引文在上·输入为焦点·动作右对齐（同一份间距与圆角节奏） */
atLegacy('.notebox', {
    position: 'fixed',
    zIndex: '53',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    width: 'min(420px,86vw)',
    padding: '14px 14px 12px',
    background: 'var(--layer2)',
    border: '1px solid var(--line2)',
    borderRadius: '10px',
    boxShadow: '0 16px 44px rgba(0,0,0,.5)',
});
atLegacy('.notebox .nb-tag', {
    fontSize: '10px',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
});
atLegacy('.notebox .nb-quote', {
    margin: '0',
    padding: '7px 10px',
    borderLeft: '2px solid var(--accent)',
    background: 'var(--layer3)',
    borderRadius: '0 6px 6px 6px',
    color: 'var(--ink)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.65',
    maxHeight: '6.2em',
    overflow: 'auto',
});
atLegacy('.notebox .nb-bind', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.notebox textarea.inl', {
    margin: '0',
    padding: '9px 10px',
    minHeight: '74px',
    borderColor: 'var(--line2)',
    borderRadius: '6px',
    background: 'var(--layer3)',
});
atLegacy('.notebox textarea.inl:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});
atLegacy('.notebox .nb-foot', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.notebox .nb-keys', {
    marginRight: 'auto',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.02em',
});
