/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**外部改动落到实体时的闪烁提示，与卡头、键位提示**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* `.livehit`（含 keyframes `liveflash`）已删：全仓零产出者、页面实测 0——外部改动落到某一格的闪现现在没接。 */
/* 旧外壳的卡头一族（`.card .h`／`.card .id`／`.card .h b`／`.card .syn`）已删：`card` 零产出者
   （资产卡现在在 `assets/assetsView.css.ts` 里写定）。 */
atLegacy('.keys', {
    display: 'flex',
    gap: 'var(--s3)',
    padding: 'var(--s2) var(--s4)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
    flexWrap: 'wrap',
});
atLegacy('.kbd', {
    fontFamily: 'var(--mono)',
    border: '1px solid var(--line2)',
    borderRadius: '4px',
    padding: '0 5px',
    fontSize: '10px',
});
atLegacy('.flowcols', {
    display: 'grid',
    gridTemplateColumns: 'repeat(9,minmax(214px,1fr))',
    gap: 'var(--s2)',
    padding: 'var(--s3) var(--s4)',
    overflow: 'auto',
    alignItems: 'start',
    flex: '1',
    minHeight: '0',
});
atLegacy('.fcol', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    padding: 'var(--s2)',
});
atLegacy('.fcol h4', {
    margin: '0 0 var(--s2)',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    display: 'flex',
    justifyContent: 'space-between',
    gap: '6px',
    alignItems: 'baseline',
    fontWeight: '700',
});
atLegacy('.fcol h4 em', {
    color: 'var(--ink2)',
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
});
atLegacy('.trow', {
    padding: '6px 0',
    borderBottom: '1px dashed var(--line)',
});
atLegacy('.trow .tk', {
    display: 'block',
    color: 'var(--ink)',
    fontSize: 'var(--fs2)',
    fontWeight: '600',
});
atLegacy('.trow .tk em', {
    display: 'block',
    color: 'var(--ink2)',
    fontSize: '11px',
    fontStyle: 'normal',
    margin: '3px 0 5px',
    lineHeight: '1.5',
});
/* 旧阅读／正文面的工具条一族（`.readbar` 及 `input`、`.vbtn` 及 `.on`、`.prose`、`.proselist`、`.vwrap`）已删：
   代码与页面两侧都零命中——新平台的正文面在 `body/prosePanel.ts`、阅读屏在 `read/`·用的是另一套类名。 */
