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

/* 已引用的 skill：输入框上方一枚 chip（一次一枚，语义＝这一段话挂谁的口径） */
atLegacy('.ar-skchip', {
    padding: '0 0 6px',
});
atLegacy('.skc', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    maxWidth: '100%',
    border: '1px solid var(--accent)',
    borderRadius: '999px',
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
    fontSize: '11px',
    lineHeight: '1',
    padding: '4px 4px 4px 8px',
});
atLegacy('.skc i', {
    flex: 'none',
    color: 'var(--accent)',
    fontStyle: 'normal',
    fontSize: '9px',
    lineHeight: '1',
});
atLegacy('.skc b', {
    fontWeight: '600',
    whiteSpace: 'nowrap',
});
atLegacy('.skc em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: '0',
});
atLegacy('.skx', {
    flex: 'none',
    width: '16px',
    height: '16px',
    border: '0',
    borderRadius: '50%',
    background: 'transparent',
    color: 'var(--ink3)',
    cursor: 'pointer',
    fontSize: '10px',
    lineHeight: '1',
    padding: '0',
});
atLegacy('.skx:hover', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
});
/* / 选择器：贴在输入框上沿向上弹（会话框下部），一屏 5 条、可滚 */
atLegacy('.ar-inwrap', {
    position: 'relative',
});
atLegacy('.ar-sk', {
    position: 'absolute',
    left: '0',
    right: '0',
    bottom: '100%',
    marginBottom: '6px',
    zIndex: '40',
    border: '1px solid var(--line2)',
    borderRadius: '8px',
    background: 'var(--layer)',
    boxShadow: '0 12px 30px var(--shade)',
    overflow: 'hidden',
});
atLegacy('.ar-sk-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    padding: '7px 10px 6px',
    borderBottom: '1px solid var(--line)',
    fontSize: '11px',
    color: 'var(--ink2)',
    letterSpacing: '.02em',
});
atLegacy('.ar-sk-h em', {
    marginLeft: 'auto',
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    flex: 'none',
    maxWidth: '55%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.ar-sk-l', {
    maxHeight: '244px',
    overflow: 'auto',
    padding: '3px 3px 7px',
    WebkitMaskImage: 'linear-gradient(#000 calc(100% - 13px),transparent)',
    maskImage: 'linear-gradient(#000 calc(100% - 13px),transparent)',
});
atLegacy('.ar-sk-i', {
    display: 'grid',
    gridTemplateColumns: '1fr auto',
    gridTemplateAreas: '"n a" "d d"',
    gap: '1px 8px',
    width: '100%',
    textAlign: 'left',
    border: '0',
    borderRadius: '5px',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    padding: '6px 8px',
    cursor: 'pointer',
});
atLegacy('.ar-sk-i.on', {
    background: 'var(--accent-soft)',
    boxShadow: 'inset 2px 0 0 var(--accent)',
});
atLegacy('.ar-sk-n', {
    gridArea: 'n',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.ar-sk-i.on .ar-sk-n', {
    color: 'var(--accent)',
});
atLegacy('.ar-sk-a', {
    gridArea: 'a',
    fontSize: '11px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.ar-sk-i.on .ar-sk-a', {
    color: 'var(--ink2)',
});
atLegacy('.ar-sk-d', {
    gridArea: 'd',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.55',
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
});
atLegacy('.ar-sk-i.on .ar-sk-d', {
    color: 'var(--ink2)',
});
atLegacy('.ar-sk-none', {
    padding: '13px 10px',
    fontSize: '11px',
    color: 'var(--ink3)',
    lineHeight: '1.7',
    textAlign: 'center',
});
atLegacy('.ar-sk-f', {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '2px 8px',
    padding: '5px 10px',
    borderTop: '1px solid var(--line)',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
});
atLegacy('.ar-sk-f b', {
    marginLeft: 'auto',
    fontFamily: 'var(--mono)',
    fontWeight: '400',
});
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
