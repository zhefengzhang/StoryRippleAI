/** 旧外壳基础 CSS（旧平台 `tools/platform_page.py` 里的样式串）拆成的两件之一——逐字节移植。
 *  这一段＝外壳（顶栏／左栏／抽屉／状态条）与动画。全仓唯一的一条 `!important` 也在这一件里。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy(':root', {
    vars: {
        '--bg': '#0c1015',
        '--layer': '#12181f',
        '--layer2': '#161d25',
        '--layer3': '#1b232c',
        '--line': '#242e39',
        '--line2': '#33404e',
        '--ink': '#e6edf3',
        '--ink2': '#b9c4d0',
        '--ink3': '#7b8899',
        '--accent': '#e0633c',
        '--accent-soft': 'rgba(224,99,60,.14)',
        '--info': '#2f88ff',
        '--ok': '#2e9e63',
        '--warn': '#d99b36',
        '--todo': '#e5484d',
        '--park': '#8a94a6',
        '--mono': 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
        '--s1': '4px',
        '--s2': '8px',
        '--s3': '12px',
        '--s4': '16px',
        '--s5': '24px',
        '--r1': '4px',
        '--r2': '7px',
        '--r3': '11px',
        '--fs1': '11px',
        '--fs2': '12.5px',
        '--fs3': '14px',
        '--fs4': '16px',
        '--fs6': '20px',
    },
});
atLegacy('*', {
    boxSizing: 'border-box',
});
atLegacy('html,body', {
    margin: '0',
    height: '100%',
    scrollbarWidth: 'none',
});
atLegacy('::-webkit-scrollbar', {
    width: '0',
    height: '0',
    display: 'none',
});
atLegacy('*', {
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
});
atLegacy('body', {
    background: 'var(--bg)',
    color: 'var(--ink)',
    font: '15px/1.7 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
    display: 'grid',
    gridTemplateRows: 'auto auto 1fr auto',
});
atLegacy('a', {
    color: 'inherit',
});
atLegacy('.top', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s4)',
    padding: '10px var(--s5)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.brand', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: 'var(--fs3)',
});
atLegacy('.brand .mark', {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    background: 'linear-gradient(135deg,var(--accent),#8c3a22)',
    display: 'grid',
    placeItems: 'center',
    fontWeight: '700',
    color: '#fff',
});
atLegacy('.brand b', {
    fontSize: 'var(--fs4)',
    letterSpacing: '.02em',
});
atLegacy('.brand span', {
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    display: 'block',
});
atLegacy('.tabs', {
    display: 'flex',
    gap: '2px',
    flexWrap: 'wrap',
});
atLegacy('.tab', {
    background: 'none',
    border: '1px solid transparent',
    color: 'var(--ink2)',
    padding: '6px 12px',
    borderRadius: '99px',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    cursor: 'pointer',
});
atLegacy('.tab:hover', {
    color: 'var(--ink)',
    background: 'var(--layer3)',
});
atLegacy('.tab.on', {
    color: '#fff',
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
});
atLegacy('.tools', {
    marginLeft: 'auto',
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.pill', {
    border: '1px solid var(--line2)',
    borderRadius: '99px',
    padding: '3px 10px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});
atLegacy('.pill b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink)',
});
atLegacy('.pill.warn', {
    borderColor: 'var(--warn)',
    color: '#f0c37a',
});
/* 会话绑定（批注交给哪个会话处理）：顶栏绑定控件·会话 chip·批注框里的绑定行 */
atLegacy('.sess', {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.sessbtn', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    height: '26px',
    padding: '0 11px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--layer3)',
    color: 'var(--ink2)',
    fontSize: 'var(--fs1)',
    maxWidth: 'min(470px,56vw)',
});
atLegacy('.sessbtn .ic', {
    flex: 'none',
    color: 'var(--ink3)',
});
atLegacy('.sessbtn .lab', {
    flex: 'none',
    fontSize: '10px',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
});
atLegacy('.sessbtn .nm', {
    fontWeight: '600',
    color: 'var(--ink)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: 'min(230px,32vw)',
});
atLegacy('.sessbtn .rl', {
    flex: 'none',
    fontSize: '10px',
    color: 'var(--accent)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    padding: '1px 7px',
    whiteSpace: 'nowrap',
});
atLegacy('.sessbtn.on', {
    borderColor: 'var(--accent)',
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.sessbtn.on .ic', {
    color: 'var(--accent)',
});
atLegacy('.sessbtn.need', {
    borderColor: 'var(--warn)',
    background: 'rgba(217,155,54,.12)',
    color: 'var(--ink)',
});
atLegacy('.sessbtn.need .lab', {
    color: '#f0c37a',
});
atLegacy('.sessbtn.need .ic', {
    color: '#f0c37a',
});
atLegacy('.schip', {
    fontSize: '10px',
    padding: '1px 8px',
    borderRadius: '999px',
    border: '1px solid var(--line2)',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    maxWidth: '200px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.schip.me', {
    borderColor: 'var(--accent)',
    color: 'var(--ink2)',
});
atLegacy('.schip.none', {
    borderStyle: 'dashed',
});
atLegacy('.needbind', {
    fontSize: 'var(--fs1)',
    color: '#f0c37a',
    whiteSpace: 'nowrap',
});
atLegacy('.nbind', {
    display: 'inline-flex',
    gap: '7px',
    alignItems: 'center',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.nbind .lab', {
    fontSize: '10px',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
});
atLegacy('.noteadd .nbind', {
    width: '100%',
    margin: '2px 0 7px',
});
/* 会话管理窗口：分区行 */
atLegacy('.sgrp', {
    position: 'sticky',
    top: '0',
    zIndex: '3',
    background: 'var(--layer2)',
    borderBottom: '1px solid var(--line)',
    padding: '7px var(--s4)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.14em',
});
atLegacy('.srow', {
    display: 'grid',
    gridTemplateColumns: '14px minmax(0,1fr) auto auto',
    gap: '14px',
    alignItems: 'center',
    padding: '12px var(--s4)',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.srow:hover', {
    background: 'var(--layer)',
});
atLegacy('.srow.on', {
    background: 'var(--accent-soft)',
});
atLegacy('.srow.arch', {
    opacity: '.72',
});
atLegacy('.srow.arch .t', {
    fontWeight: '500',
});
atLegacy('.srow .dot', {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'var(--ink3)',
});
atLegacy('.srow .dot.none', {
    background: 'transparent',
    border: '1px dashed var(--line2)',
});
atLegacy('.srow.on .dot', {
    background: 'var(--accent)',
});
atLegacy('.srow .main', {
    minWidth: '0',
});
atLegacy('.srow .t', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '600',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.srow .t .rl', {
    fontSize: '10px',
    fontWeight: '600',
    color: 'var(--accent)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    padding: '1px 8px',
    marginLeft: '8px',
    whiteSpace: 'nowrap',
});
atLegacy('.srow .t .rl.run', {
    color: 'var(--ink2)',
    borderStyle: 'dashed',
});
atLegacy('.srow .s', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginTop: '4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.mono', {
    fontFamily: 'var(--mono)',
});
atLegacy('.srow .ct', {
    fontFamily: 'var(--mono)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});
atLegacy('.srow .ct b', {
    color: 'var(--ink)',
});
atLegacy('.srow .ct em', {
    fontStyle: 'normal',
    color: '#f0c37a',
});
atLegacy('.srow .acts', {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
});
atLegacy('.srcbar .hint', {
    color: 'var(--ink2)',
    fontSize: 'var(--fs1)',
});
atLegacy('.wrap', {
    display: 'grid',
    gridTemplateColumns: '210px minmax(0,1fr)',
    minHeight: '0',
});
atLegacy('.nav', {
    borderRight: '1px solid var(--line)',
    background: 'var(--layer)',
    overflow: 'auto',
    padding: 'var(--s3)',
});
atLegacy('.nav h4', {
    margin: 'var(--s2) 0',
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    fontWeight: '600',
});
atLegacy('.chap', {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    padding: '5px 8px',
    borderRadius: 'var(--r2)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
});
atLegacy('.chap:hover', {
    background: 'var(--layer3)',
});
atLegacy('.chap.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.chap .n', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    minWidth: '30px',
});
atLegacy('.chap .stage', {
    marginLeft: 'auto',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.chap .cnt', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--warn)',
});
atLegacy('.jump', {
    marginTop: 'var(--s3)',
    width: '100%',
    textAlign: 'left',
});
atLegacy('.grp', {
    marginTop: 'var(--s4)',
});
atLegacy('.legend', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    lineHeight: '1.9',
});
atLegacy('.legend i', {
    display: 'inline-block',
    width: '8px',
    height: '8px',
    borderRadius: '2px',
    marginRight: '6px',
});
atLegacy('.stage', {
    position: 'relative',
    minHeight: '0',
    display: 'flex',
    flexDirection: 'column',
});
atLegacy('.win', {
    display: 'none',
    flex: '1',
    minHeight: '0',
    flexDirection: 'column',
    overflow: 'hidden',
});
atLegacy('.win.on', {
    display: 'flex',
});
atLegacy('.winhead', {
    padding: 'var(--s3) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
    display: 'flex',
    gap: 'var(--s3)',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.winhead h2', {
    margin: '0',
    fontSize: 'var(--fs6)',
    fontWeight: '600',
});
atLegacy('.stat', {
    display: 'flex',
    gap: 'var(--s2)',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginLeft: 'auto',
});
atLegacy('.scroll', {
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
});
atLegacy('#body', {
    display: 'flex',
    flexDirection: 'column',
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
});
atLegacy('.cols', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))',
    gap: 'var(--s3)',
    padding: 'var(--s4)',
    alignItems: 'start',
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
});
atLegacy('.panel', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    padding: 'var(--s3)',
});
atLegacy('.pcard', {
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    padding: '0',
    height: '196px',
    overflow: 'hidden',
});
atLegacy('.cols.prefs', {
    alignContent: 'start',
});
atLegacy('.pcard:hover', {
    borderColor: 'var(--line2)',
    background: 'var(--layer2)',
});
atLegacy('.pcard .pch', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.pcard .pfnum', {
    flex: '0 0 auto',
    width: '22px',
    height: '22px',
    borderRadius: '6px',
    background: 'var(--layer3)',
    color: 'var(--accent)',
    display: 'grid',
    placeItems: 'center',
    fontSize: 'var(--fs1)',
    fontWeight: '600',
});
atLegacy('.pcard .pch b', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '600',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.pcard .pcb', {
    flex: '1',
    minHeight: '0',
    overflow: 'hidden',
    padding: '6px 10px',
});
atLegacy('.pcard .pfrow', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    padding: '2px 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.pcard .pfmore', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    paddingTop: '2px',
});
atLegacy('.pcard .pcf', {
    padding: '5px 10px',
    borderTop: '1px solid var(--line)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.panel h3', {
    margin: '0 0 var(--s2)',
    fontSize: 'var(--fs3)',
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.kv', {
    display: 'flex',
    gap: 'var(--s2)',
    padding: '4px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
});
atLegacy('.kv:hover', {
    background: 'var(--layer2)',
});
atLegacy('.kv:last-child', {
    borderBottom: 'none',
});
atLegacy('.kv b', {
    minWidth: '74px',
    color: 'var(--ink3)',
    fontWeight: '500',
    fontSize: 'var(--fs1)',
    paddingTop: '2px',
});
/* 偏好页：段落内的 **粗体** 不得被当标签列（.kv b 的 min-width 会把一段话拆成窄列） */
atLegacy('.prefs .kv b', {
    minWidth: '0',
});
atLegacy('.prefs .kv span b', {
    display: 'inline',
    fontWeight: '600',
    color: 'var(--ink2)',
});
atLegacy('.prefs .pfld', {
    margin: '3px 0',
    lineHeight: '1.55',
});
atLegacy('.prefs .pfld i', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    marginRight: '6px',
});
atLegacy('.prefs .pftext', {
    padding: '4px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    whiteSpace: 'pre-wrap',
});
atLegacy('.prefs .pftext b', {
    display: 'inline',
    fontWeight: '600',
    color: 'var(--ink)',
});
atLegacy('.act', {
    border: '1px solid var(--line2)',
    background: 'var(--layer3)',
    color: 'var(--ink2)',
    borderRadius: 'var(--r2)',
    padding: '4px 10px',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});
