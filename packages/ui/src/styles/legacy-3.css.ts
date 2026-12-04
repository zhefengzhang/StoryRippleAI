/** 旧平台改版层手写件（旧 `layer.css`）拆成的三段之一——逐字节移植：拆段只为单文件行数，拼回来与旧件逐字节相同。
 *  这一段＝建章对话框／骨架评审台那一族规则（含 `.sbk2` 族那两块 `@container` 断点）。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 建章对话框 ---------- */
atLegacy('.mkdlg.nchd', {
    width: 'min(470px,92vw)',
});
atLegacy('.nchd-l', {
    display: 'block',
    fontSize: '10px',
    letterSpacing: '.12em',
    color: 'var(--ink3)',
    margin: '10px 0 4px',
});
atLegacy('.nchd .mk-in', {
    width: '100%',
});
atLegacy('.nchd-note', {
    width: '100%',
    boxSizing: 'border-box',
    resize: 'vertical',
    minHeight: '44px',
    fontSize: '13px',
    fontFamily: 'var(--sans)',
});
atLegacy('.nchd-to', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    marginTop: '11px',
    fontSize: '11.5px',
    color: 'var(--ink2)',
    flexWrap: 'wrap',
});
atLegacy('.nchd-to>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
});
atLegacy('.nchd-to>b', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.nchd-out', {
    display: 'flex',
    gap: '6px',
    alignItems: 'baseline',
    marginTop: '6px',
    fontSize: '10.5px',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
});
atLegacy('.nchd-out>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
});
atLegacy('.nchd-out code', {
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    color: 'var(--ink2)',
    background: 'var(--layer2)',
    padding: '1px 5px',
    borderRadius: '4px',
});
atLegacy('.nchd-warn', {
    marginTop: '9px',
    padding: '6px 9px',
    borderLeft: '3px solid var(--warn)',
    borderRadius: '0 6px 6px 0',
    background: 'rgba(150,101,28,.08)',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
});
/* ---------- 骨架评审台 ---------- */
atLegacy('.sbk2', {
    maxWidth: '1000px',
    margin: '16px auto 8px',
    padding: '14px 16px 16px',
    border: '1px solid var(--line2)',
    borderRadius: '11px',
    background: 'var(--on)',
});
atLegacy('.sbk2-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-h>b', {
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '.03em',
    color: 'var(--ink)',
});
atLegacy('.sbk2-h>em', {
    fontStyle: 'normal',
    fontSize: '10px',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
});
atLegacy('.sbk2-switch', {
    marginLeft: 'auto',
    display: 'inline-flex',
    border: '1px solid var(--line2)',
    borderRadius: '8px',
    overflow: 'hidden',
    flex: '0 0 auto',
});
atLegacy('.sbk2-switch .act', {
    border: '0',
    borderRadius: '0',
    background: 'transparent',
    minHeight: '24px',
    padding: '2px 12px',
});
atLegacy('.sbk2-switch .act+.act', {
    borderLeft: '1px solid var(--line)',
});
atLegacy('.sbk2-switch .act.on', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.sbk2-note', {
    marginTop: '9px',
    padding: '7px 10px',
    borderLeft: '3px solid var(--seal)',
    borderRadius: '0 6px 6px 0',
    background: 'var(--wash)',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical',
});
atLegacy('.sbk2-body', {
    display: 'grid',
    gridTemplateColumns: '238px minmax(0,1fr)',
    gap: '16px',
    marginTop: '13px',
});
atLegacy('.sbk2-body', {
    '@media': {
        '(max-width:840px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-list', {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '0',
});
atLegacy('.sbk2-c', {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0,1fr)',
    gap: '5px 8px',
    alignItems: 'center',
    padding: '9px 10px',
    border: '1px solid var(--line)',
    borderRadius: '9px',
    background: 'var(--layer)',
    textAlign: 'left',
    font: 'inherit',
    color: 'var(--ink2)',
    cursor: 'pointer',
});
atLegacy('.sbk2-c:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.sbk2-c.on', {
    borderColor: 'var(--seal)',
    background: 'var(--on)',
    boxShadow: '0 0 0 1.5px var(--accent-soft)',
});
atLegacy('.sbk2-c>.tt', {
    gridColumn: '2',
    fontSize: '12px',
    color: 'var(--ink)',
    lineHeight: '1.5',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.sbk2-c>.mt', {
    gridColumn: '1/-1',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.sbk2-c>.mt b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '600',
});
atLegacy('.sbk2-c>.spark', {
    gridColumn: '1/-1',
});
atLegacy('.oid', {
    display: 'inline-block',
    minWidth: '22px',
    textAlign: 'center',
    padding: '0 5px',
    borderRadius: '4px',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    fontStyle: 'normal',
    letterSpacing: '.04em',
    background: 'var(--ink3)',
    color: 'var(--on)',
});
atLegacy('.sbk2-c.on .oid,.sbk2-dh .oid', {
    background: 'var(--seal)',
});
atLegacy('.sbk2-c.picked .oid', {
    background: 'var(--ok)',
});
atLegacy('.spark', {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '2px',
    height: '16px',
    minWidth: '0',
    overflow: 'hidden',
    width: '100%',
});
atLegacy('.spark>i', {
    flex: '1 1 0',
    maxWidth: '7px',
    height: 'var(--h,20%)',
    minHeight: '2px',
    background: 'var(--ink3)',
    opacity: '.45',
    borderRadius: '1px',
});
atLegacy('.spark.big', {
    height: '32px',
    gap: '3px',
});
atLegacy('.spark.big>i', {
    maxWidth: '11px',
    opacity: '.6',
    background: 'var(--seal)',
});
atLegacy('.spark.none', {
    height: '16px',
});
atLegacy('.sbk2-d', {
    minWidth: '0',
    borderLeft: '1px solid var(--line)',
    paddingLeft: '18px',
});
atLegacy('.sbk2-d', {
    '@media': {
        '(max-width:840px)': {
            borderLeft: '0',
            paddingLeft: '0',
            borderTop: '1px solid var(--line)',
            paddingTop: '13px',
        },
    },
});
atLegacy('.sbk2-dh', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-dh>h4', {
    margin: '0',
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '.02em',
    color: 'var(--ink)',
});
atLegacy('.sbk2-dh>.met', {
    fontSize: '10.5px',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
});
atLegacy('.sbk2-dh>.pk', {
    fontStyle: 'normal',
    fontSize: '10px',
    color: 'var(--ok)',
    border: '1px solid var(--ok)',
    borderRadius: '99px',
    padding: '0 7px',
});
atLegacy('.sbk2-angle', {
    margin: '8px 0 0',
    fontFamily: 'var(--serif)',
    fontSize: '12.5px',
    lineHeight: '1.85',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-facts', {
    marginTop: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
});
atLegacy('.sbk2-f', {
    display: 'grid',
    gridTemplateColumns: '62px minmax(0,1fr)',
    gap: '9px',
    fontSize: '11.5px',
    lineHeight: '1.75',
});
atLegacy('.sbk2-f>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.04em',
    color: 'var(--ink3)',
    paddingTop: '2px',
});
atLegacy('.sbk2-f>span', {
    color: 'var(--ink2)',
    minWidth: '0',
    wordBreak: 'break-word',
});
atLegacy('.sbk2-terms', {
    display: 'flex',
    gap: '5px',
    flexWrap: 'wrap',
    marginTop: '9px',
});
atLegacy('.sbk2-terms>span', {
    fontSize: '10px',
    color: 'var(--ink2)',
    border: '1px dashed var(--line2)',
    borderRadius: '99px',
    padding: '0 7px',
});
atLegacy('.sbk2-tens', {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    marginTop: '12px',
    paddingTop: '9px',
    borderTop: '1px dashed var(--line)',
});
atLegacy('.sbk2-tens>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.12em',
    color: 'var(--ink3)',
    flex: 'none',
});
atLegacy('.sbk2-tens>em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginLeft: 'auto',
});
atLegacy('.sbk2-beats', {
    listStyle: 'none',
    margin: '11px 0 0',
    padding: '0',
    borderTop: '1px solid var(--line)',
});
atLegacy('.sbk2-beats>li', {
    display: 'grid',
    gridTemplateColumns: '46px minmax(0,1fr) auto',
    gap: '10px',
    padding: '8px 0',
    borderBottom: '1px solid var(--line)',
    alignItems: 'start',
});
atLegacy('.sbk2-beats>li>b', {
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    color: 'var(--ink3)',
    fontWeight: '400',
    paddingTop: '3px',
});
atLegacy('.sbk2-beats .bt', {
    display: 'block',
    fontSize: '12.5px',
    color: 'var(--ink)',
    lineHeight: '1.6',
});
atLegacy('.sbk2-beats .bs', {
    display: 'block',
    fontSize: '11px',
    color: 'var(--ink2)',
    lineHeight: '1.75',
    marginTop: '2px',
});
atLegacy('.tq', {
    display: 'inline-flex',
    gap: '2px',
    paddingTop: '6px',
});
atLegacy('.tq>i', {
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    background: 'var(--line2)',
});
atLegacy('.tq>i.on', {
    background: 'var(--amber)',
});
atLegacy('.sbk2-nobeat', {
    marginTop: '11px',
    padding: '9px 11px',
    border: '1px dashed var(--line2)',
    borderRadius: '8px',
    fontSize: '11px',
    lineHeight: '1.7',
    color: 'var(--ink3)',
});
atLegacy('.sbk2-acts', {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    marginTop: '14px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-done', {
    fontSize: '11px',
    color: 'var(--ok)',
    alignSelf: 'center',
    marginRight: 'auto',
});
atLegacy('.sbk2-confirm', {
    marginTop: '14px',
    padding: '11px 13px',
    border: '1px solid var(--seal)',
    borderRadius: '9px',
    background: 'rgba(184,64,44,.06)',
});
atLegacy('.sbk2-confirm>b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontSize: '12.5px',
    color: 'var(--ink)',
    letterSpacing: '.02em',
});
atLegacy('.sbk2-confirm>span', {
    display: 'block',
    marginTop: '4px',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-confirm>div', {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    marginTop: '10px',
});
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
/* 小字债收尾（1440×900 一档口径）：生成件里 10–11px 的那一族抬到 12px——
   中文在 11px 以下读不出笔画，而这一面是天天读的（卡面副行·流程列小字·
   批注栏分组计数·选章与筛选芯片·状态条）。顶栏与工具钮同步到 12px：1440 有余量、不换行。
   放在文件末尾是为了压住上面那些更具体的 11px 规则；定稿后回写 platform_page.py 的 CSS 常量。 */
