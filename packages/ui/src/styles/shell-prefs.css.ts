/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**偏好页：字段与标签列（`.prefs .kv`／`.pfld` 一族）**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 偏好页：段落内的 **粗体** 不得被当标签列（.kv b 的 min-width 会把一段话拆成窄列） */
atLegacy('.prefs .kv b', {
    minWidth: '0',
});
atLegacy('.prefs .kv span b', {
    display: 'inline',
    fontWeight: '600',
    color: 'var(--ink2)',
});
atLegacy('.prefs .pfld', {
    margin: '3px 0',
    lineHeight: '1.55',
});
atLegacy('.prefs .pfld i', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    marginRight: '6px',
});
atLegacy('.prefs .pftext', {
    padding: '4px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    whiteSpace: 'pre-wrap',
});
atLegacy('.prefs .pftext b', {
    display: 'inline',
    fontWeight: '600',
    color: 'var(--ink)',
});
atLegacy('.act', {
    border: '1px solid var(--line2)',
    background: 'var(--layer3)',
    color: 'var(--ink2)',
    borderRadius: 'var(--r2)',
    padding: '4px 10px',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});
atLegacy('.uictl', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    marginLeft: '10px',
});
atLegacy('.uictl .lab', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.06em',
    marginRight: '2px',
});
atLegacy('.uictl b', {
    fontFamily: 'var(--mono)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    minWidth: '40px',
    textAlign: 'center',
});
atLegacy('.uictl .act', {
    padding: '3px 8px',
});
atLegacy('.act:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--ink3)',
});
atLegacy('.act.pri', {
    borderColor: 'var(--accent)',
    color: '#ffd9cd',
    background: 'var(--accent-soft)',
});
atLegacy('.act:disabled', {
    opacity: '.45',
    cursor: 'default',
    borderColor: 'var(--line2)',
    color: 'var(--ink3)',
    background: 'var(--layer3)',
});
atLegacy('.act.dan', {
    borderColor: '#5a2b28',
    color: '#f0a79f',
});
atLegacy('.chip', {
    fontSize: '10px',
    padding: '2px 8px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});
atLegacy('.chip.ok', {
    borderColor: 'var(--ok)',
    color: '#7fd6a4',
});
atLegacy('.chip.p', {
    borderColor: 'var(--warn)',
    color: '#f0c37a',
});
atLegacy('.chip.todo', {
    borderColor: 'var(--todo)',
    color: '#f2a1a1',
});
atLegacy('.chip.na', {
    color: 'var(--ink3)',
});
atLegacy('.chip.ext', {
    borderColor: 'var(--warn)',
    color: '#f0c37a',
    cursor: 'pointer',
    background: 'rgba(200,140,40,.12)',
});
atLegacy('.stbtn', {
    fontSize: '11px',
    padding: '3px 10px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    background: 'var(--layer3)',
    fontWeight: '600',
    letterSpacing: '.02em',
    whiteSpace: 'nowrap',
});
atLegacy('.stbtn.done', {
    borderColor: 'var(--ok)',
    color: '#8fe0b0',
    background: 'rgba(46,158,99,.22)',
});
atLegacy('.stbtn.partial', {
    borderColor: 'var(--warn)',
    color: '#f7d08e',
    background: 'rgba(240,179,91,.20)',
});
atLegacy('.stbtn.todo', {
    borderColor: 'var(--todo)',
    color: '#ffb0aa',
    background: 'rgba(229,72,77,.22)',
});
atLegacy('.stbtn.unknown', {
    borderColor: 'var(--park)',
    color: '#dfe4ea',
    background: 'rgba(123,136,153,.26)',
});
atLegacy('.stbtn.na', {
    borderColor: 'var(--line2)',
    color: 'var(--ink3)',
    background: 'rgba(255,255,255,.05)',
});
atLegacy('.stbtn.rejected', {
    borderColor: 'var(--todo)',
    color: '#ffb0aa',
    background: 'rgba(229,72,77,.30)',
});
atLegacy('.curve', {
    margin: 'var(--s3) var(--s4) var(--s2)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    position: 'relative',
});
atLegacy('.curve canvas', {
    width: '100%',
    height: '150px',
    display: 'block',
    marginTop: '18px',
});
atLegacy('.curve .cap', {
    position: 'absolute',
    left: '10px',
    top: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.legend2', {
    display: 'flex',
    gap: 'var(--s3)',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginLeft: 'auto',
});
atLegacy('.legend2 i', {
    display: 'inline-block',
    width: '8px',
    height: '8px',
    borderRadius: '2px',
    marginRight: '4px',
});
atLegacy('.ruler', {
    display: 'flex',
    gap: '3px',
    padding: 'var(--s2) var(--s4) 0',
});
atLegacy('.ruler .ch', {
    flex: '1',
    height: '26px',
    borderRadius: '4px',
    background: 'var(--layer3)',
    border: '1px solid var(--line)',
    fontSize: '9px',
    color: 'var(--ink3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    overflow: 'hidden',
});
atLegacy('.ruler .ch.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
atLegacy('.scroller', {
    flex: '0 0 auto',
    minHeight: '240px',
    overflowX: 'auto',
    overflowY: 'hidden',
    padding: '0 var(--s4)',
    display: 'flex',
    alignItems: 'flex-start',
    cursor: 'grab',
});
atLegacy('.scroller.grabbing', {
    cursor: 'grabbing',
});
atLegacy('.track', {
    display: 'flex',
    gap: 'var(--s3)',
    alignItems: 'flex-start',
    minWidth: '100%',
});
atLegacy('.card', {
    width: 'var(--cw,300px)',
    flex: '0 0 var(--cw,300px)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    padding: 'var(--s3)',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    cursor: 'pointer',
    position: 'relative',
    minHeight: '0',
});
atLegacy('.card.gstart::before', {
    content: "''",
    position: 'absolute',
    left: '-7px',
    top: '4px',
    bottom: '4px',
    width: '2px',
    background: 'var(--line2)',
});
atLegacy('.card .ops', {
    position: 'absolute',
    right: '8px',
    top: '8px',
    display: 'flex',
    gap: '4px',
    opacity: '0',
});
atLegacy('.card .h .stg', {
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
    marginLeft: 'auto',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    maxWidth: '100%',
});
atLegacy('.card .h .bacc', {
    fontSize: '11px',
    padding: '2px 9px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    background: 'var(--layer3)',
    cursor: 'pointer',
    fontWeight: '600',
    whiteSpace: 'nowrap',
});
atLegacy('.card .h .bacc:hover', {
    borderColor: 'var(--ok)',
    color: '#8fe0b0',
});
atLegacy('.card .h .bacc.on', {
    borderColor: 'var(--ok)',
    color: '#8fe0b0',
    background: 'rgba(46,158,99,.22)',
});
atLegacy('.card:hover .ops', {
    opacity: '1',
});
atLegacy('.spacer', {
    flex: '0 0 auto',
    alignSelf: 'stretch',
    minHeight: '24px',
});
atLegacy('.card.cur', {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 1px var(--accent-soft) inset',
});
