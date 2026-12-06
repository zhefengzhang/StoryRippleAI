/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**批注栏的双 tab 与创作对话流：工作台尾部「＋」行、动作卡**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 工作台列表尾部的「＋」行与空态引导 */
atLegacy('.d-addrow', {
    display: 'flex',
    gap: '10px',
    alignItems: 'baseline',
    width: '100%',
    padding: '14px 26px',
    border: '0',
    borderTop: '1px dashed var(--line)',
    background: 'none',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--info)',
    cursor: 'pointer',
    textAlign: 'left',
});
atLegacy('.d-addrow:hover', {
    background: 'var(--wash)',
    color: 'var(--accent)',
});
atLegacy('.d-addrow span', {
    fontSize: '11px',
    color: 'var(--ink3)',
});
atLegacy('.dguide', {
    display: 'grid',
    justifyItems: 'start',
    gap: '8px',
    padding: '36px 26px',
});
atLegacy('.dguide b', {
    fontSize: '15px',
    color: 'var(--ink)',
    fontFamily: 'var(--serif)',
    fontWeight: '400',
});
atLegacy('.dguide span', {
    fontSize: '12px',
    color: 'var(--ink3)',
});
atLegacy('.dguide .act', {
    marginTop: '6px',
});
/* 旧批注栏的「批注／创作」双 tab（`.ar-tabs`、`.ar-tab-b` 及其 `+`／`.on`／`:hover`）已删：零产出者、页面实测 0。
   下面那条 `.ar-quotes.off` 等一组的成员（`ar-note`／`ar-chat`／`ar-sk`／`ar-skchip`／`ar-quotes`）里
   `ar-quotes` 是活的（`shell/aiRail.ts`）·整条保留不动。 */
/* 这一条原本把五个弹出块的 `off` 写在一起·其中 `.ar-sk.off` 与 `.ar-skchip.off` 已随 M5-4 换符号
   拆进 `shell/railPicker.css.ts`（屏件里各自的 `&.off`）：它们按旧字面量写会命不到。
   注：这类「多族共用一条」的选择器是换符号时最容易漏的一处——只换其中两族就会剩下三族还在、
   看起来没删干净·但已换的那两族默默失效（实测：芯片行常占位·输入框那块撑高 8px·面板跟着上移）。 */
atLegacy('.ar-note.off,.ar-chat.off,.ar-quotes.off', {
    display: 'none',
});
atLegacy('.ar-chat', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
    padding: '10px 12px',
});
atLegacy('.ch-it', {
    marginBottom: '12px',
});
atLegacy('.ch-me,.ch-ai', {
    maxWidth: '96%',
    padding: '8px 10px',
    borderRadius: '6px',
    fontSize: '13px',
    lineHeight: '1.7',
});
atLegacy('.ch-me', {
    marginLeft: 'auto',
    background: 'var(--accent-soft)',
    borderRadius: '8px 2px 2px 8px',
});
atLegacy('.ch-ai', {
    background: 'var(--wash)',
    borderRadius: '2px 8px 8px 2px',
});
atLegacy('.ch-who', {
    fontSize: '10px',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
    marginBottom: '3px',
    fontFamily: 'var(--sans)',
});
atLegacy('.ch-tx', {
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ch-empty', {
    padding: '14px 12px',
    fontSize: '12px',
    color: 'var(--ink3)',
    lineHeight: '1.75',
    textAlign: 'center',
});
atLegacy('.ch-empty b', {
    display: 'block',
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--ink2)',
    marginBottom: '3px',
    letterSpacing: '.01em',
});
atLegacy('.ch-empty span', {
    display: 'block',
    fontSize: '11px',
    lineHeight: '1.8',
    color: 'var(--ink3)',
});
atLegacy('.ch-empty > b + span', {
    marginBottom: '10px',
});
/* `.ch-egs`（含 `span`／`span::before`）已删：零产出者。 */
atLegacy('.ar-chat.dim .ch-empty', {
    opacity: '0',
    visibility: 'hidden',
});
atLegacy('.ch-empty code', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--accent)',
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
    borderRadius: '3px',
    padding: '0 4px',
    margin: '0 1px',
});
/* 旧「动作卡」一族（`.ch-card` 及 `.done`／`.ch-card-h` 及 `b`／`.done .ch-card-h b`／`.ch-card-t`／`.ch-card-s`／
   `.ch-card-a` 及 `.act`）已删：`ch-card*` 零产出者、页面实测 0——对话流里的动作卡现在没这一型。 */
