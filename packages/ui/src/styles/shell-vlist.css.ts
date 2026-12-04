/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**虚拟列表的滞动锚定、栅格与资产卡**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 虚拟列表的滚动锚定会让顶部行在补高变化时回跳（上滞时一行位置闪动）·所有可滚盒关掉锚定 */
atLegacy('#body,.scroll,.scroller,.proselist,.match,.ckscroll,.nav,.sb,.pv,.md', {
    overflowAnchor: 'none',
});
/* `.vgrid`／`.acard` 一族已迁进 `assets/assetsView.css.ts`（M5-4 换符号）：旧外壳给基础值、
   `legacy-panels` 用 `body:not([data-win=…])` 前缀改成「去框线去圆角＋纸渍」，屏件里按生效值合成一份。 */
atLegacy('.lrow:hover .ops,.kv:hover .ops', {
    opacity: '1',
});
atLegacy('.lrow .ops', {
    opacity: '0',
});
atLegacy('.kv .ops', {
    opacity: '0',
    marginLeft: 'auto',
});
/* `.vrow` 一族已迁进 `assets/assetsView.css.ts`（同上）。 */
atLegacy('.proselist.fs1', {
    fontSize: '13px',
});
atLegacy('.proselist.fs2', {
    fontSize: '15px',
});
atLegacy('.proselist.fs3', {
    fontSize: '18px',
});
atLegacy('.para', {
    display: 'grid',
    gridTemplateColumns: '46px minmax(0,1fr) auto',
    gap: 'var(--s3)',
    padding: 'var(--s2) 0',
    borderBottom: '1px dashed var(--line)',
});
atLegacy('.para.hl', {
    background: 'var(--accent-soft)',
});
atLegacy('.para .no', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    paddingTop: '3px',
});
atLegacy('.para .tx', {
    maxWidth: '84ch',
    whiteSpace: 'pre-wrap',
});
atLegacy('.mk.dlg', {
    borderBottom: '2px solid var(--spk,#5bbcd6)',
});
atLegacy('.mk.inner', {
    borderBottom: '2px dashed var(--spk,#5bbcd6)',
    opacity: '.85',
});
atLegacy('.mk.asset', {
    borderBottom: '2px dotted #3ecf8e',
    cursor: 'pointer',
});
atLegacy('.mk.beat', {
    fontSize: '10px',
    color: '#7fb3e8',
    border: '1px solid #33404e',
    borderRadius: '4px',
    padding: '0 4px',
    margin: '0 3px',
    cursor: 'pointer',
});
atLegacy('.mk.note', {
    color: '#e6c229',
    fontSize: '11px',
    margin: '0 2px',
    cursor: 'pointer',
});
atLegacy('.para .tools', {
    display: 'flex',
    gap: '4px',
    opacity: '0',
});
atLegacy('.para:hover .tools', {
    opacity: '1',
});
atLegacy('.match', {
    borderLeft: '1px solid var(--line)',
    overflow: 'auto',
    padding: 'var(--s3) var(--s4)',
    background: 'var(--layer)',
    minHeight: '0',
});
