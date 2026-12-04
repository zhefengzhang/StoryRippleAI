/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**右侧 AI 栏里的批注行：状态标记、改后对照、方案与回复、各类引用**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 未结：空心环 */
atLegacy('.ar-cnt.hold::before', {
    width: '9px',
    height: '2.5px',
    borderRadius: '2px',
    background: 'var(--park)',
});
/* 暂放：一道短横 */
atLegacy('.ar-cnt.done::before', {
    width: '10px',
    height: '5px',
    borderLeft: '1.5px solid var(--ok)',
    borderBottom: '1.5px solid var(--ok)',
    borderRadius: '0',
    transform: 'rotate(-45deg) translateY(-1px)',
});
/* 已收：对勾 */
atLegacy('.ar-cnt.proc::before', {
    width: '0',
    height: '0',
    borderRadius: '0',
    background: 'none',
    /* 处理中：向右的小三角 */
    borderLeft: '7px solid var(--info)',
    borderTop: '4.5px solid transparent',
    borderBottom: '4.5px solid transparent',
});
atLegacy('.ar-cnt.proc b', {
    color: 'var(--info)',
});
atLegacy('.ar-cnt b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink)',
    minWidth: '1ch',
    textAlign: 'center',
});
atLegacy('.ar-cnt.todo b', {
    color: 'var(--warn)',
});
atLegacy('.ar-cnt.hold b', {
    color: 'var(--park)',
});
atLegacy('.ar-cnt.done b', {
    color: 'var(--ok)',
});
atLegacy('.ar-cnt:hover', {
    borderColor: 'var(--ink3)',
    color: 'var(--ink)',
});
atLegacy('.ar-cnt.on', {
    background: 'var(--layer3)',
    borderColor: 'var(--ink3)',
});
atLegacy('.ar-cnt:not(.on)', {
    background: 'transparent',
    borderStyle: 'dashed',
    opacity: '.7',
});
atLegacy('.ar-list', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
    padding: '8px 10px 14px',
});
atLegacy('.ar-hint', {
    '@media': {
        '(max-height:640px)': {
            display: 'none',
        },
    },
});
atLegacy('#ar-in', {
    '@media': {
        '(max-height:640px)': {
            height: '46px',
        },
    },
});
atLegacy('.ar-grp', {
    margin: '12px 0 6px',
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    borderTop: '1px dashed var(--line)',
    paddingTop: '8px',
});
atLegacy('.nitem', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer2)',
    padding: '9px 10px',
    marginBottom: '8px',
});
atLegacy('.nitem.hold', {
    opacity: '.72',
    borderLeftColor: 'var(--line2)',
});
atLegacy('.nitem .act.rst', {
    color: 'var(--info)',
});
atLegacy('.nitem .act.rst:hover', {
    background: 'rgba(63,98,133,.12)',
    color: 'var(--ink)',
});
atLegacy('.nitem.livehit', {
    outline: '1px solid var(--accent)',
});
atLegacy('.ni-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ni-id', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
});
atLegacy('.ni-loc', {
    fontFamily: 'var(--mono)',
});
atLegacy('.ni-q', {
    margin: '7px 0 4px',
    padding: '5px 8px',
    borderLeft: '2px solid var(--accent)',
    background: 'var(--layer3)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    lineHeight: '1.7',
});
atLegacy('.ni-c', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
    lineHeight: '1.75',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ni-lab', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    margin: '8px 0 4px',
});
atLegacy('.ni-rec', {
    marginTop: '8px',
    paddingTop: '6px',
    borderTop: '1px dashed var(--line)',
});
atLegacy('.ni-tog', {
    border: '0',
    background: 'transparent',
    padding: '0',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    color: 'var(--info)',
    cursor: 'pointer',
});
atLegacy('.ni-tog:hover', {
    textDecoration: 'underline',
});
atLegacy('.ni-rc', {
    display: 'flex',
    gap: '6px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
    marginBottom: '6px',
    flexWrap: 'wrap',
});
atLegacy('.ni-rc b', {
    flex: 'none',
    color: 'var(--info)',
});
atLegacy('.ni-rc span', {
    flex: '1',
    minWidth: '0',
    lineHeight: '1.7',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ni-rc.me b', {
    color: 'var(--accent)',
});
atLegacy('.ni-rc.empty', {
    color: 'var(--ink3)',
});
atLegacy('.ni-rc em', {
    color: 'var(--ink3)',
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
});
/* 「看改后内容」：AI 那一条回复下的入口 + 展开的改动对照（删＝朱、增＝绿，只标在引文那一段上） */
atLegacy('.ni-look', {
    flex: '1 0 100%',
    textAlign: 'right',
    marginTop: '1px',
    border: '0',
    background: 'none',
    padding: '0',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '10px',
    letterSpacing: '.06em',
    color: 'var(--info)',
    cursor: 'pointer',
});
atLegacy('.ni-look:hover', {
    textDecoration: 'underline',
});
atLegacy('.ni-after', {
    flex: '1 0 100%',
    alignSelf: 'stretch',
    margin: '3px 0 2px',
    padding: '8px 10px',
    background: 'var(--wash)',
    borderLeft: '2px solid var(--ok)',
    borderRadius: '2px',
});
atLegacy('.ni-af-h', {
    fontSize: '10px',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
    marginBottom: '5px',
});
atLegacy('.ni-af-t', {
    fontFamily: 'var(--serif)',
    fontSize: '13px',
    lineHeight: '1.85',
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ni-af-t del', {
    color: 'var(--todo)',
    textDecoration: 'line-through',
    opacity: '.75',
});
atLegacy('.ni-af-t ins', {
    color: 'var(--ok)',
    textDecoration: 'none',
    background: 'rgba(63,122,85,.13)',
    padding: '0 1px',
    borderRadius: '2px',
});
atLegacy('.ni-af-f', {
    marginTop: '6px',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.02em',
});
atLegacy('.ni-af-f del,.ni-af-f ins', {
    padding: '0 2px',
    borderRadius: '2px',
});
atLegacy('.ni-af-f del', {
    color: 'var(--todo)',
});
atLegacy('.ni-af-f ins', {
    color: 'var(--ok)',
    textDecoration: 'none',
    background: 'rgba(63,122,85,.12)',
});
/* 每条的「方案与回复」：AI 方案＋自己的回复，写完不丢；这里回复不影响验收，只是给下一轮的口径 */
atLegacy('.ni-rr', {
    display: 'flex',
    gap: '6px',
    alignItems: 'flex-end',
    marginTop: '6px',
});
atLegacy('.ni-rr textarea', {
    flex: '1',
    minWidth: '0',
    fontSize: 'var(--fs2)',
    lineHeight: '1.6',
});
atLegacy('.ni-rr .act', {
    flex: 'none',
    fontSize: '11px',
    padding: '4px 9px',
});
atLegacy('.ni-st', {
    fontSize: '10px',
    letterSpacing: '.04em',
    padding: '1px 6px',
    borderRadius: '999px',
    border: '1px solid var(--line2)',
    color: 'var(--ink3)',
});
atLegacy('.ni-st.proc', {
    color: 'var(--warn)',
    borderColor: 'rgba(217,155,54,.45)',
});
atLegacy('.ni-acts', {
    display: 'flex',
    gap: '4px',
    flexWrap: 'wrap',
    marginTop: '8px',
});
atLegacy('.ni-acts .act', {
    fontSize: '11px',
    padding: '3px 8px',
});
/* 会话引用（发送前排队）：默认只露批注序号，引文／正文悬浮或点开才看 */
atLegacy('.ar-quotes', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    margin: '0 0 6px',
});
atLegacy('.ar-quotes:empty', {
    display: 'none',
});
atLegacy('.ar-q', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    padding: '1px 3px 1px 4px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--layer3)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
});
atLegacy('.ar-q b', {
    flex: 'none',
    fontFamily: 'var(--mono)',
    fontWeight: '600',
    color: 'var(--accent)',
    padding: '1px 4px',
    borderRadius: '999px',
    cursor: 'pointer',
    transition: 'background .12s',
});
atLegacy('.ar-q b:hover,.ar-q b.on', {
    background: 'var(--accent-soft)',
});
atLegacy('.ar-q b:focus-visible', {
    outline: '1px solid var(--accent)',
    outlineOffset: '1px',
});
atLegacy('.ar-q button', {
    flex: 'none',
    border: '0',
    background: 'transparent',
    padding: '0 3px',
    color: 'var(--ink3)',
    font: 'inherit',
    fontSize: '12px',
    lineHeight: '1',
    cursor: 'pointer',
});
atLegacy('.ar-q button:hover', {
    color: 'var(--ink)',
});
/* 引用多于一條时出现的「清空引用」（批注本身不动） */
atLegacy('.ar-qclr', {
    alignSelf: 'center',
    border: '0',
    background: 'transparent',
    color: 'var(--ink3)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    padding: '2px 6px',
    borderRadius: '999px',
    cursor: 'pointer',
    textDecoration: 'underline',
});
atLegacy('.ar-qclr:hover', {
    color: 'var(--warn)',
    background: 'var(--wash)',
});
/* 内容引用（@书/章/批/拍/剧情·正文/段）：虚线＋框色区分于「批注 #序号」那类引用 */
atLegacy('.ar-q.atq', {
    borderStyle: 'dashed',
    borderColor: 'var(--info)',
    background: 'transparent',
});
atLegacy('.ar-q.atq b', {
    color: 'var(--info)',
    fontWeight: '400',
    maxWidth: '150px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    display: 'inline-block',
    verticalAlign: 'bottom',
});
atLegacy('.ar-q.atq b:hover', {
    background: 'transparent',
    textDecoration: 'underline',
});
atLegacy('.ar-q.atq i', {
    flex: 'none',
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '9px',
    color: 'var(--ink3)',
    padding: '0 1px',
});
