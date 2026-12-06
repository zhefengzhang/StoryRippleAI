/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**会话绑定控件：顶栏绑定钮、会话 chip、批注框里的绑定行**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 会话绑定（批注交给哪个会话处理）：顶栏绑定控件·会话 chip·批注框里的绑定行 */
atLegacy('.sess', {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
});
/* 旧顶栏的「会话绑定」钮一族已删（`.sessbtn` 及 `.ic`／`.lab`／`.nm`／`.rl`／`.on`／`.on .ic`／`.need`／
   `.need .lab`／`.need .ic`）：按挂法搜（现在也扫 `apps/` 与 `templates/`）与页面实测都是 0。
   `.needbind` 与 `.noteadd .nbind` 同族也删（`needbind`／`noteadd` 零产出者）。保留 `.schip` 与 `.nbind`：
   本轮没逐个核过它们的产出者，不动。 */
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
