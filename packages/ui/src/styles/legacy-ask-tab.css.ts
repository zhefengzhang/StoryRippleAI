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
/* 批注栏双 tab：批注（原有）／创作（v2 对话流） */
atLegacy('.ar-tabs', {
    display: 'inline-flex',
    border: '1px solid var(--line2)',
    borderRadius: '6px',
    overflow: 'hidden',
    marginLeft: '8px',
    flex: 'none',
});
atLegacy('.ar-tab-b', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    padding: '4px 12px',
    cursor: 'pointer',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
    flex: 'none',
});
atLegacy('.ar-tab-b + .ar-tab-b', {
    borderLeft: '1px solid var(--line)',
});
atLegacy('.ar-tab-b.on', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.ar-tab-b:hover', {
    color: 'var(--ink)',
});
atLegacy('.ar-note.off,.ar-chat.off,.ar-sk.off,.ar-skchip.off,.ar-quotes.off', {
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
atLegacy('.ch-egs', {
    margin: '2px auto 0',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0 12px',
    textAlign: 'left',
    width: 'fit-content',
    maxWidth: '100%',
});
atLegacy('.ch-egs span', {
    color: 'var(--ink3)',
    fontSize: '11px',
    lineHeight: '1.75',
});
atLegacy('.ch-egs span::before', {
    content: '"·"',
    color: 'var(--line2)',
    marginRight: '6px',
});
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
/* 动作卡：将做（预览）／已做（带打开·撤销）／已撤销 */
atLegacy('.ch-card', {
    marginTop: '7px',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '5px',
    padding: '8px 10px',
});
atLegacy('.ch-card.done', {
    borderColor: 'rgba(63,122,85,.45)',
});
atLegacy('.ch-card-h', {
    display: 'flex',
    gap: '7px',
    alignItems: 'baseline',
    flexWrap: 'wrap',
});
atLegacy('.ch-card-h b', {
    fontSize: '12px',
    color: 'var(--ink)',
    whiteSpace: 'nowrap',
});
atLegacy('.ch-card.done .ch-card-h b', {
    color: 'var(--ok)',
});
atLegacy('.ch-card-t', {
    fontSize: '12px',
    color: 'var(--ink)',
    fontFamily: 'var(--serif)',
    minWidth: '0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.ch-card-s', {
    fontSize: '11px',
    color: 'var(--ink3)',
    marginTop: '3px',
    lineHeight: '1.6',
});
atLegacy('.ch-card-a', {
    display: 'flex',
    gap: '6px',
    justifyContent: 'flex-end',
    marginTop: '8px',
});
atLegacy('.ch-card-a .act', {
    fontSize: '11px',
    padding: '3px 10px',
});