atLegacy('.uictl', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    marginLeft: '10px',
});
atLegacy('.uictl .lab', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.06em',
    marginRight: '2px',
});
atLegacy('.uictl b', {
    fontFamily: 'var(--mono)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    minWidth: '40px',
    textAlign: 'center',
});
atLegacy('.uictl .act', {
    padding: '3px 8px',
});
atLegacy('.act:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--ink3)',
});
atLegacy('.act.pri', {
    borderColor: 'var(--accent)',
    color: '#ffd9cd',
    background: 'var(--accent-soft)',
});
atLegacy('.act:disabled', {
    opacity: '.45',
    cursor: 'default',
    borderColor: 'var(--line2)',
    color: 'var(--ink3)',
    background: 'var(--layer3)',
});
atLegacy('.act.dan', {
    borderColor: '#5a2b28',
    color: '#f0a79f',
});
atLegacy('.chip', {
    fontSize: '10px',
    padding: '2px 8px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});
atLegacy('.chip.ok', {
    borderColor: 'var(--ok)',
    color: '#7fd6a4',
});
atLegacy('.chip.p', {
    borderColor: 'var(--warn)',
    color: '#f0c37a',
});
atLegacy('.chip.todo', {
    borderColor: 'var(--todo)',
    color: '#f2a1a1',
});
atLegacy('.chip.na', {
    color: 'var(--ink3)',
});
atLegacy('.chip.ext', {
    borderColor: 'var(--warn)',
    color: '#f0c37a',
    cursor: 'pointer',
    background: 'rgba(200,140,40,.12)',
});
atLegacy('.stbtn', {
    fontSize: '11px',
    padding: '3px 10px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    background: 'var(--layer3)',
    fontWeight: '600',
    letterSpacing: '.02em',
    whiteSpace: 'nowrap',
});
atLegacy('.stbtn.done', {
    borderColor: 'var(--ok)',
    color: '#8fe0b0',
    background: 'rgba(46,158,99,.22)',
});
atLegacy('.stbtn.partial', {
    borderColor: 'var(--warn)',
    color: '#f7d08e',
    background: 'rgba(240,179,91,.20)',
});
atLegacy('.stbtn.todo', {
    borderColor: 'var(--todo)',
    color: '#ffb0aa',
    background: 'rgba(229,72,77,.22)',
});
atLegacy('.stbtn.unknown', {
    borderColor: 'var(--park)',
    color: '#dfe4ea',
    background: 'rgba(123,136,153,.26)',
});
atLegacy('.stbtn.na', {
    borderColor: 'var(--line2)',
    color: 'var(--ink3)',
    background: 'rgba(255,255,255,.05)',
});
atLegacy('.stbtn.rejected', {
    borderColor: 'var(--todo)',
    color: '#ffb0aa',
    background: 'rgba(229,72,77,.30)',
});
atLegacy('.curve', {
    margin: 'var(--s3) var(--s4) var(--s2)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    position: 'relative',
});
atLegacy('.curve canvas', {
    width: '100%',
    height: '150px',
    display: 'block',
    marginTop: '18px',
});
atLegacy('.curve .cap', {
    position: 'absolute',
    left: '10px',
    top: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.legend2', {
    display: 'flex',
    gap: 'var(--s3)',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginLeft: 'auto',
});
atLegacy('.legend2 i', {
    display: 'inline-block',
    width: '8px',
    height: '8px',
    borderRadius: '2px',
    marginRight: '4px',
});
atLegacy('.ruler', {
    display: 'flex',
    gap: '3px',
    padding: 'var(--s2) var(--s4) 0',
});
atLegacy('.ruler .ch', {
    flex: '1',
    height: '26px',
    borderRadius: '4px',
    background: 'var(--layer3)',
    border: '1px solid var(--line)',
    fontSize: '9px',
    color: 'var(--ink3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    overflow: 'hidden',
});
atLegacy('.ruler .ch.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
atLegacy('.scroller', {
    flex: '0 0 auto',
    minHeight: '240px',
    overflowX: 'auto',
    overflowY: 'hidden',
    padding: '0 var(--s4)',
    display: 'flex',
    alignItems: 'flex-start',
    cursor: 'grab',
});
atLegacy('.scroller.grabbing', {
    cursor: 'grabbing',
});
atLegacy('.track', {
    display: 'flex',
    gap: 'var(--s3)',
    alignItems: 'flex-start',
    minWidth: '100%',
});
atLegacy('.card', {
    width: 'var(--cw,300px)',
    flex: '0 0 var(--cw,300px)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    padding: 'var(--s3)',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    cursor: 'pointer',
    position: 'relative',
    minHeight: '0',
});
atLegacy('.card.gstart::before', {
    content: "''",
    position: 'absolute',
    left: '-7px',
    top: '4px',
    bottom: '4px',
    width: '2px',
    background: 'var(--line2)',
});
atLegacy('.card .ops', {
    position: 'absolute',
    right: '8px',
    top: '8px',
    display: 'flex',
    gap: '4px',
    opacity: '0',
});
atLegacy('.card .h .stg', {
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
    marginLeft: 'auto',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    maxWidth: '100%',
});
atLegacy('.card .h .bacc', {
    fontSize: '11px',
    padding: '2px 9px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    background: 'var(--layer3)',
    cursor: 'pointer',
    fontWeight: '600',
    whiteSpace: 'nowrap',
});
atLegacy('.card .h .bacc:hover', {
    borderColor: 'var(--ok)',
    color: '#8fe0b0',
});
atLegacy('.card .h .bacc.on', {
    borderColor: 'var(--ok)',
    color: '#8fe0b0',
    background: 'rgba(46,158,99,.22)',
});
atLegacy('.card:hover .ops', {
    opacity: '1',
});
atLegacy('.spacer', {
    flex: '0 0 auto',
    alignSelf: 'stretch',
    minHeight: '24px',
});
atLegacy('.card.cur', {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 1px var(--accent-soft) inset',
});
/* 外部改动落到某一实体时闪一下：让你看见是哪一格变了（不用离开当前位量） */
atLegacy('.livehit', {
    animation: 'liveflash 1.6s ease-out 1',
});
globalKeyframes('liveflash', {
    '0%': {
        borderColor: 'var(--accent)',
        boxShadow: '0 0 0 2px var(--accent-soft)',
    },
    '100%': {
        boxShadow: 'none',
    },
});
atLegacy('.card .h', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
    paddingRight: '26px',
});
atLegacy('.card .id', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
});
atLegacy('.card .h b', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '700',
    lineHeight: '1.35',
});
atLegacy('.card .syn', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
    lineHeight: '1.7',
    whiteSpace: 'pre-wrap',
});
atLegacy('.keys', {
    display: 'flex',
    gap: 'var(--s3)',
    padding: 'var(--s2) var(--s4)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
    flexWrap: 'wrap',
});
atLegacy('.kbd', {
    fontFamily: 'var(--mono)',
    border: '1px solid var(--line2)',
    borderRadius: '4px',
    padding: '0 5px',
    fontSize: '10px',
});
atLegacy('.currow', {
    outline: '1px solid var(--accent)',
    outlineOffset: '-1px',
    borderRadius: 'var(--r2)',
});
atLegacy('.flowcols', {
    display: 'grid',
    gridTemplateColumns: 'repeat(9,minmax(214px,1fr))',
    gap: 'var(--s2)',
    padding: 'var(--s3) var(--s4)',
    overflow: 'auto',
    alignItems: 'start',
    flex: '1',
    minHeight: '0',
});
atLegacy('.fcol', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    padding: 'var(--s2)',
});
atLegacy('.fcol h4', {
    margin: '0 0 var(--s2)',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    display: 'flex',
    justifyContent: 'space-between',
    gap: '6px',
    alignItems: 'baseline',
    fontWeight: '700',
});
atLegacy('.fcol h4 em', {
    color: 'var(--ink2)',
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
});
atLegacy('.trow', {
    padding: '6px 0',
    borderBottom: '1px dashed var(--line)',
});
atLegacy('.trow .tk', {
    display: 'block',
    color: 'var(--ink)',
    fontSize: 'var(--fs2)',
    fontWeight: '600',
});
atLegacy('.trow .tk em', {
    display: 'block',
    color: 'var(--ink2)',
    fontSize: '11px',
    fontStyle: 'normal',
    margin: '3px 0 5px',
    lineHeight: '1.5',
});
atLegacy('.readbar', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
    flexWrap: 'wrap',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    position: 'sticky',
    top: '0',
    zIndex: '4',
});
atLegacy('.vbtn', {
    fontSize: 'var(--fs1)',
    padding: '3px 9px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    background: 'none',
});
atLegacy('.vbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.readbar input', {
    width: '104px',
    padding: '4px 8px',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
});
atLegacy('.prose', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) 360px',
    flex: '1',
    minHeight: '0',
});
atLegacy('.proselist', {
    overflow: 'auto',
    padding: 'var(--s3) var(--s4)',
    minHeight: '0',
    position: 'relative',
});
atLegacy('.vwrap', {
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
    padding: 'var(--s3) var(--s4)',
});
/* 虚拟列表的滚动锚定会让顶部行在补高变化时回跳（上滞时一行位置闪动）·所有可滚盒关掉锚定 */
atLegacy('#body,.vwrap,.scroll,.scroller,.proselist,.match,.ckscroll,.nav,.sb,.pv,.md', {
    overflowAnchor: 'none',
});
atLegacy('.vgrid', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill,minmax(268px,1fr))',
    gap: 'var(--s3)',
    alignItems: 'start',
});
atLegacy('.acard', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer2)',
    padding: 'var(--s3)',
    cursor: 'pointer',
    position: 'relative',
    minHeight: '112px',
    overflow: 'hidden',
});
atLegacy('.acard:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.acard .t', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.acard .s', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginTop: '4px',
});
atLegacy('.acard .m', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginTop: '8px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.acard .ops', {
    position: 'absolute',
    right: '8px',
    top: '8px',
    display: 'flex',
    gap: '4px',
    opacity: '0',
});
atLegacy('.acard:hover .ops,.lrow:hover .ops,.kv:hover .ops', {
    opacity: '1',
});
atLegacy('.lrow .ops', {
    opacity: '0',
});
atLegacy('.kv .ops', {
    opacity: '0',
    marginLeft: 'auto',
});
atLegacy('.vrow', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) auto',
    gap: 'var(--s3)',
    height: '34px',
    alignItems: 'center',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    padding: '0 4px',
});
atLegacy('.vrow .nm', {
    color: 'var(--ink)',
});
atLegacy('.vrow .ops', {
    opacity: '0',
});
atLegacy('.vrow:hover .ops', {
    opacity: '1',
});
atLegacy('.proselist.fs1', {
    fontSize: '13px',
});
atLegacy('.proselist.fs2', {
    fontSize: '15px',
});
atLegacy('.proselist.fs3', {
    fontSize: '18px',
});
atLegacy('.para', {
    display: 'grid',
    gridTemplateColumns: '46px minmax(0,1fr) auto',
    gap: 'var(--s3)',
    padding: 'var(--s2) 0',
    borderBottom: '1px dashed var(--line)',
});
atLegacy('.para.hl', {
    background: 'var(--accent-soft)',
});
atLegacy('.para .no', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    paddingTop: '3px',
});
atLegacy('.para .tx', {
    maxWidth: '84ch',
    whiteSpace: 'pre-wrap',
});
atLegacy('.mk.dlg', {
    borderBottom: '2px solid var(--spk,#5bbcd6)',
});
atLegacy('.mk.inner', {
    borderBottom: '2px dashed var(--spk,#5bbcd6)',
    opacity: '.85',
});
atLegacy('.mk.asset', {
    borderBottom: '2px dotted #3ecf8e',
    cursor: 'pointer',
});
atLegacy('.mk.beat', {
    fontSize: '10px',
    color: '#7fb3e8',
    border: '1px solid #33404e',
    borderRadius: '4px',
    padding: '0 4px',
    margin: '0 3px',
    cursor: 'pointer',
});
atLegacy('.mk.note', {
    color: '#e6c229',
    fontSize: '11px',
    margin: '0 2px',
    cursor: 'pointer',
});
atLegacy('.para .tools', {
    display: 'flex',
    gap: '4px',
    opacity: '0',
});
atLegacy('.para:hover .tools', {
    opacity: '1',
});
atLegacy('.match', {
    borderLeft: '1px solid var(--line)',
    overflow: 'auto',
    padding: 'var(--s3) var(--s4)',
    background: 'var(--layer)',
    minHeight: '0',
});
/* 逐拍兑现核对（正文窗第四视图） */
atLegacy('#ckcols', {
    display: 'flex',
    gap: 'var(--s3)',
    flex: '1',
    minHeight: '0',
    padding: 'var(--s3) var(--s4)',
});
atLegacy('#ckcols[hidden]', {
    display: 'none',
});
atLegacy('.ckcol', {
    display: 'flex',
    flexDirection: 'column',
    minWidth: '0',
    flex: '1',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer2)',
});
atLegacy('.ckcol.wide', {
    flex: '1.9',
});
atLegacy('.ckhead', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    padding: '7px 10px',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    flex: 'none',
    flexWrap: 'wrap',
});
atLegacy('.ckinfo', {
    marginLeft: 'auto',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ckbtns', {
    marginLeft: 'auto',
    display: 'flex',
    gap: '6px',
});
atLegacy('.ckscroll', {
    overflow: 'auto',
    flex: '1',
    minHeight: '0',
});
atLegacy('.ckbrow', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 10px',
    borderBottom: '1px solid var(--line)',
    cursor: 'pointer',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});
