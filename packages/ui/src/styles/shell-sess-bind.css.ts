/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**会话绑定控件：顶栏绑定钮、会话 chip、批注框里的绑定行**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 会话绑定（批注交给哪个会话处理）：顶栏绑定控件·会话 chip·批注框里的绑定行 */
atLegacy('.sess', {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.sessbtn', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    height: '26px',
    padding: '0 11px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--layer3)',
    color: 'var(--ink2)',
    fontSize: 'var(--fs1)',
    maxWidth: 'min(470px,56vw)',
});
atLegacy('.sessbtn .ic', {
    flex: 'none',
    color: 'var(--ink3)',
});
atLegacy('.sessbtn .lab', {
    flex: 'none',
    fontSize: '10px',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
});
atLegacy('.sessbtn .nm', {
    fontWeight: '600',
    color: 'var(--ink)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: 'min(230px,32vw)',
});
atLegacy('.sessbtn .rl', {
    flex: 'none',
    fontSize: '10px',
    color: 'var(--accent)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    padding: '1px 7px',
    whiteSpace: 'nowrap',
});
atLegacy('.sessbtn.on', {
    borderColor: 'var(--accent)',
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.sessbtn.on .ic', {
    color: 'var(--accent)',
});
atLegacy('.sessbtn.need', {
    borderColor: 'var(--warn)',
    background: 'rgba(217,155,54,.12)',
    color: 'var(--ink)',
});
atLegacy('.sessbtn.need .lab', {
    color: '#f0c37a',
});
atLegacy('.sessbtn.need .ic', {
    color: '#f0c37a',
});
atLegacy('.schip', {
    fontSize: '10px',
    padding: '1px 8px',
    borderRadius: '999px',
    border: '1px solid var(--line2)',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    maxWidth: '200px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.schip.me', {
    borderColor: 'var(--accent)',
    color: 'var(--ink2)',
});
atLegacy('.schip.none', {
    borderStyle: 'dashed',
});
atLegacy('.needbind', {
    fontSize: 'var(--fs1)',
    color: '#f0c37a',
    whiteSpace: 'nowrap',
});
atLegacy('.nbind', {
    display: 'inline-flex',
    gap: '7px',
    alignItems: 'center',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.nbind .lab', {
    fontSize: '10px',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
});
atLegacy('.noteadd .nbind', {
    width: '100%',
    margin: '2px 0 7px',
});
