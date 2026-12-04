/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**新建作品：入口与作品信息表单（含取色器）**这一段。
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

/* ---------- 书库底部：新建作品入口 ---------- */
/* 新建作品：渐变描边 + 圆形加号 + 右箭头，hover 抬一下（书库这块唯一的「往里走」动作） */
atLegacy('.bknewgo', {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    width: '100%',
    marginTop: '6px',
    padding: '9px 10px',
    border: '0',
    borderRadius: '8px',
    background: 'linear-gradient(100deg,rgba(122,79,128,.10),rgba(63,98,133,.13))',
    color: 'var(--ink2)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'transform .18s,box-shadow .18s,background .18s',
});
atLegacy('.bknewgo::before', {
    content: "''",
    position: 'absolute',
    inset: '0',
    borderRadius: 'inherit',
    padding: '1px',
    pointerEvents: 'none',
    background: 'linear-gradient(100deg,var(--accent),var(--info))',
    opacity: '.68',
    transition: 'opacity .18s',
    WebkitMask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    mask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
    maskComposite: 'exclude',
});
atLegacy('.bknewgo i', {
    flex: 'none',
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    background: 'linear-gradient(140deg,var(--accent),var(--info))',
    color: '#fff',
    fontStyle: 'normal',
    fontSize: '13px',
    lineHeight: '1',
    boxShadow: '0 2px 7px rgba(122,79,128,.32)',
});
atLegacy('.bknewtx', {
    flex: '1',
    minWidth: '0',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    textAlign: 'left',
});
atLegacy('.bknewtx b', {
    fontWeight: '600',
    color: 'var(--ink)',
    fontSize: '12.5px',
    letterSpacing: '.02em',
});
atLegacy('.bknewtx em', {
    fontStyle: 'normal',
    fontSize: '9.5px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.bknewar', {
    flex: 'none',
    color: 'var(--ink3)',
    fontSize: '13px',
    lineHeight: '1',
    transition: 'transform .18s,color .18s',
});
atLegacy('.bknewgo:hover', {
    transform: 'translateY(-1px)',
    boxShadow: '0 7px 20px rgba(122,79,128,.18)',
    background: 'linear-gradient(100deg,rgba(122,79,128,.17),rgba(63,98,133,.20))',
});
atLegacy('.bknewgo:hover::before', {
    opacity: '1',
});
atLegacy('.bknewgo:hover .bknewar', {
    transform: 'translateX(3px)',
    color: 'var(--accent)',
});
atLegacy('.bknewgo:active', {
    transform: 'translateY(0)',
});
/* ---------- 新建作品：作品信息表单（照起点／番茄的建书页） ---------- */
atLegacy('.toast', {
    zIndex: '200',
});
/* 提示条要压在表单遮罩（120）之上，否则"标签最多选 5 个"看不见 */
atLegacy('.nbk', {
    position: 'fixed',
    inset: '0',
    zIndex: '120',
    display: 'grid',
    placeItems: 'center',
    padding: '22px',
    background: 'rgba(26,21,16,.40)',
    backdropFilter: 'blur(1.5px)',
});
atLegacy('.nbk-card', {
    width: 'min(780px,100%)',
    maxHeight: 'calc(100vh - 44px)',
    overflow: 'auto',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '14px',
    boxShadow: '0 26px 70px rgba(24,20,16,.35)',
    fontFamily: 'var(--sans)',
});
atLegacy('.nbk-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '10px',
    padding: '14px 20px 12px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.nbk-h b', {
    fontSize: '15px',
    letterSpacing: '.04em',
    color: 'var(--ink)',
});
atLegacy('.nbk-h em', {
    fontStyle: 'normal',
    fontSize: '11px',
    color: 'var(--ink3)',
});
atLegacy('.nbk-x', {
    marginLeft: 'auto',
    alignSelf: 'center',
    width: '26px',
    height: '26px',
    border: '1px solid transparent',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--ink3)',
    fontSize: '12px',
    lineHeight: '1',
    cursor: 'pointer',
});
atLegacy('.nbk-x:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--line2)',
    background: 'var(--layer2)',
});
atLegacy('.nbk-body', {
    display: 'grid',
    gridTemplateColumns: '196px minmax(0,1fr)',
    gap: '22px',
    padding: '18px 20px 16px',
});
atLegacy('.nbk-left', {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
});
atLegacy('.nbk-cov', {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    width: '100%',
    aspectRatio: '3/4',
    padding: '18px 14px',
    borderRadius: '10px',
    textAlign: 'center',
    color: 'var(--cov-ink,#fff)',
    overflow: 'hidden',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.16),0 12px 26px rgba(24,20,16,.20)',
});
atLegacy('.nbk-cov::after', {
    content: "''",
    position: 'absolute',
    inset: '0',
    background: 'linear-gradient(200deg,rgba(255,255,255,.18),transparent 48%)',
    pointerEvents: 'none',
});
atLegacy('.nbk-cov b', {
    position: 'relative',
    fontSize: '17px',
    lineHeight: '1.4',
    fontWeight: '600',
    letterSpacing: '.03em',
    maxHeight: '4.2em',
    overflow: 'hidden',
    wordBreak: 'break-word',
});
atLegacy('.nbk-cov .nbk-ca', {
    position: 'relative',
    fontSize: '11.5px',
    letterSpacing: '.08em',
    opacity: '.82',
});
atLegacy('.nbk-cov em', {
    position: 'relative',
    fontStyle: 'normal',
    fontSize: '9.5px',
    letterSpacing: '.1em',
    opacity: '.58',
});
atLegacy('.nbk-covtools', {
    display: 'flex',
    flexDirection: 'column',
    gap: '7px',
    marginTop: '2px',
});
atLegacy('.nbk-swatches', {
    display: 'flex',
    gap: '5px',
    justifyContent: 'center',
    flexWrap: 'wrap',
});
atLegacy('.nbk-sw', {
    width: '22px',
    height: '22px',
    padding: '0',
    border: '1px solid rgba(0,0,0,.14)',
    borderRadius: '6px',
    cursor: 'pointer',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.28)',
    transition: 'transform .15s,outline-color .15s',
    outline: '2px solid transparent',
    outlineOffset: '2px',
});
atLegacy('.nbk-sw:hover', {
    transform: 'translateY(-1px)',
});
atLegacy('.nbk-sw.on', {
    outlineColor: 'var(--accent)',
});
/* 第 6 枚＝自定义：彩虹底＋加号，点开系统取色器（input 透明铺满） */
atLegacy('.nbk-swc', {
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    overflow: 'hidden',
    background: 'conic-gradient(from 210deg,#ff6b6b,#ffc861,#7bd88f,#4cc9f0,#9b7bff,#ff6b6b)',
});
atLegacy('.nbk-swc i', {
    fontStyle: 'normal',
    fontSize: '13px',
    lineHeight: '1',
    color: '#fff',
    textShadow: '0 1px 2px rgba(0,0,0,.45)',
    pointerEvents: 'none',
});
atLegacy('.nbk-swc input', {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    margin: '0',
    padding: '0',
    border: '0',
    opacity: '0',
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none',
});
atLegacy('.nbk-up', {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    border: '1px dashed var(--line2)',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--ink3)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '10.5px',
    padding: '5px 8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'border-color .15s,color .15s',
});
atLegacy('.nbk-up em', {
    fontStyle: 'normal',
    fontSize: '9px',
    opacity: '.72',
});
atLegacy('.nbk-up:hover', {
    borderColor: 'var(--accent)',
    color: 'var(--ink2)',
});
atLegacy('.nbk-right', {
    display: 'flex',
    flexDirection: 'column',
    gap: '11px',
    minWidth: '0',
});
atLegacy('.nbk-f', {
    display: 'grid',
    gridTemplateColumns: '78px minmax(0,1fr) auto',
    alignItems: 'center',
    gap: '10px',
    minWidth: '0',
});
atLegacy('.nbk-f>span', {
    fontSize: '11.5px',
    color: 'var(--ink2)',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
});
atLegacy('.nbk-f>em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '9.5px',
    color: 'var(--ink3)',
    minWidth: '38px',
    textAlign: 'right',
});
atLegacy('.nbk-f .inl', {
    width: '100%',
    minWidth: '0',
});
atLegacy('.nbk-req', {
    color: 'var(--warn)',
    fontWeight: '600',
});
atLegacy('.nbk-areaf', {
    alignItems: 'start',
});
atLegacy('.nbk-areaf>span', {
    paddingTop: '7px',
});
atLegacy('.nbk-areaf textarea', {
    resize: 'vertical',
    minHeight: '64px',
    lineHeight: '1.65',
});
atLegacy('.nbk-areaf>em', {
    alignSelf: 'end',
    paddingBottom: '4px',
});
atLegacy('.nbk-seg', {
    display: 'inline-flex',
    gap: '0',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    overflow: 'hidden',
    width: 'fit-content',
});
atLegacy('.nbk-sb', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: '11.5px',
    padding: '4px 14px',
    cursor: 'pointer',
    borderRight: '1px solid var(--line)',
    transition: 'background .15s,color .15s',
});
atLegacy('.nbk-sb:last-child', {
    borderRight: '0',
});
atLegacy('.nbk-sb:hover', {
    color: 'var(--ink)',
    background: 'var(--layer2)',
});
atLegacy('.nbk-sb.on,.nbk-sb[aria-pressed="true"]', {
    background: 'var(--accent)',
    color: '#fff',
});
atLegacy('.nbk-chips', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '5px',
    minWidth: '0',
});
atLegacy('.nbk-chip', {
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: '11px',
    padding: '3px 10px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all .15s',
});
atLegacy('.nbk-chip:hover', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
atLegacy('.nbk-chip.on', {
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
});
atLegacy('.nbk-count', {
    display: 'block',
    fontStyle: 'normal',
    fontSize: '9.5px',
    color: 'var(--ink3)',
    marginTop: '3px',
    fontFamily: 'var(--mono)',
});
atLegacy('.nbk-f2', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 20px',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer2)',
});
atLegacy('.nbk-err', {
    flex: '1',
    minWidth: '0',
    fontSize: '11px',
    color: 'var(--warn)',
});
atLegacy('.nbk-body', {
    '@media': {
        '(max-width:660px)': {
            gridTemplateColumns: '1fr',
            gap: '14px',
        },
    },
});
atLegacy('.nbk-left', {
    '@media': {
        '(max-width:660px)': {
            flexDirection: 'row',
            alignItems: 'center',
            gap: '12px',
        },
    },
});
atLegacy('.nbk-cov', {
    '@media': {
        '(max-width:660px)': {
            width: '104px',
            flex: 'none',
        },
    },
});
atLegacy('.nbk-tip', {
    '@media': {
        '(max-width:660px)': {
            textAlign: 'left',
        },
    },
});
atLegacy('.nbk-f', {
    '@media': {
        '(max-width:660px)': {
            gridTemplateColumns: '70px minmax(0,1fr) auto',
        },
    },
});
/* 等待回执的小转圈（卡内） */
atLegacy('.ch-spin', {
    display: 'inline-block',
    width: '13px',
    height: '13px',
    borderRadius: '50%',
    border: '2px solid var(--line2)',
    borderTopColor: 'var(--accent)',
    animation: 'chspin .8s linear infinite',
});
globalKeyframes('chspin', {
    to: {
        transform: 'rotate(360deg)',
    },
});
atLegacy('.ch-card.sent .ch-card-h b', {
    color: 'var(--accent)',
});
