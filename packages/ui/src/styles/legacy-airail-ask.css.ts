/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**右侧 AI 栏的交给会话：序号浮层、回执提醒、处理区、会话清单与绑定**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { createGlobalVar } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 序号详情浮层：fixed 跟着芯片走，收在视口里 */
atLegacy('.ar-qpop', {
    position: 'fixed',
    zIndex: '95',
    width: 'min(300px,calc(100vw - 24px))',
    maxHeight: 'min(320px,60vh)',
    overflow: 'auto',
    padding: '9px 11px',
    border: '1px solid var(--line2)',
    borderRadius: '9px',
    background: 'var(--layer)',
    boxShadow: '0 10px 26px var(--shade)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
});
atLegacy('.ar-qpop[hidden]', {
    display: 'none',
});
atLegacy('.aq-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    flexWrap: 'wrap',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
});
atLegacy('.aq-h b', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
    fontSize: 'var(--fs2)',
});
atLegacy('.aq-h em', {
    marginLeft: 'auto',
    fontStyle: 'normal',
    fontSize: '10px',
    padding: '1px 6px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.aq-q', {
    margin: '7px 0 5px',
    padding: '4px 8px',
    borderLeft: '2px solid var(--accent)',
    background: 'var(--layer3)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.7',
    color: 'var(--ink2)',
    maxHeight: '96px',
    overflow: 'auto',
});
atLegacy('.aq-c', {
    fontSize: 'var(--fs2)',
    lineHeight: '1.75',
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
    maxHeight: '150px',
    overflow: 'auto',
});
atLegacy('.aq-t', {
    marginTop: '6px',
    fontSize: '10px',
    color: 'var(--ink3)',
});
/* AI 回执提醒：页面左上角一条一条弹（点一条跳到对应批注）·压在顶栏下面，不挡导航 */
atLegacy('.ai-flash', {
    position: 'fixed',
    left: '12px',
    top: '74px',
    zIndex: '90',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxWidth: 'min(360px,70vw)',
});
atLegacy('.ai-flash-i', {
    display: 'block',
    textAlign: 'left',
    border: '1px solid var(--line2)',
    borderLeft: '3px solid var(--info)',
    borderRadius: '8px',
    background: 'var(--layer)',
    color: 'var(--ink2)',
    padding: '8px 12px',
    boxShadow: '0 10px 30px var(--shade)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    cursor: 'pointer',
});
atLegacy('.ai-flash-i:hover', {
    borderColor: 'var(--ink3)',
});
atLegacy('.ai-flash-i:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '2px',
});
atLegacy('.ai-flash-i b', {
    display: 'block',
    color: 'var(--ink)',
    fontWeight: '600',
    marginBottom: '2px',
});
atLegacy('.ai-flash-i > span', {
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    lineHeight: '1.6',
});
/* 这批被处理的批注序号：点哪个跳哪条 */
atLegacy('.ai-flash-ids', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    margin: '5px 0 3px',
});
atLegacy('.ai-flash-id', {
    flex: 'none',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--layer3)',
    color: 'var(--accent)',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    lineHeight: '1',
    padding: '3px 7px',
    cursor: 'pointer',
});
atLegacy('.ai-flash-id:hover', {
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
});
atLegacy('.ai-flash-id:focus-visible', {
    outline: '1px solid var(--accent)',
    outlineOffset: '1px',
});
atLegacy('.stale', {
    fontSize: 'var(--fs1)',
    color: 'var(--warn)',
    margin: '4px 0',
});
/* 「交给 AI」处理区：七彩渐变描边；等回执时渐变沿边框环状流动（.wait） */
createGlobalVar('--aiang', { syntax: '<angle>', inherits: false, initialValue: '0deg' });
atLegacy('.ar-ai', {
    position: 'relative',
    margin: '8px 10px 10px',
    border: '0',
    borderRadius: '12px',
    background: 'var(--layer2)',
    padding: '10px',
});
atLegacy('.ar-ai::before', {
    content: "''",
    position: 'absolute',
    inset: '0',
    borderRadius: 'inherit',
    padding: '1.5px',
    pointerEvents: 'none',
    background: 'conic-gradient(from var(--aiang),#ff6b6b,#ffc861,#7bd88f,#4cc9f0,#9b7bff,#ff6b6b)',
    WebkitMask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    mask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
    maskComposite: 'exclude',
});
atLegacy('.ar-ai.wait::before', {
    animation: 'aiang 2.6s linear infinite',
});
globalKeyframes('aiang', {
    to: {
        vars: {
            '--aiang': '360deg',
        },
    },
});
atLegacy('.ar-ai-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginBottom: '6px',
    flexWrap: 'nowrap',
});
atLegacy('.ar-ai-h b', {
    color: 'var(--ink2)',
    minWidth: '0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
/* 会话清单刷新：页面只在启动时取一次，重启 dsh 后要能手动拉新的 */
atLegacy('.ar-sf', {
    flex: 'none',
    marginLeft: 'auto',
    width: '24px',
    height: '24px',
    display: 'grid',
    placeItems: 'center',
    padding: '0',
    border: '0',
    borderRadius: '5px',
    background: 'transparent',
    color: 'var(--ink3)',
    cursor: 'pointer',
    transition: 'color .18s,background .18s',
});
atLegacy('.ar-sf svg', {
    width: '13px',
    height: '13px',
    display: 'block',
});
atLegacy('.ar-sf:hover', {
    color: 'var(--accent)',
    background: 'var(--accent-soft)',
});
atLegacy('.ar-sf.on', {
    color: 'var(--accent)',
});
atLegacy('.ar-sf.on svg', {
    animation: 'ar-spin .8s linear infinite',
});
globalKeyframes('ar-spin', {
    to: {
        transform: 'rotate(360deg)',
    },
});
/* 交给谁：下拉＋绑定／解绑（原来这一行只有绑定结果和一句「待落端点」提示） */
atLegacy('.ar-sess', {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    margin: '0 0 8px',
});
atLegacy('.ar-sess select', {
    flex: '1',
    minWidth: '0',
    height: '26px',
    padding: '0 6px',
    border: '1px solid var(--line2)',
    borderRadius: '7px',
    background: 'var(--layer3)',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
});
atLegacy('.ar-sess select:disabled', {
    opacity: '.5',
});
atLegacy('.ar-sess .act', {
    flex: 'none',
    height: '26px',
    padding: '0 9px',
    fontSize: 'var(--fs1)',
});
atLegacy('.ar-acts', {
    display: 'flex',
    gap: '6px',
    marginTop: '7px',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
});
atLegacy('.ar-hint', {
    marginTop: '6px',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
});
atLegacy('.chip.new', {
    borderStyle: 'dashed',
    color: 'var(--accent)',
});