atLegacy('.ckbrow:hover', {
    background: 'var(--layer3)',
});
atLegacy('.ckbrow.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
    borderLeft: '2px solid var(--accent)',
});
atLegacy('.ckbrow b', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    minWidth: '34px',
});
atLegacy('.ckbrow .t', {
    flex: '1',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.ckbrow .p', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ckbrow.miss .p', {
    color: 'var(--todo)',
});
atLegacy('.ckbrow.susp', {
    boxShadow: 'inset 2px 0 0 var(--warn)',
});
atLegacy('.ckbrow.susp .p', {
    color: 'var(--warn)',
});
atLegacy('.ckprow.susp', {
    boxShadow: 'inset 2px 0 0 var(--warn)',
});
atLegacy('.lchip', {
    fontSize: 'var(--fs1)',
    padding: '2px 8px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--park)',
    whiteSpace: 'nowrap',
    cursor: 'help',
});
atLegacy('.lchip.ok', {
    color: 'var(--ink3)',
});
atLegacy('.lchip.stale', {
    color: 'var(--warn)',
    borderColor: 'rgba(217,155,54,.45)',
    background: 'rgba(217,155,54,.10)',
});
atLegacy('.lchip.none', {
    borderStyle: 'dashed',
});
atLegacy('.lchip.stale+.vbtn.lscan', {
    borderColor: 'rgba(217,155,54,.45)',
    color: 'var(--warn)',
});
/* 工作台正文面：结构层面一条（真源在 layer.css·这里是回退页兜底） */
atLegacy('.pv-layer', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 18px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--wash)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.pv-layer-k', {
    fontSize: '10px',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
    border: '1px solid var(--line)',
    borderRadius: '99px',
    padding: '2px 7px',
    whiteSpace: 'nowrap',
});
atLegacy('.pv-layer b', {
    color: 'var(--ink2)',
    fontWeight: '600',
});
atLegacy('.pv-layer-m', {
    color: 'var(--ink3)',
});
atLegacy('.pv-layer .act', {
    marginLeft: 'auto',
});
atLegacy('.pv-layer.stale', {
    background: 'rgba(217,155,54,.10)',
});
atLegacy('.pv-layer.stale b,.pv-layer.stale .pv-layer-k', {
    color: 'var(--warn)',
});
atLegacy('.pv-layer.stale .pv-layer-k', {
    borderColor: 'rgba(217,155,54,.45)',
});
atLegacy('.ckprow', {
    display: 'flex',
    gap: '8px',
    padding: '6px 10px',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    lineHeight: '1.55',
});
atLegacy('.ckprow:hover', {
    background: 'var(--layer3)',
});
atLegacy('.ckprow .tx', {
    flex: '1',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ckprow .cl', {
    flex: 'none',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    maxWidth: '120px',
});
atLegacy('.ckprow.hit', {
    background: 'var(--accent-soft)',
    borderLeft: '2px solid var(--accent)',
});
atLegacy('.ckprow.orph', {
    borderLeft: '2px solid var(--todo)',
});
atLegacy('.ckprow.orph .cl', {
    color: 'var(--todo)',
});
atLegacy('.ckprow.sel', {
    outline: '1px solid var(--accent)',
});
atLegacy('.ckp', {
    padding: 'var(--s3) var(--s4)',
});
atLegacy('.ckp h4', {
    margin: '0 0 10px',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
atLegacy('.cksec', {
    margin: '0 0 12px',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    lineHeight: '1.6',
});
atLegacy('.cksec b', {
    display: 'block',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginBottom: '4px',
});
atLegacy('.cktag', {
    marginLeft: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ckmiss', {
    color: 'var(--todo)',
});
atLegacy('.cktx', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    whiteSpace: 'pre-wrap',
    lineHeight: '1.6',
});
atLegacy('.mrow', {
    display: 'grid',
    gridTemplateColumns: '52px minmax(0,1fr) auto',
    gap: 'var(--s2)',
    padding: '7px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    alignItems: 'center',
});
atLegacy('.mrow .pid', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--accent)',
});
atLegacy('.mrow em', {
    display: 'block',
    color: 'var(--ink3)',
    fontSize: '10px',
    fontStyle: 'normal',
});
atLegacy('.lrow', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) auto',
    gap: 'var(--s3)',
    padding: 'var(--s3)',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.lrow .h', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.lrow .q', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
    marginTop: '3px',
});
atLegacy('.lrow .c', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    marginTop: '2px',
});
atLegacy('.lrow .stale', {
    color: 'var(--warn)',
    fontSize: 'var(--fs1)',
    marginTop: '2px',
});
atLegacy('.lrow .acts', {
    display: 'flex',
    gap: '4px',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
});
atLegacy('.srcbar', {
    display: 'flex',
    gap: '4px',
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    flexWrap: 'wrap',
    position: 'sticky',
    top: '0',
    zIndex: '4',
    background: 'var(--layer)',
});
atLegacy('.srcbar .sep', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    alignSelf: 'center',
    marginLeft: '12px',
});
atLegacy('.glhead', {
    position: 'sticky',
    top: '0',
    zIndex: '3',
    background: 'var(--layer2)',
    borderBottom: '1px solid var(--line)',
    padding: '6px var(--s4)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
    margin: '10px 0 0',
});
atLegacy('.det .lrow', {
    gridTemplateColumns: 'minmax(0,1fr)',
    gap: '6px',
    padding: '8px 0',
});
atLegacy('.det .lrow .acts', {
    flexWrap: 'wrap',
});
atLegacy('.noteadd', {
    margin: '10px 0 2px',
});
atLegacy('.sbtn', {
    fontSize: 'var(--fs1)',
    padding: '4px 10px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    background: 'none',
});
atLegacy('.sbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.ritem', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer2)',
    padding: '8px',
    marginBottom: '8px',
    fontSize: 'var(--fs2)',
});
atLegacy('.ritem .h', {
    fontSize: '10px',
    color: 'var(--ink3)',
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
});
atLegacy('.ritem .q', {
    color: 'var(--ink)',
    marginTop: '4px',
});
atLegacy('.ritem .c', {
    color: 'var(--ink2)',
    marginTop: '2px',
});
atLegacy('.status', {
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
    padding: '6px var(--s5)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    display: 'flex',
    gap: 'var(--s4)',
    flexWrap: 'wrap',
});
atLegacy('.status b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '500',
});
atLegacy('.det', {
    position: 'fixed',
    right: '332px',
    top: '118px',
    width: 'min(430px,42vw)',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r3)',
    boxShadow: '0 18px 60px rgba(0,0,0,.45)',
    display: 'none',
    zIndex: '30',
});
atLegacy('.det.on', {
    display: 'flex',
    flexDirection: 'column',
});
atLegacy('.det .rz', {
    position: 'absolute',
    zIndex: '4',
});
atLegacy('.det .rz-l', {
    left: '-2px',
    top: '10px',
    bottom: '14px',
    width: '7px',
    cursor: 'ew-resize',
});
atLegacy('.det .rz-r', {
    right: '-2px',
    top: '10px',
    bottom: '14px',
    width: '7px',
    cursor: 'ew-resize',
});
atLegacy('.det .rz-b', {
    left: '12px',
    right: '16px',
    bottom: '-2px',
    height: '7px',
    cursor: 'ns-resize',
});
atLegacy('.det .rz-rb', {
    right: '-2px',
    bottom: '-2px',
    width: '16px',
    height: '16px',
    cursor: 'nwse-resize',
});
atLegacy('.det.sized .db', {
    maxHeight: 'none',
    flex: '1 1 auto',
});
atLegacy('.det.dragging', {
    boxShadow: '0 24px 70px rgba(0,0,0,.6)',
    opacity: '.96',
});
atLegacy('.det .dh', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    padding: 'var(--s3)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    cursor: 'grab',
    userSelect: 'none',
});
atLegacy('.det .dh:active', {
    cursor: 'grabbing',
});
atLegacy('.det.min .db,.det.min .dnav', {
    display: 'none',
});
/* M0：去掉 `!important`。理由三条——① 全仓 `.det` 自身从不设 `height`，这条 `height:auto` 没有对手，`!important` 从来是空转；
   ② 层内 `!important` 的优先级是**反的**（先声明的层更强），留在 `legacy-old` 里会反过来压过新系统同选择器；
   ③ `.min` 类在新形态里还没有产出者（抽屉是 M3 才做）。去掉后值不变，层级语义变干净。 */
atLegacy('.det.min', {
    height: 'auto',
});
atLegacy('.det.min .rz', {
    display: 'none',
});
atLegacy('.det .dnav', {
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
    padding: '6px var(--s3)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
    flexWrap: 'wrap',
});
atLegacy('.det .dnav select', {
    maxWidth: '150px',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r2)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    padding: '3px 6px',
});
atLegacy('.det .db', {
    padding: 'var(--s3)',
    maxHeight: '56vh',
    overflow: 'auto',
});
atLegacy('.det .line', {
    borderLeft: '2px solid var(--info)',
    padding: '6px var(--s2)',
    marginBottom: 'var(--s2)',
    background: 'var(--layer2)',
});
atLegacy('.det .line b', {
    display: 'block',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.det .line span', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
/* 台本行：四格（说话人／说给谁／怎么说／台词）都是就地改的取值格 */
atLegacy('.det .line b .dlgval', {
    fontSize: 'inherit',
    color: 'inherit',
});
