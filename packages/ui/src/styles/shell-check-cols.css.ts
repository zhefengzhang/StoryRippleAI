/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**逐拍兑现核对（正文窗第四视图）的列与头**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 逐拍兑现核对（正文窗第四视图） */
atLegacy('#ckcols', {
    display: 'flex',
    gap: 'var(--s3)',
    flex: '1',
    minHeight: '0',
    padding: 'var(--s3) var(--s4)',
});
atLegacy('#ckcols[hidden]', {
    display: 'none',
});
atLegacy('.ckcol', {
    display: 'flex',
    flexDirection: 'column',
    minWidth: '0',
    flex: '1',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer2)',
});
atLegacy('.ckcol.wide', {
    flex: '1.9',
});
atLegacy('.ckhead', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    padding: '7px 10px',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    flex: 'none',
    flexWrap: 'wrap',
});
atLegacy('.ckinfo', {
    marginLeft: 'auto',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ckbtns', {
    marginLeft: 'auto',
    display: 'flex',
    gap: '6px',
});
atLegacy('.ckscroll', {
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
});
atLegacy('.ckbrow', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 10px',
    borderBottom: '1px solid var(--line)',
    cursor: 'pointer',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});
atLegacy('.ckbrow:hover', {
    background: 'var(--layer3)',
});
atLegacy('.ckbrow.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
    borderLeft: '2px solid var(--accent)',
});
atLegacy('.ckbrow b', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    minWidth: '34px',
});
atLegacy('.ckbrow .t', {
    flex: '1',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.ckbrow .p', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ckbrow.miss .p', {
    color: 'var(--todo)',
});
atLegacy('.ckbrow.susp', {
    boxShadow: 'inset 2px 0 0 var(--warn)',
});
atLegacy('.ckbrow.susp .p', {
    color: 'var(--warn)',
});
atLegacy('.ckprow.susp', {
    boxShadow: 'inset 2px 0 0 var(--warn)',
});
atLegacy('.lchip', {
    fontSize: 'var(--fs1)',
    padding: '2px 8px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--park)',
    whiteSpace: 'nowrap',
    cursor: 'help',
});
atLegacy('.lchip.ok', {
    color: 'var(--ink3)',
});
atLegacy('.lchip.stale', {
    color: 'var(--warn)',
    borderColor: 'rgba(217,155,54,.45)',
    background: 'rgba(217,155,54,.10)',
});
atLegacy('.lchip.none', {
    borderStyle: 'dashed',
});
atLegacy('.lchip.stale+.vbtn.lscan', {
    borderColor: 'rgba(217,155,54,.45)',
    color: 'var(--warn)',
});
