/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**右侧 AI 栏的栏体：开／收、栏宽可拖、清空记录、三组计数开关**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- C 右侧常驻：AI 批注栏（整栏可收起·收起后右边缘只留一枚竖标签） ---------- */
atLegacy('.wrap', {
    transition: 'grid-template-columns .2s cubic-bezier(.4,0,.2,1)',
});
/* 开／收栏的过渡里栏宽是中间值，栏里的字会竖排：这一段先压住栏内容，宽度到位再出现 */
atLegacy('body.rail-anim #airail>*', {
    visibility: 'hidden',
});
atLegacy('body[data-rail="on"] .wrap', {
    gridTemplateColumns: '186px minmax(0,1fr) var(--railw)',
});
atLegacy('body[data-rail="off"] .wrap', {
    gridTemplateColumns: '186px minmax(0,1fr) var(--railtab)',
});
atLegacy('body[data-win="desk"][data-rail="on"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr) var(--railw)',
});
atLegacy('body[data-win="desk"][data-rail="off"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr) var(--railtab)',
});
atLegacy('body[data-win="desk"] .nav', {
    display: 'none',
});
atLegacy('#airail', {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '0',
    minWidth: '0',
    borderLeft: '1px solid var(--line)',
    background: 'var(--layer)',
});
/* 收起：整栏从版面上退掉（入口在顶栏 #ai-btn·不再贴一枚竖标签） */
atLegacy('body[data-rail="off"] #airail', {
    background: 'transparent',
    borderLeft: 'none',
});
atLegacy('body[data-rail="off"] #airail>*', {
    display: 'none',
});
globalKeyframes('aipop', {
    '0%': {
        boxShadow: '0 0 0 0 rgba(150,101,28,.45)',
    },
    '100%': {
        boxShadow: '0 0 0 12px rgba(150,101,28,0)',
    },
});
/* 顶栏的 AI 会话钮：图标＋两枚计数（朱＝待处理批注·蓝＝在等 AI 回件）·两种状态各有动画 */
atLegacy('#tools #ai-btn', {
    position: 'relative',
    width: '31px',
    height: '27px',
    padding: '0',
    flex: 'none',
    marginRight: '7px',
});
atLegacy('#ai-btn svg', {
    width: '17px',
    height: '17px',
    display: 'block',
    margin: '0 auto',
});
atLegacy('#ai-btn .ai-dot', {
    fill: 'currentColor',
    stroke: 'none',
    opacity: '0',
});
atLegacy('#ai-btn .ai-b', {
    position: 'absolute',
    top: '-3px',
    right: '-4px',
    minWidth: '14px',
    height: '14px',
    lineHeight: '14px',
    padding: '0 3px',
    borderRadius: '99px',
    font: '700 9.5px/14px var(--mono)',
    textAlign: 'center',
    color: '#fdf7ee',
    background: 'var(--warn)',
    display: 'none',
});
atLegacy('#ai-btn.st-todo .ai-b.todo', {
    display: 'block',
});
atLegacy('#ai-btn.st-todo svg', {
    animation: 'aitodo 2.2s ease-in-out infinite',
});
atLegacy('#ai-btn.on', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
});
atLegacy('#ai-btn.pulse', {
    animation: 'aipop 1s ease-out 2',
});
globalKeyframes('aitodo', {
    '0%,100%': {
        color: 'var(--ink2)',
    },
    '45%': {
        color: 'var(--warn)',
    },
});
atLegacy('#ai-btn.st-todo svg,#ai-btn.pulse', {
    '@media': {
        '(prefers-reduced-motion: reduce)': {
            animation: 'none',
        },
    },
});
/* 栏宽可拖：拖这一栏的左边缘（railw 一处算·曲线跟着重画） */
atLegacy('.ar-rz', {
    position: 'absolute',
    left: '-3px',
    top: '0',
    bottom: '0',
    width: '7px',
    cursor: 'ew-resize',
    zIndex: '3',
});
atLegacy('.ar-rz::after', {
    content: "''",
    position: 'absolute',
    left: '3px',
    top: '0',
    bottom: '0',
    width: '1px',
    background: 'transparent',
    transition: 'background .2s',
});
atLegacy('.ar-rz:hover::after,body.ar-resizing .ar-rz::after', {
    background: 'var(--accent)',
});
atLegacy('body.ar-resizing', {
    cursor: 'ew-resize',
    userSelect: 'none',
});
atLegacy('.ar-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '9px 10px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    flexWrap: 'nowrap',
    minWidth: '0',
});
atLegacy('.ar-h>b', {
    flex: 'none',
    whiteSpace: 'nowrap',
});
atLegacy('.ar-h b', {
    fontSize: 'var(--fs2)',
    letterSpacing: '.1em',
});
atLegacy('.ar-scope', {
    display: 'inline-flex',
    gap: '2px',
    flex: 'none',
});
atLegacy('.ar-metaline', {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 10px 0',
});
atLegacy('.ar-metaline .ar-meta', {
    flex: '0 1 auto',
    minWidth: '0',
    maxWidth: '100%',
    justifyContent: 'center',
    flexWrap: 'wrap',
    borderBottom: '0',
    padding: '0',
});
atLegacy('.ar-scope .sbtn', {
    padding: '3px 8px',
    whiteSpace: 'nowrap',
    flex: 'none',
});
atLegacy('.ar-scope .sbtn:disabled', {
    opacity: '.42',
    cursor: 'default',
});
atLegacy('.ar-fold', {
    flex: '0 0 auto',
    marginLeft: 'auto',
    width: '26px',
    height: '24px',
    display: 'grid',
    placeItems: 'center',
    padding: '0',
    cursor: 'pointer',
    color: 'var(--ink2)',
    background: 'transparent',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
});
atLegacy('.ar-fold svg', {
    width: '14px',
    height: '14px',
    display: 'block',
});
atLegacy('.ar-fold:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--ink3)',
    background: 'var(--layer3)',
});
/* 清空对话记录（只在「对话」面出现）：点两下确认·清完在列表里递撤销 */
atLegacy('.ar-clr', {
    display: 'none',
    flex: '0 0 auto',
    marginLeft: 'auto',
    width: '26px',
    height: '24px',
    padding: '0',
    placeItems: 'center',
    cursor: 'pointer',
    color: 'var(--ink2)',
    background: 'transparent',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
});
atLegacy('.ar-clr.sh', {
    display: 'grid',
});
atLegacy('.ar-clr.sh+.ar-fold', {
    marginLeft: '0',
});
atLegacy('.ar-clr svg', {
    width: '14px',
    height: '14px',
    display: 'block',
});
atLegacy('.ar-clr:hover', {
    color: 'var(--warn)',
    borderColor: 'var(--warn)',
    background: 'var(--layer3)',
});
atLegacy('.ar-clr.armed', {
    color: 'var(--warn)',
    borderColor: 'var(--warn)',
    background: 'rgba(178,58,58,.09)',
    animation: 'clrarm 1s ease-in-out infinite alternate',
});
globalKeyframes('clrarm', {
    from: {
        opacity: '.7',
    },
    to: {
        opacity: '1',
    },
});
atLegacy('.ch-cleared', {
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
    fontSize: 'var(--fs3)',
    color: 'var(--ink2)',
    padding: '2px 2px 9px',
});
atLegacy('.ch-cleared .lnk', {
    background: 'none',
    border: 'none',
    padding: '0',
    font: 'inherit',
    color: 'var(--accent)',
    cursor: 'pointer',
    textDecoration: 'underline',
});
/* 三组计数＝开关（点一下收掉／放回来）：已收口默认收起·不让那几十条收口的把待处理顶下去 */
atLegacy('.ar-meta', {
    display: 'flex',
    gap: '6px',
    padding: '7px 10px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.ar-cnt', {
    font: 'inherit',
    fontSize: 'var(--fs1)',
    letterSpacing: '.06em',
    color: 'var(--ink2)',
    background: 'var(--layer2)',
    whiteSpace: 'nowrap',
    flex: 'none',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    padding: '2px 7px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
});
atLegacy('.ar-cnt::before', {
    content: "''",
    flex: 'none',
    width: '10px',
    height: '10px',
    boxSizing: 'border-box',
    borderRadius: '50%',
});
atLegacy('.ar-cnt.todo::before', {
    border: '1.5px solid var(--warn)',
});
