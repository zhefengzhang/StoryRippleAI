/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**外部改动落到实体时的闪烁提示，与卡头、键位提示**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 外部改动落到某一实体时闪一下：让你看见是哪一格变了（不用离开当前位量） */
atLegacy('.livehit', {
    animation: 'liveflash 1.6s ease-out 1',
});
globalKeyframes('liveflash', {
    '0%': {
        borderColor: 'var(--accent)',
        boxShadow: '0 0 0 2px var(--accent-soft)',
    },
    '100%': {
        boxShadow: 'none',
    },
});
atLegacy('.card .h', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
    paddingRight: '26px',
});
atLegacy('.card .id', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
});
atLegacy('.card .h b', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '700',
    lineHeight: '1.35',
});
atLegacy('.card .syn', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
    lineHeight: '1.7',
    whiteSpace: 'pre-wrap',
});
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
atLegacy('.currow', {
    outline: '1px solid var(--accent)',
    outlineOffset: '-1px',
    borderRadius: 'var(--r2)',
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
atLegacy('.readbar', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
    flexWrap: 'wrap',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    position: 'sticky',
    top: '0',
    zIndex: '4',
});
atLegacy('.vbtn', {
    fontSize: 'var(--fs1)',
    padding: '3px 9px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    background: 'none',
});
atLegacy('.vbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.readbar input', {
    width: '104px',
    padding: '4px 8px',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
});
atLegacy('.prose', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) 360px',
    flex: '1',
    minHeight: '0',
});
atLegacy('.proselist', {
    overflow: 'auto',
    padding: 'var(--s3) var(--s4)',
    minHeight: '0',
    position: 'relative',
});
atLegacy('.vwrap', {
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
    padding: 'var(--s3) var(--s4)',
});
