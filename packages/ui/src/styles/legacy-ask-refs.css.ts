/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**对话流里的 skill 引用、/ 选择器、@ 引用面板与徽章**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 已引用 skill 那一族（旧 `.ar-skchip`／`.skc` 及 `i`／`b`／`em`／`.skx` 及 `:hover`）与 `/`·`@` 两套
   面板共用的外壳那一族（旧 `.ar-sk`／`.ar-sk-h` 及 `em`／`.ar-sk-l`／`.ar-sk-i` 及 `.on`／`.ar-sk-n`／
   `.ar-sk-a`／`.ar-sk-d`／`.ar-sk-none`／`.ar-sk-f` 及 `b`）已随 M5-4 换符号迁进 `shell/railPicker.css.ts`。
   注：这一族被 `skillPicker.ts`（`/`）与 `atPicker.ts`＋`atView.ts`（`@`）两边共用·所以四个产出点一起换。
   `.ar-inwrap` 已在 `shell/aiRail.css.ts`（`inputWrap`）。本件剩下的 `.ar-at`／`.at-crumb`／`.at-cb`／
   `.at-pick`／`.at-i` 属 `@` 那一族·本轮不换。 */
/* @ 引用面板：面包屑＋每项右侧一枚「引用」（点主体＝往下钻，点这枚＝就引这一级） */
atLegacy('.ar-sk.ar-at .ar-sk-h', {
    padding: '6px 8px 5px',
    gap: '2px',
});
atLegacy('.at-crumb', {
    display: 'flex',
    alignItems: 'center',
    gap: '1px',
    flexWrap: 'wrap',
    minWidth: '0',
});
atLegacy('.at-cb', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: '11px',
    lineHeight: '1.6',
    padding: '1px 4px',
    borderRadius: '3px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    maxWidth: '132px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.at-cb:hover', {
    color: 'var(--accent)',
    background: 'var(--layer3)',
});
atLegacy('.at-cb.on', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.at-crumb i', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontSize: '10px',
    opacity: '.55',
});
atLegacy('.ar-sk-i.at-i', {
    gridTemplateColumns: '1fr auto',
    gridTemplateAreas: '"n p" "d p"',
    padding: '5px 8px',
    cursor: 'pointer',
});
atLegacy('.at-i .ar-sk-d', {
    lineHeight: '1.5',
    WebkitLineClamp: '1',
});
atLegacy('.at-pick', {
    gridArea: 'p',
    alignSelf: 'center',
    justifySelf: 'end',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'transparent',
    color: 'var(--ink3)',
    font: 'inherit',
    fontSize: '10px',
    lineHeight: '1',
    padding: '3px 8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    flex: 'none',
});
atLegacy('.at-pick:hover', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
    background: 'var(--accent-soft)',
});
atLegacy('.ar-sk-i.on .at-pick', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
});
/* 对话里的 @引用 徽章（可多枚并排） */
atLegacy('.ch-rf', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    margin: '0 4px 5px 0',
    padding: '2px 7px',
    borderRadius: '999px',
    border: '1px dashed var(--line2)',
    background: 'var(--layer2)',
    fontSize: '10px',
    color: 'var(--ink2)',
    lineHeight: '1.6',
    maxWidth: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    verticalAlign: 'top',
});
atLegacy('.ch-rf i', {
    flex: 'none',
    fontStyle: 'normal',
    color: 'var(--info)',
    fontSize: '10px',
    fontFamily: 'var(--mono)',
});
atLegacy('.ch-rf em', {
    flex: 'none',
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
    fontSize: '9px',
    marginLeft: '1px',
});
/* 对话里那条消息挂了哪个 skill */
atLegacy('.ch-sk', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    margin: '0 0 5px',
    padding: '2px 7px',
    borderRadius: '999px',
    border: '1px solid var(--line2)',
    background: 'var(--layer2)',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
    maxWidth: '100%',
});
atLegacy('.ch-sk i', {
    flex: 'none',
    fontStyle: 'normal',
    color: 'var(--accent)',
    fontSize: '8px',
});
atLegacy('.ch-sk em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    color: 'var(--ink3)',
    opacity: '.8',
    marginLeft: '2px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
