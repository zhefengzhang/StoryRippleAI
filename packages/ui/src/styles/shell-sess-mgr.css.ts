/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**会话管理窗：分区行、行内标题与计数、动作钮**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 会话管理窗口：分区行 */
atLegacy('.sgrp', {
    position: 'sticky',
    top: '0',
    zIndex: '3',
    background: 'var(--layer2)',
    borderBottom: '1px solid var(--line)',
    padding: '7px var(--s4)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.14em',
});
atLegacy('.srow', {
    display: 'grid',
    gridTemplateColumns: '14px minmax(0,1fr) auto auto',
    gap: '14px',
    alignItems: 'center',
    padding: '12px var(--s4)',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.srow:hover', {
    background: 'var(--layer)',
});
atLegacy('.srow.on', {
    background: 'var(--accent-soft)',
});
atLegacy('.srow.arch', {
    opacity: '.72',
});
atLegacy('.srow.arch .t', {
    fontWeight: '500',
});
atLegacy('.srow .dot', {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'var(--ink3)',
});
atLegacy('.srow .dot.none', {
    background: 'transparent',
    border: '1px dashed var(--line2)',
});
atLegacy('.srow.on .dot', {
    background: 'var(--accent)',
});
atLegacy('.srow .main', {
    minWidth: '0',
});
atLegacy('.srow .t', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '600',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.srow .t .rl', {
    fontSize: '10px',
    fontWeight: '600',
    color: 'var(--accent)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    padding: '1px 8px',
    marginLeft: '8px',
    whiteSpace: 'nowrap',
});
atLegacy('.srow .t .rl.run', {
    color: 'var(--ink2)',
    borderStyle: 'dashed',
});
atLegacy('.srow .s', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginTop: '4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.mono', {
    fontFamily: 'var(--mono)',
});
atLegacy('.srow .ct', {
    fontFamily: 'var(--mono)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});
atLegacy('.srow .ct b', {
    color: 'var(--ink)',
});
atLegacy('.srow .ct em', {
    fontStyle: 'normal',
    color: '#f0c37a',
});
atLegacy('.srow .acts', {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
});
atLegacy('.srcbar .hint', {
    color: 'var(--ink2)',
    fontSize: 'var(--fs1)',
});
atLegacy('.wrap', {
    display: 'grid',
    gridTemplateColumns: '210px minmax(0,1fr)',
    minHeight: '0',
});
atLegacy('.nav', {
    borderRight: '1px solid var(--line)',
    background: 'var(--layer)',
    overflow: 'auto',
    padding: 'var(--s3)',
});
atLegacy('.nav h4', {
    margin: 'var(--s2) 0',
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    fontWeight: '600',
});
atLegacy('.chap', {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    padding: '5px 8px',
    borderRadius: 'var(--r2)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
});
atLegacy('.chap:hover', {
    background: 'var(--layer3)',
});
atLegacy('.chap.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.chap .n', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    minWidth: '30px',
});
atLegacy('.chap .stage', {
    marginLeft: 'auto',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.chap .cnt', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--warn)',
});
atLegacy('.jump', {
    marginTop: 'var(--s3)',
    width: '100%',
    textAlign: 'left',
});
atLegacy('.grp', {
    marginTop: 'var(--s4)',
});
atLegacy('.legend', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    lineHeight: '1.9',
});
atLegacy('.legend i', {
    display: 'inline-block',
    width: '8px',
    height: '8px',
    borderRadius: '2px',
    marginRight: '6px',
});
atLegacy('.stage', {
    position: 'relative',
    minHeight: '0',
    display: 'flex',
    flexDirection: 'column',
});
atLegacy('.win', {
    display: 'none',
    flex: '1',
    minHeight: '0',
    flexDirection: 'column',
    overflow: 'hidden',
});
atLegacy('.win.on', {
    display: 'flex',
});
atLegacy('.winhead', {
    padding: 'var(--s3) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
    display: 'flex',
    gap: 'var(--s3)',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.winhead h2', {
    margin: '0',
    fontSize: 'var(--fs6)',
    fontWeight: '600',
});
atLegacy('.stat', {
    display: 'flex',
    gap: 'var(--s2)',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginLeft: 'auto',
});
atLegacy('.scroll', {
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
});
atLegacy('#body', {
    display: 'flex',
    flexDirection: 'column',
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
});
atLegacy('.cols', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))',
    gap: 'var(--s3)',
    padding: 'var(--s4)',
    alignItems: 'start',
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
});
atLegacy('.panel', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    padding: 'var(--s3)',
});
atLegacy('.pcard', {
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    padding: '0',
    height: '196px',
    overflow: 'hidden',
});
atLegacy('.cols.prefs', {
    alignContent: 'start',
});
atLegacy('.pcard:hover', {
    borderColor: 'var(--line2)',
    background: 'var(--layer2)',
});
atLegacy('.pcard .pch', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.pcard .pfnum', {
    flex: '0 0 auto',
    width: '22px',
    height: '22px',
    borderRadius: '6px',
    background: 'var(--layer3)',
    color: 'var(--accent)',
    display: 'grid',
    placeItems: 'center',
    fontSize: 'var(--fs1)',
    fontWeight: '600',
});
atLegacy('.pcard .pch b', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '600',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.pcard .pcb', {
    flex: '1',
    minHeight: '0',
    overflow: 'hidden',
    padding: '6px 10px',
});
atLegacy('.pcard .pfrow', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    padding: '2px 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.pcard .pfmore', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    paddingTop: '2px',
});
atLegacy('.pcard .pcf', {
    padding: '5px 10px',
    borderTop: '1px solid var(--line)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.panel h3', {
    margin: '0 0 var(--s2)',
    fontSize: 'var(--fs3)',
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.kv', {
    display: 'flex',
    gap: 'var(--s2)',
    padding: '4px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
});
atLegacy('.kv:hover', {
    background: 'var(--layer2)',
});
atLegacy('.kv:last-child', {
    borderBottom: 'none',
});
atLegacy('.kv b', {
    minWidth: '74px',
    color: 'var(--ink3)',
    fontWeight: '500',
    fontSize: 'var(--fs1)',
    paddingTop: '2px',
});
