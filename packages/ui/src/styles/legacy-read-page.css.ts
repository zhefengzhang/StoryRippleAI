/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**阅读页：只读正文的排版与自己的 Aa 面板**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 阅读页：只读正文（不审批、不验收） ---------- */
atLegacy('body[data-win="read"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr)',
});
atLegacy('body[data-win="read"] .nav,body[data-win="read"] #airail', {
    display: 'none',
});
atLegacy('body[data-win="read"] .win', {
    position: 'relative',
});
atLegacy('.rd-bar', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flex: '0 0 auto',
    padding: '10px 18px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.rd-crumb', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    minWidth: '0',
    overflow: 'hidden',
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
});
atLegacy('.rd-crumb span', {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.rd-crumb b', {
    color: 'var(--ink)',
    fontWeight: '600',
    whiteSpace: 'nowrap',
});
/* 阅读页有自己的排版面板（Aa）：全局「显示 Aa」在这一窗不出现——两个 Aa 并排，读者分不清谁管排版 */
atLegacy('body[data-win="read"] #ctlbtn', {
    display: 'none',
});
atLegacy('body[data-win="read"] #tools.showctl .uictl', {
    display: 'none',
});
atLegacy('.rd-nav,.rd-ctl', {
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '5px 12px',
    borderRadius: '8px',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
});
atLegacy('.rd-nav:hover:not([disabled]),.rd-ctl:hover', {
    borderColor: 'var(--ink2)',
    color: 'var(--ink)',
});
atLegacy('.rd-nav[disabled]', {
    opacity: '.4',
    cursor: 'default',
});
atLegacy('.rd-sp', {
    flex: '1',
});
atLegacy('.rd-scroll', {
    flex: '1',
    overflow: 'auto',
    padding: '38px 24px 72px',
});
atLegacy('.rd-page', {
    maxWidth: 'var(--rd-w,32em)',
    margin: '0 auto',
    fontSize: 'var(--rd-fs,20px)',
    lineHeight: 'var(--rd-lh,1.9)',
    color: 'var(--ink)',
});
atLegacy('.rd-page.rd-serif', {
    fontFamily: 'var(--serif)',
});
atLegacy('.rd-ch', {
    margin: '0 0 6px',
    fontSize: '1.3em',
    fontWeight: '600',
    letterSpacing: '.02em',
    textAlign: 'center',
});
atLegacy('.rd-cht', {
    margin: '0 0 2.2em',
    fontSize: '.78em',
    color: 'var(--ink3)',
    textAlign: 'center',
});
atLegacy('.rd-p', {
    margin: '0 0 .3em',
    textIndent: '2em',
    textWrap: 'pretty',
});
atLegacy('.rd-page.rd-noindent .rd-p', {
    textIndent: '0',
});
atLegacy('.rd-end', {
    marginTop: '2.6em',
    fontSize: '.7em',
    color: 'var(--ink3)',
    textAlign: 'center',
});
atLegacy('.rd-empty', {
    marginTop: '3em',
    fontSize: '15px',
    lineHeight: '2',
    color: 'var(--ink3)',
});
atLegacy('.rd-jump', {
    marginTop: '14px',
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '7px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
});
atLegacy('.rd-jump:hover', {
    borderColor: 'var(--ink2)',
    color: 'var(--ink)',
});
atLegacy('.rd-foot', {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flex: '0 0 auto',
    padding: '10px 18px',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.tabs', {
    '@media': {
        '(max-width:1000px)': {
            flexWrap: 'wrap',
            rowGap: '2px',
        },
    },
});
atLegacy('#proto-badge a', {
    '@media': {
        '(max-width:1000px)': {
            padding: '5px 9px',
        },
    },
});
