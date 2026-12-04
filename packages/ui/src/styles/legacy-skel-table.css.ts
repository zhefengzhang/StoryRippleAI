/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**骨架对比表、张力条与评审台的宽度自适应（含 `.sbk2` 族那两块 `@container`）**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 对比表 */
atLegacy('.sbk2-cmp', {
    marginTop: '13px',
});
atLegacy('.sbk2-cmpsel', {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: '9px',
});
atLegacy('.sbk2-cmpsel .act.on', {
    borderColor: 'var(--seal)',
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.sbk2-cmpsel>em', {
    fontStyle: 'normal',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginLeft: 'auto',
});
atLegacy('.sbk2-table', {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '11.5px',
    tableLayout: 'fixed',
});
atLegacy('.sbk2-table th,.sbk2-table td', {
    borderBottom: '1px solid var(--line)',
    padding: '8px 10px',
    textAlign: 'left',
    verticalAlign: 'top',
    wordBreak: 'break-word',
});
atLegacy('.sbk2-table thead th', {
    fontSize: '10.5px',
    color: 'var(--ink3)',
    fontWeight: '400',
    borderBottom: '1px solid var(--line2)',
});
atLegacy('.sbk2-table thead th>b', {
    display: 'block',
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    color: 'var(--ink)',
    marginBottom: '1px',
});
atLegacy('.sbk2-table thead th.pk>b', {
    color: 'var(--ok)',
});
atLegacy('.sbk2-table tbody th', {
    width: '74px',
    color: 'var(--ink3)',
    fontWeight: '400',
    fontSize: '10px',
    letterSpacing: '.04em',
});
atLegacy('.sbk2-table tbody td', {
    color: 'var(--ink2)',
    lineHeight: '1.7',
});
atLegacy('.sbk2-table tbody tr:last-child th,.sbk2-table tbody tr:last-child td', {
    borderBottom: '0',
    paddingTop: '10px',
});
/* 候选未落件：两条路 */
atLegacy('.sbk2-none', {
    marginTop: '13px',
});
atLegacy('.sbk2-nw', {
    padding: '11px 13px',
    border: '1px dashed var(--line2)',
    borderRadius: '9px',
    background: 'var(--layer)',
});
atLegacy('.sbk2-nw>b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontSize: '13px',
    color: 'var(--ink)',
});
atLegacy('.sbk2-nw>span', {
    display: 'block',
    marginTop: '4px',
    fontSize: '11px',
    lineHeight: '1.8',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-nw code', {
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    background: 'var(--layer2)',
    padding: '1px 4px',
    borderRadius: '4px',
});
atLegacy('.sbk2-two', {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginTop: '12px',
});
atLegacy('.sbk2-two', {
    '@media': {
        '(max-width:840px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-card', {
    border: '1px solid var(--line)',
    borderRadius: '9px',
    padding: '11px 12px',
    background: 'var(--layer)',
});
atLegacy('.sbk2-card>b', {
    display: 'block',
    fontSize: '12px',
    color: 'var(--ink)',
    letterSpacing: '.02em',
});
atLegacy('.sbk2-card>p', {
    margin: '5px 0 9px',
    fontSize: '11px',
    lineHeight: '1.8',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-paste', {
    width: '100%',
    boxSizing: 'border-box',
    resize: 'vertical',
    minHeight: '104px',
    fontSize: '11.5px',
    fontFamily: 'var(--mono)',
    lineHeight: '1.7',
});
atLegacy('.sbk2-pacts', {
    display: 'flex',
    gap: '8px',
    marginTop: '8px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-prev', {
    marginTop: '10px',
    borderTop: '1px dashed var(--line)',
    paddingTop: '9px',
});
atLegacy('.sbk2-prevh', {
    fontSize: '10.5px',
    color: 'var(--ink3)',
    marginBottom: '5px',
});
atLegacy('.sbk2-prow', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    padding: '3px 0',
    fontSize: '11px',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-prow>b', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--on)',
    background: 'var(--ink3)',
    borderRadius: '4px',
    padding: '0 5px',
    fontWeight: '400',
});
atLegacy('.sbk2-prow>span', {
    minWidth: '0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.sbk2-prow>em', {
    fontStyle: 'normal',
    marginLeft: 'auto',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.sbk2-err', {
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--todo)',
});
atLegacy('.sbk2-fb', {
    marginTop: '13px',
    borderTop: '1px solid var(--line)',
    paddingTop: '11px',
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-start',
});
atLegacy('.sbk2-fb .inl', {
    flex: '1',
    minWidth: '0',
    resize: 'vertical',
    minHeight: '40px',
    fontSize: '12px',
});
/* 待形成面：发出的原文（折叠） */
atLegacy('.pch-sent', {
    marginTop: '12px',
    border: '1px solid var(--line)',
    borderRadius: '9px',
    background: 'var(--layer)',
    overflow: 'hidden',
});
atLegacy('.pch-sent>summary', {
    cursor: 'pointer',
    listStyle: 'none',
    padding: '8px 12px',
    fontSize: '10.5px',
    letterSpacing: '.04em',
    color: 'var(--ink3)',
});
atLegacy('.pch-sent>summary::-webkit-details-marker', {
    display: 'none',
});
atLegacy('.pch-sent>summary:hover', {
    color: 'var(--ink2)',
});
atLegacy('.pch-sent[open]>summary', {
    borderBottom: '1px solid var(--line)',
});
atLegacy('.pch-sent>.pch-pre', {
    maxHeight: '180px',
});
/* 拍行的张力：五段小条（不是小圆点——圆点在 4px 下看起来像省略号） */
atLegacy('.tq', {
    gap: '2px',
    paddingTop: '8px',
});
atLegacy('.tq>i', {
    width: '9px',
    height: '3px',
    borderRadius: '2px',
    background: 'var(--line2)',
});
atLegacy('.tq>i.on', {
    background: 'var(--amber)',
});
/* 对比表：标签列收窄，候选列均分 */
atLegacy('.sbk2-table thead th:first-child', {
    width: '104px',
});
/* 拍行张力：一条 34px 的墨轨（填充比例＝张力/5）。五段小条在 3px 高下会连成虚线，读不出量。 */
atLegacy('.tq', {
    display: 'inline-block',
    width: '34px',
    height: '4px',
    borderRadius: '2px',
    background: 'var(--line2)',
    overflow: 'hidden',
    marginTop: '9px',
});
atLegacy('.tq>i', {
    display: 'block',
    height: '100%',
    width: 'var(--w,0)',
    background: 'var(--amber)',
    borderRadius: '2px',
});
/* 张力摘要不换行：峰／均 被挤到两行会跟小图抢位 */
atLegacy('.sbk2-tens>em', {
    whiteSpace: 'nowrap',
});
atLegacy('.sbk2-tens>.spark', {
    minWidth: '0',
    flex: '1 1 auto',
});
/* ---------- 评审台的宽度自适应 ----------
   断点不能看视口：右边常驻 420px 的批注栏，1440 的窗口里正文区只剩 ~960。
   所以按「评审台自己有多宽」判（container query），窗口再宽、栏一展开也不会挤成两栏窄条。 */
atLegacy('.sbk2', {
    containerType: 'inline-size',
});
atLegacy('.sbk2-body', {
    '@container': {
        '(max-width: 660px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-d', {
    '@container': {
        '(max-width: 660px)': {
            borderLeft: '0',
            paddingLeft: '0',
            borderTop: '1px solid var(--line)',
            paddingTop: '13px',
        },
    },
});
atLegacy('.sbk2-list', {
    '@container': {
        '(max-width: 660px)': {
            flexDirection: 'row',
            overflowX: 'auto',
            paddingBottom: '2px',
        },
    },
});
atLegacy('.sbk2-c', {
    '@container': {
        '(max-width: 660px)': {
            flex: '0 0 auto',
            minWidth: '150px',
            maxWidth: '210px',
        },
    },
});
atLegacy('.sbk2-two', {
    '@container': {
        '(max-width: 660px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-table thead th:first-child', {
    '@container': {
        '(max-width: 660px)': {
            width: '86px',
        },
    },
});
atLegacy('.sbk2-note', {
    '@container': {
        '(max-width: 460px)': {
            WebkitLineClamp: '3',
        },
    },
});
atLegacy('.sbk2-switch', {
    '@container': {
        '(max-width: 460px)': {
            marginLeft: '0',
        },
    },
});
atLegacy('.sbk2-cmp', {
    '@container': {
        '(max-width: 460px)': {
            overflowX: 'auto',
        },
    },
});
atLegacy('.sbk2-table', {
    '@container': {
        '(max-width: 460px)': {
            minWidth: '520px',
        },
    },
});
/* 待形成面的三段轨：按可用宽度自动折行（不写死 3 列） */
atLegacy('.pch-track', {
    gridTemplateColumns: 'repeat(auto-fit,minmax(186px,1fr))',
});
/* 张力墨轨的收尾：上面那条 `padding-top:8px` 会把 4px 高的轨道撑成 8px（border-box 下 padding 压不下去），
   内层填充因此恒为 0——这里把内边距清掉，并把「这一拍没给张力」画成一条短横而不是空轨。 */
atLegacy('.sbk2-beats .tq', {
    padding: '0',
    marginTop: '9px',
});
atLegacy('.sbk2-beats .tq.none', {
    width: 'auto',
    height: 'auto',
    background: 'none',
    color: 'var(--ink3)',
    fontSize: '10px',
    letterSpacing: '.06em',
});
/* 骨架面：已落成章的说明条（这一面只作回看） */
atLegacy('.sbk2-ro', {
    marginTop: '10px',
    padding: '8px 11px',
    borderLeft: '3px solid var(--ok)',
    borderRadius: '0 6px 6px 0',
    background: 'rgba(63,122,85,.07)',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
});
/* 三个审查面并排：第三个「骨架」按钮别把整条撑高 */
atLegacy('.dtbar .dseg-b', {
    minWidth: '46px',
    padding: '5px 11px',
});
/* 评审台的头标（原 .sbk-badge 收进 sbk2 命名） */
atLegacy('.sbk2-badge', {
    flex: 'none',
    fontSize: '10.5px',
    lineHeight: '1.7',
    padding: '1px 9px',
    borderRadius: '999px',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
    color: '#fff',
});
atLegacy('.sbk2-badge.warn', {
    background: 'var(--warn)',
});
atLegacy('.sbk2-badge.ok', {
    background: 'var(--ok)',
});
