/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**建章闭环：顶栏忙碌丸、选章条上的待形成章、待形成面**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ================= 建章闭环：待形成章 · 骨架评审台 · 顶栏忙碌丸 =================
   三段是同一个流程：点「＋新章」→ 这一章以「待形成」占住工作台（.pch）→ 骨架落件后原地换成评审台（.sbk2）。
   配色只走纸墨令牌：底＝--on／--layer，线＝--line／--line2，墨＝--ink／2／3，印＝--seal，成＝--ok，候＝--warn。 */
/* 顶栏忙碌丸：不展开批注栏也看得见「AI 在做什么、做了多久」 */
atLegacy('.busypill', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    flex: '0 0 auto',
    height: '26px',
    padding: '0 10px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    letterSpacing: '.02em',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});
atLegacy('.busypill:hover', {
    borderColor: 'var(--seal)',
    color: 'var(--ink)',
});
atLegacy('.busypill>em', {
    fontFamily: 'var(--mono)',
    fontStyle: 'normal',
    fontSize: '10.5px',
    color: 'var(--ink3)',
});
atLegacy('.bdots', {
    display: 'inline-flex',
    gap: '3px',
    flex: 'none',
});
atLegacy('.bdots b', {
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    background: 'var(--seal)',
    opacity: '.3',
    animation: 'bdot 1.25s infinite',
});
atLegacy('.bdots b:nth-child(2)', {
    animationDelay: '.16s',
});
atLegacy('.bdots b:nth-child(3)', {
    animationDelay: '.32s',
});
globalKeyframes('bdot', {
    '0%,70%,100%': {
        opacity: '.22',
        transform: 'translateY(0)',
    },
    '35%': {
        opacity: '1',
        transform: 'translateY(-2px)',
    },
});
/* 选章条上的待形成章：虚线＋一颗呼吸的印点（跟已存在的章区分开，不抢当前章的高亮） */
atLegacy('.cchip.ghost', {
    color: 'var(--ink3)',
    borderStyle: 'dashed',
    borderColor: 'var(--seal)',
    background: 'transparent',
});
atLegacy('.cchip.ghost .cdot', {
    background: 'var(--seal)',
    animation: 'gdot 1.5s ease-in-out infinite',
});
atLegacy('.cchip.ghost:hover', {
    color: 'var(--ink)',
    background: 'var(--wash)',
});
globalKeyframes('gdot', {
    '0%,100%': {
        opacity: '.25',
        transform: 'scale(.7)',
    },
    '50%': {
        opacity: '1',
        transform: 'scale(1)',
    },
});
/* ---------- 待形成面 ---------- */
atLegacy('.pch', {
    maxWidth: '860px',
    margin: '18px auto 0',
    padding: '0 18px 28px',
});
atLegacy('.pch-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
});
atLegacy('.pch-badge', {
    flex: 'none',
    fontSize: '10.5px',
    lineHeight: '1.7',
    padding: '1px 9px',
    borderRadius: '999px',
    letterSpacing: '.06em',
    background: 'var(--seal)',
    color: 'var(--on)',
});
atLegacy('.pch-h>b', {
    fontFamily: 'var(--serif)',
    fontSize: '17px',
    fontWeight: '600',
    letterSpacing: '.04em',
    color: 'var(--ink)',
});
atLegacy('.pch-h>em', {
    fontStyle: 'normal',
    fontSize: '10.5px',
    color: 'var(--ink3)',
});
atLegacy('.pch-h>em span', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
});
atLegacy('.pch-track', {
    display: 'grid',
    gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
    gap: '10px',
    marginTop: '16px',
});
atLegacy('.pch-track', {
    '@media': {
        '(max-width:760px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.pch-step', {
    position: 'relative',
    padding: '10px 12px 10px 32px',
    border: '1px solid var(--line)',
    borderRadius: '9px',
    background: 'var(--layer)',
    minHeight: '64px',
});
atLegacy('.pch-step>i', {
    position: 'absolute',
    left: '11px',
    top: '13px',
    width: '9px',
    height: '9px',
    borderRadius: '50%',
    border: '1.5px solid var(--line2)',
    background: 'transparent',
});
atLegacy('.pch-step>b', {
    display: 'block',
    fontSize: '11.5px',
    fontWeight: '600',
    color: 'var(--ink2)',
    letterSpacing: '.02em',
});
atLegacy('.pch-step>span', {
    display: 'block',
    marginTop: '3px',
    fontSize: '10.5px',
    lineHeight: '1.65',
    color: 'var(--ink3)',
});
atLegacy('.pch-step.on>i', {
    borderColor: 'var(--seal)',
    background: 'var(--seal)',
});
atLegacy('.pch-step.on>b', {
    color: 'var(--ink)',
});
atLegacy('.pch-step.cur', {
    borderColor: 'var(--seal)',
    background: 'rgba(184,64,44,.05)',
});
atLegacy('.pch-step.cur>i', {
    borderColor: 'var(--seal)',
    background: 'transparent',
    animation: 'gdot 1.5s ease-in-out infinite',
});
atLegacy('.pch-wait', {
    display: 'flex',
    gap: '14px',
    alignItems: 'flex-start',
    marginTop: '16px',
    padding: '14px 16px',
    border: '1px solid var(--line)',
    borderRadius: '10px',
    background: 'var(--on)',
});
atLegacy('.pch-orb', {
    flex: 'none',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    marginTop: '2px',
    background: 'conic-gradient(from 0deg,transparent 0deg,var(--seal) 150deg,transparent 230deg)',
    WebkitMask: 'radial-gradient(farthest-side,transparent calc(100% - 3px),#000 0)',
    mask: 'radial-gradient(farthest-side,transparent calc(100% - 3px),#000 0)',
    animation: 'pchor 1.7s linear infinite',
});
globalKeyframes('pchor', {
    to: {
        transform: 'rotate(360deg)',
    },
});
atLegacy('.pch-wt>b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontSize: '13.5px',
    color: 'var(--ink)',
    letterSpacing: '.03em',
});
atLegacy('.pch-wt>span', {
    display: 'block',
    marginTop: '4px',
    fontSize: '11px',
    lineHeight: '1.8',
    color: 'var(--ink2)',
});
atLegacy('.pch-manual', {
    marginTop: '14px',
    border: '1px solid var(--warn)',
    borderRadius: '9px',
    overflow: 'hidden',
    background: 'rgba(150,101,28,.06)',
});
atLegacy('.pch-mh', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 12px',
    borderBottom: '1px solid rgba(150,101,28,.25)',
});
atLegacy('.pch-mh>b', {
    fontSize: '11.5px',
    color: 'var(--ink)',
});
atLegacy('.pch-mh>span', {
    fontSize: '10.5px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
});
atLegacy('.pch-mh>.act', {
    marginLeft: 'auto',
});
atLegacy('.pch-pre', {
    margin: '0',
    padding: '10px 12px',
    maxHeight: '220px',
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    lineHeight: '1.8',
    color: 'var(--ink2)',
});
atLegacy('.pch-acts', {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    marginTop: '16px',
});
atLegacy('.pch-tip', {
    marginTop: '14px',
    fontSize: '10.5px',
    lineHeight: '1.8',
    color: 'var(--ink3)',
});
