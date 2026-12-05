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

/* 旧「会话管理窗口」那一整族已删（`.sgrp`、`.srow` 及其 `:hover`／`.on`／`.arch`／`.dot`／`.main`／`.t`／`.rl`／`.s`／
   `.ct`／`.acts`，加上 `.mono`）：代码里搜不到、**页面上实测命中也为 0**——新平台的会话分区在右栏
   （`sessions/sessionsPanel.ts` 与 `shell/aiRail.ts`）·用另一套类名。 */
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
/* 旧「偏好卡」在这一层的尺寸补阀（`.pcard` 及其 `:hover`／`.pch`、`.cols.prefs`）已随 M5-4 换符号退出：
   卡墙现在全在 `prefs/prefsView.css.ts` 里写定·界面代码没有别的产出者（页面上实测 `.pcard`／`.cols.prefs`／
   `.pcard .pch` 命中均为 0）。 */
/* 旧平台里「偏好卡」在这一层的尺寸补阀（`.pcard .pfnum`／`.pch b`／`.pcb`／`.pfrow`／`.pfmore`／`.pcf`）
   已随 M5-4 换符号退出：卡墙现在全部在 `prefs/prefsView.css.ts` 里写定，界面代码没有别的产出者。 */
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