atLegacy('#status,#status b', {
    fontSize: '12px',
});
atLegacy('.act,.sbtn,.tab,.cchip,.chip', {
    fontSize: '12px',
});
atLegacy('.winhead .pill', {
    fontSize: '12px',
});
atLegacy('.bi-batch,.bi-fold span,.bi-fold b', {
    fontSize: '12px',
});
atLegacy('.fcol h4,.fcol h4 em,.trow .tk,.trow .tk em,#curstep,#flowopen,#acnt,#aview', {
    fontSize: '12px',
});
atLegacy('.ar-cnt,.ar-cnt b', {
    fontSize: '12px',
});
atLegacy('.ar-ai-h,.ar-ai-h span,#ar-bound,.ar-sess .act,.ar-hint', {
    fontSize: '12px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead .pill', {
    fontSize: '12px',
});
atLegacy('.bkic', {
    fontSize: '12px',
});
atLegacy('body[data-win="assets"] .acard .s', {
    color: '#5c5344',
});
atLegacy('#agridinfo,.acard .s,.keys,.keys b,.keys code', {
    fontSize: '12px',
});
/* 看图判的三处版面（都不是行为）：
   1) 批注栏空时「交给会话」那块浮在半空：让批注区吃掉多余高度，会话块贴栏底，
      空的是列表区（条目一多就填上），不是栏底一块无来由的空白。
   2) 创作流程换行排后第二行被底栏切掉、又没有滚动线索（滚动条全局隐藏）：
      流程板底部一层渐隐，看不全的那一行看得见「还有」。
   3) 批的分隔太轻（最淡墨色＋虚线），而批是工作台的第一层分组。 */
atLegacy('body:not([data-rail="off"]) #airail > .ar-note:not(.off)', {
    flex: '1',
    minHeight: '0',
    display: 'flex',
    flexDirection: 'column',
});
/* 收起态下栏里任何一块都不参与版面（窄窗口里它们会把整页顶宽） */
atLegacy('body[data-rail="off"] #airail>*', {
    display: 'none',
});
atLegacy('body[data-win="flow"] .flowcols', {
    WebkitMaskImage: 'linear-gradient(180deg,#000 calc(100% - 34px),rgba(0,0,0,.28))',
    maskImage: 'linear-gradient(180deg,#000 calc(100% - 34px),rgba(0,0,0,.28))',
});
/* 骨架评审台（负责人 2026-11-19 三条标注）：
   1) 宽屏：1000px 居中卡在宽窗口只占四成，读起来像没适配——放开到 1460px，候选列 320px、
      详情列跟着走；长文行宽仍收在 78ch（一行拉到底反而更难读）。
   2) 看不全：梗概注（.sbk2-note）两行裁切去掉，全文摆出来；候选标题不再省略号。
   3) 字号与层级：这一面是逐字读的地方——面标题 17px、候选标题 19px、立论与事实 14px、
      逐拍 14/12.5px、标签与元数据 11–12px；胜负来源·章末断法·代价＝重点信息，用正墨色。
   4) 张力：候选卡上的小图与「峰 X」删掉（详情里那条张力说的是同一件事），
      逐拍张力点改用同一条朱红（var(--seal)）。
   放在文件末尾是为了压住上面更具体的旧规则；定稿后回写 platform_page.py 的 CSS 常量。 */
atLegacy('.sbk2', {
    maxWidth: '1780px',
    padding: '16px 22px 18px',
});
atLegacy('.sbk2-h>b', {
    fontSize: '17px',
});
atLegacy('.sbk2-h>em', {
    fontSize: '11px',
});
atLegacy('.sbk2-badge', {
    fontSize: '11.5px',
    padding: '2px 10px',
});
atLegacy('.sbk2-note', {
    display: 'block',
    WebkitLineClamp: '0',
    lineClamp: '0',
    overflow: 'visible',
    maxHeight: 'none',
    maxWidth: '88ch',
    fontSize: '13.5px',
    lineHeight: '1.9',
    color: 'var(--ink)',
});
atLegacy('.sbk2-ro', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-body', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr)',
    gap: '22px',
});
atLegacy('.sbk2-body', {
    '@media': {
        '(min-width:1700px)': {
            gridTemplateColumns: 'minmax(400px,32%) minmax(0,1fr)',
            alignItems: 'start',
        },
    },
});
atLegacy('.sbk2-side', {
    minWidth: '0',
});
atLegacy('.sbk2-side .sbk2-note', {
    maxWidth: 'none',
    fontSize: '13px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-main', {
    minWidth: '0',
});
atLegacy('.sbk2-tabs', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    margin: '14px 0 16px',
});
atLegacy('.sbk2-t', {
    minWidth: '46px',
    height: '30px',
    padding: '0 12px',
    border: '1px solid var(--line)',
    borderRadius: '8px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    fontSize: '12.5px',
    fontWeight: '600',
    cursor: 'pointer',
});
atLegacy('.sbk2-t:hover', {
    borderColor: 'var(--seal)',
    color: 'var(--ink)',
});
atLegacy('.sbk2-t.on', {
    background: 'var(--seal)',
    borderColor: 'var(--seal)',
    color: '#fff',
});
atLegacy('.sbk2-t.picked', {
    borderColor: 'var(--seal)',
    color: 'var(--seal)',
});
atLegacy('.sbk2-t.on.picked', {
    color: '#fff',
});
/* 详情拉宽后行宽要收住：正文类区块按阅读带约束，表格与逐拍行可以铺满 */
atLegacy('.sbk2-angle', {
    maxWidth: '66ch',
});
atLegacy('.sbk2-f>span', {
    display: 'block',
    maxWidth: '74ch',
});
atLegacy('.sbk2-c>.tt', {
    fontSize: '13.5px',
    whiteSpace: 'normal',
    overflow: 'visible',
    textOverflow: 'clip',
});
atLegacy('.sbk2-c>.mt', {
    fontSize: '11px',
});
atLegacy('.sbk2-dh>h4', {
    fontSize: '19px',
});
atLegacy('.sbk2-dh>.met', {
    fontSize: '11.5px',
});
atLegacy('.sbk2-dh>.pk', {
    fontSize: '11px',
});
atLegacy('.sbk2-angle', {
    fontSize: '14px',
    lineHeight: '1.95',
    color: 'var(--ink)',
    maxWidth: '78ch',
});
atLegacy('.sbk2-facts', {
    gap: '8px',
});
atLegacy('.sbk2-f', {
    fontSize: '13.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-f>i', {
    fontSize: '11px',
});
atLegacy('.sbk2-f>span', {
    color: 'var(--ink)',
});
atLegacy('.sbk2-terms>span', {
    fontSize: '11px',
});
atLegacy('.sbk2-tens>i,.sbk2-tens>em', {
    fontSize: '11px',
});
atLegacy('.sbk2-beats>li>b', {
    fontSize: '11px',
});
atLegacy('.sbk2-beats .bt', {
    fontSize: '14px',
});
atLegacy('.sbk2-beats .bs', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.tq>i.on', {
    background: 'var(--seal)',
});
atLegacy('.sbk2-nobeat', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-done', {
    fontSize: '12px',
});
atLegacy('.sbk2-confirm>b', {
    fontSize: '14px',
});
atLegacy('.sbk2-confirm>span', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-table', {
    fontSize: '13px',
});
atLegacy('.sbk2-table thead th', {
    fontSize: '11px',
});
atLegacy('.sbk2-table thead th>b', {
    fontSize: '11.5px',
});
atLegacy('.sbk2-table tbody th', {
    fontSize: '11px',
});
atLegacy('.sbk2-table tbody td', {
    lineHeight: '1.85',
});
atLegacy('.sbk2-nw>b', {
    fontSize: '14px',
});
atLegacy('.sbk2-nw>span', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-card>b', {
    fontSize: '13.5px',
});
atLegacy('.sbk2-card>p', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-prevh', {
    fontSize: '11px',
});
atLegacy('.sbk2-prow', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-prow>b,.sbk2-prow>em', {
    fontSize: '11px',
});
atLegacy('.sbk2-prow>span', {
    whiteSpace: 'normal',
    overflow: 'visible',
    textOverflow: 'clip',
});
atLegacy('.sbk2-paste', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-fb .inl', {
    fontSize: '13px',
});
atLegacy('.sbk2-err', {
    fontSize: '12.5px',
});
atLegacy('.bi-batch', {
    color: 'var(--ink2)',
    fontWeight: '600',
    borderBottom: '1px solid var(--line2)',
});
/* AI 回话的弹窗提醒（负责人 m03695）：只报谁回的、什么时候回的、回了一小段；不报改了什么 */
atLegacy('#aipops', {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    bottom: '16px',
    zIndex: '88',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    width: 'min(430px,86vw)',
    pointerEvents: 'none',
});
atLegacy('.aip', {
    pointerEvents: 'auto',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderLeft: '3px solid var(--accent)',
    borderRadius: 'var(--r2)',
    boxShadow: '0 6px 22px rgba(0,0,0,.16)',
    padding: '9px 12px',
    color: 'var(--ink)',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs3)',
    animation: 'aipin .22s cubic-bezier(.2,.8,.2,1)',
});
atLegacy('.aip.out', {
    animation: 'aipout .22s forwards',
});
atLegacy('.aip-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
});
atLegacy('.aip-h b', {
    flex: 'none',
    fontSize: 'var(--fs2)',
    letterSpacing: '.06em',
});
atLegacy('.aip-h span', {
    flex: '1',
    minWidth: '0',
    color: 'var(--ink2)',
    fontSize: 'var(--fs4)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.aip-x', {
    flex: 'none',
    background: 'none',
    border: 'none',
    padding: '0 2px',
    color: 'var(--ink3)',
    fontSize: '15px',
    lineHeight: '1',
    cursor: 'pointer',
});
atLegacy('.aip-x:hover', {
    color: 'var(--ink)',
});
atLegacy('.aip-t', {
    marginTop: '5px',
    lineHeight: '1.6',
    maxHeight: '5.2em',
    overflow: 'hidden',
});
atLegacy('.aip-f', {
    marginTop: '7px',
});
atLegacy('.aip-go', {
    background: 'none',
    border: 'none',
    padding: '0',
    color: 'var(--accent)',
    cursor: 'pointer',
    font: 'inherit',
    textDecoration: 'underline',
});
atLegacy('#aipops', {
    '@media': {
        '(max-width:860px)': {
            left: 'auto',
            right: '8px',
            top: '182px',
            bottom: 'auto',
            transform: 'none',
            width: 'min(320px,var(--railw))',
        },
    },
});
atLegacy('.aip-t', {
    '@media': {
        '(max-width:860px)': {
            maxHeight: '3.2em',
        },
    },
});
/* 窄一档：右栏窄、输入框占下半，弹窗改贴在栏顶上不压输入框 */
globalKeyframes('aipin', {
    from: {
        opacity: '0',
        transform: 'translateY(10px)',
    },
    to: {
        opacity: '1',
        transform: 'none',
    },
});
globalKeyframes('aipout', {
    to: {
        opacity: '0',
        transform: 'translateY(6px)',
    },
});
atLegacy('.ch-sys', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    margin: '-2px 0 12px',
    paddingLeft: '2px',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs4)',
    color: 'var(--ink3)',
});
atLegacy('.ch-sys-a', {
    background: 'none',
    border: 'none',
    padding: '0',
    color: 'var(--accent)',
    cursor: 'pointer',
    font: 'inherit',
    textDecoration: 'underline',
});
atLegacy('.ch-sys span', {
    flex: 'none',
    opacity: '.72',
});
atLegacy('.aip,.aip.out', {
    '@media': {
        '(prefers-reduced-motion: reduce)': {
            animation: 'none',
        },
    },
});
/* 草稿位与「交给会话」的回执态（改版层 JS 在用、样式在这一块补齐）：
   有草稿的输入框＝底边一条朱砂细线；「接回上次草稿」＝一枚胶囊钮。
   等待项三种状态分开上色：中性＝已送到等它开始处理，warn＝真没发出去/没见它跑。 */
atLegacy('textarea.has-draft,input.has-draft', {
    boxShadow: 'inset 0 -2px 0 -1px var(--seal)',
});
atLegacy('.dchip', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    margin: '0 0 6px',
    padding: '3px 10px',
    fontSize: '11px',
    color: 'var(--ink2)',
    background: 'var(--wash)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    cursor: 'pointer',
});
atLegacy('.dchip:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--seal)',
});
atLegacy('.bi-wait.bad', {
    color: 'var(--warn)',
});
atLegacy('#ar-bound.dead', {
    color: 'var(--warn)',
});
atLegacy('.plg-warn', {
    margin: '0 0 10px',
    padding: '8px 10px',
    borderRadius: '10px',
    fontSize: '12px',
    lineHeight: '1.7',
    color: 'var(--ink2)',
    background: 'var(--wash)',
    border: '1px solid var(--line2)',
});
atLegacy('.plg-warn b', {
    color: 'var(--warn)',
});
