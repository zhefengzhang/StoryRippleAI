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
/* `.chip.ext` 已删（代码与页面两侧都零命中）。 */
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
/* 旧「曲线与尺／横向拖动轨道／卡流」整段已删（`.curve` 及 `canvas`／`.cap`、`.legend2` 及 `i`、
   `.ruler` 及 `.ch`／`.ch.on`、`.scroller`（含 `.grabbing`）、`.track`、`.card` 一族（含 `.gstart::before`／
   `.ops`／`.h .stg`／`.h .bacc` 三条／`:hover .ops`／`.cur`）、`.spacer`）：按挂法搜与全仓字符串都零产出者，
   且在 desk／assets 两个页面上实测命中均为 0——新平台的曲线在剧情面（`plot/` 屏件）、卡流在资产屏
   （`assets/assetsView.css.ts`），都不用这些旧类名。 */
