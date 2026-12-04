/** 旧平台的「纸墨」层（手写件）——逐字节移植：令牌与纸面底色都在这一份里。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 「纸墨」主题层（手写件·`--replay` 不覆盖）——原型页只这一档。
   概念：一张在黄昏光线下摊开的宣纸。层级靠墨的浓淡（value）而不是靠框线与颜色；
   朱印只落在「你现在看的那一处」。底＝宣纸·字＝浓墨·地平线余晖从页面底部打上来。 */
atLegacy(':root', {
    vars: {
        '--bg': '#f1ece1',
        '--layer': '#ece6da',
        '--layer2': '#e6dfd1',
        '--layer3': '#ded5c6',
        '--line': 'rgba(58,50,40,.16)',
        '--line2': 'rgba(58,50,40,.30)',
        '--ink': '#2a251f',
        '--ink2': '#524a40',
        '--ink3': '#6f6656',
        '--accent': '#7a4f80',
        '--info': '#3f6285',
        '--ok': '#37704c',
        '--warn': '#96651c',
        '--todo': '#a8433a',
        '--park': '#7c7367',
        '--amber': '#8f5a1e',
        '--dusk': '#e0a35a',
        '--seal': '#b8402c',
        '--accent-soft': 'rgba(184,64,44,.09)',
        '--on': '#faf6ee',
        '--wash': 'rgba(42,37,31,.05)',
        '--wash2': 'rgba(42,37,31,.09)',
        '--grain': '#3a3226',
        '--grain-op': '.035',
        '--grain-blend': 'multiply',
        '--glow': 'rgba(226,152,74,.20)',
        '--glow2': 'rgba(150,96,140,.10)',
        '--shade': 'rgba(60,48,32,.18)',
        '--serif': '"Songti SC","Source Han Serif SC","Noto Serif SC","SimSun",Georgia,"Times New Roman",serif',
        '--sans': '"Segoe UI","Microsoft YaHei UI","PingFang SC",system-ui,sans-serif',
        '--fs1': '11px',
        '--fs2': '13px',
        '--fs3': '16px',
        '--fs4': '19px',
        '--fs6': '23px',
    },
    /* 当前拍的暖光底·不是旧橙色 */
});
/* ---------- 纸与墨 ---------- */
atLegacy('body', {
    background: 'var(--bg)',
    color: 'var(--ink)',
    fontFamily: 'var(--sans)',
    lineHeight: '1.75',
    WebkitFontSmoothing: 'antialiased',
    textRendering: 'optimizeLegibility',
});
atLegacy('body::after', {
    content: "''",
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '999',
    opacity: 'var(--grain-op)',
    mixBlendMode: 'var(--grain-blend)',
    backgroundSize: '9px 9px',
    backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='9'%3E%3Crect width='1' height='1' x='2' y='1' fill='%23000' opacity='.5'/%3E%3Crect width='1' height='1' x='6' y='3' fill='%23000' opacity='.35'/%3E%3Crect width='1' height='1' x='1' y='7' fill='%23000' opacity='.45'/%3E%3Crect width='1' height='1' x='4' y='5' fill='%23000' opacity='.3'/%3E%3C/svg%3E\")",
});
/* 地平线余晖：底部一层暖光·往上渐隐 */
atLegacy('body::before', {
    content: "''",
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '0',
    background: 'radial-gradient(120% 62% at 50% 116%,var(--glow) 0%,var(--glow2) 38%,transparent 70%)',
});
atLegacy('.top,.wrap,.status,#airail', {
    position: 'relative',
    zIndex: '1',
});
atLegacy('::selection', {
    background: 'rgba(184,64,44,.22)',
    color: 'var(--ink)',
});
/* ---------- 字：正文用墨笔衬线·元信息用无衬线小字 ---------- */
atLegacy('h1,h2,h3,.bi-ti,.bi-syn,.bi-say,.para .tx,.dsyn .p,.ni-c,.nb-quote', {
    fontFamily: 'var(--serif)',
});
atLegacy('.winhead h2', {
    fontWeight: '400',
    letterSpacing: '.06em',
});
atLegacy('.winhead .stat,.chip,.stbtn,.act,.kbd,.bi-lab,.ar-meta,.dcurve-h,.cv-lab', {
    fontFamily: 'var(--sans)',
});
/* ---------- 去框线：改成渐隐的墨痕 ---------- */
atLegacy('.top,.status,.winhead,.ar-h,.ar-meta,.dtbar,.dcurve', {
    borderColor: 'transparent',
    backgroundImage:
        'linear-gradient(90deg,transparent 0,var(--line) 12%,var(--line2) 50%,var(--line) 88%,transparent 100%)',
    backgroundSize: '100% 1px',
    backgroundPosition: 'bottom',
    backgroundRepeat: 'no-repeat',
});
atLegacy('.bitem', {
    borderBottom: 'none',
    padding: '22px 26px 24px',
});
atLegacy('.bitem::after', {
    content: "''",
    position: 'absolute',
    left: '6%',
    right: '26%',
    bottom: '0',
    height: '1px',
    opacity: '.55',
    background: 'linear-gradient(90deg,transparent,var(--line) 18%,var(--line2) 55%,transparent)',
});
atLegacy('.bitem.gstart', {
    borderTop: 'none',
});
atLegacy('.bitem.gstart::before', {
    content: "''",
    position: 'absolute',
    left: '0',
    right: '0',
    top: '0',
    height: '1px',
    opacity: '.9',
    background: 'linear-gradient(90deg,transparent,var(--line2) 20%,var(--line2) 70%,transparent)',
});
atLegacy('.para', {
    borderBottom: '1px dashed var(--line)',
});
/* ---------- 控件：方角·细墨边·不堆阴影 ---------- */
atLegacy('.act,.sbtn,.vbtn,.tab,.cchip,.stbtn', {
    borderRadius: '2px',
    fontFamily: 'var(--sans)',
    letterSpacing: '.04em',
    background: 'transparent',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    transition: 'border-color .25s,color .25s,background .25s',
});
atLegacy('.act:hover,.sbtn:hover,.vbtn:hover,.tab:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--ink3)',
    background: 'var(--wash)',
});
atLegacy('.tab', {
    borderColor: 'transparent',
});
atLegacy('.tab.on', {
    color: 'var(--ink)',
    background: 'var(--wash2)',
    borderColor: 'transparent',
    boxShadow: 'inset 0 -2px 0 var(--seal)',
});
atLegacy('.sbtn', {
    borderColor: 'transparent',
    padding: '3px 10px',
});
atLegacy('.sbtn.on', {
    color: 'var(--ink)',
    background: 'var(--wash2)',
    boxShadow: 'inset 0 -1px 0 var(--accent)',
});
atLegacy('.act.pri', {
    borderColor: 'var(--seal)',
    color: 'var(--seal)',
});
atLegacy('.act.pri:hover', {
    background: 'rgba(184,64,44,.10)',
});
atLegacy('.act.dan', {
    borderColor: 'rgba(168,67,58,.55)',
    color: 'var(--todo)',
});
atLegacy('.stbtn', {
    fontSize: '11px',
    padding: '2px 8px',
});
atLegacy('.stbtn.done', {
    borderColor: 'rgba(63,122,85,.55)',
    color: 'var(--ok)',
    background: 'rgba(63,122,85,.10)',
});
atLegacy('.stbtn.partial', {
    borderColor: 'rgba(150,101,28,.55)',
    color: 'var(--warn)',
    background: 'rgba(150,101,28,.10)',
});
atLegacy('.stbtn.todo', {
    borderColor: 'rgba(168,67,58,.55)',
    color: 'var(--todo)',
    background: 'rgba(168,67,58,.08)',
});
atLegacy('.pill', {
    border: '1px solid var(--line)',
    background: 'var(--wash)',
    borderRadius: '2px',
    color: 'var(--ink2)',
});
atLegacy('.pill.warn', {
    borderColor: 'rgba(150,101,28,.5)',
    color: 'var(--warn)',
});
atLegacy('.chip', {
    border: '1px dashed var(--line2)',
    color: 'var(--ink3)',
    borderRadius: '2px',
});
atLegacy('textarea.inl,input.inl', {
    background: 'var(--wash)',
    border: '1px solid var(--line2)',
    borderRadius: '2px',
    color: 'var(--ink)',
});
atLegacy('textarea.inl:focus,input.inl:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});
/* ---------- 墨点状态·折叠计数 ---------- */
atLegacy('.dotst', {
    width: '9px',
    height: '9px',
    borderRadius: '50%',
    display: 'inline-block',
    border: '1px solid var(--line2)',
    flex: '0 0 auto',
});
atLegacy('.dotst.todo', {
    borderColor: 'var(--todo)',
    background: 'transparent',
});
atLegacy('.dotst.proc', {
    background: 'var(--warn)',
    borderColor: 'var(--warn)',
    opacity: '.6',
});
atLegacy('.dotst.done', {
    background: 'var(--ok)',
    borderColor: 'var(--ok)',
});
atLegacy('.dotst.rej', {
    background: 'var(--todo)',
    borderColor: 'var(--todo)',
});
atLegacy('.dotnote', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    lineHeight: '15px',
    color: 'var(--ink3)',
    border: '1px solid var(--line2)',
    borderRadius: '99px',
    padding: '0 6px',
    fontStyle: 'normal',
});
atLegacy('.dotnote.open', {
    color: 'var(--warn)',
    borderColor: 'var(--warn)',
});
atLegacy('.bi-tens i', {
    width: '6px',
    height: '6px',
    border: '1px solid var(--line2)',
    background: 'transparent',
});
atLegacy('.bi-tens i.on', {
    background: 'var(--amber)',
    borderColor: 'var(--amber)',
});
atLegacy('.bi-acts .act', {
    width: '28px',
    padding: '3px 0',
    textAlign: 'center',
    fontSize: '13px',
});
atLegacy('.bi-fold', {
    alignItems: 'baseline',
});
atLegacy('.sec', {
    display: 'none',
});
atLegacy('.sec.on', {
    display: 'block',
});
atLegacy('.dscroll.allopen .sec', {
    display: 'block',
});
atLegacy('.bi-dlg,.bi-prose', {
    marginTop: '14px',
});
atLegacy('.ni-tog', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.08em',
    color: 'var(--ink3)',
    cursor: 'pointer',
    borderBottom: '1px solid var(--line2)',
});
atLegacy('.ni-recs', {
    display: 'none',
    marginTop: '8px',
});
atLegacy('.ni-rec.on .ni-recs', {
    display: 'block',
});
atLegacy('.cv-key i', {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    display: 'inline-block',
    marginRight: '5px',
});
atLegacy('.dcurve-h', {
    display: 'flex',
    alignItems: 'center',
    letterSpacing: '.08em',
    color: 'var(--ink3)',
});
/* ---------- 工作台：留白是结构 ---------- */
atLegacy('.bi-h', {
    gap: '12px',
});
atLegacy('.bi-id', {
    fontFamily: 'var(--mono)',
    color: 'var(--amber)',
    fontSize: 'var(--fs2)',
    letterSpacing: '.06em',
});
atLegacy('.bi-ti', {
    fontSize: 'var(--fs4)',
    fontWeight: '400',
    letterSpacing: '.03em',
    color: 'var(--ink)',
});
atLegacy('.bi-syn', {
    fontSize: 'var(--fs-syn)',
    lineHeight: '2.05',
    color: 'var(--ink)',
    marginTop: '10px',
    letterSpacing: '.012em',
});
atLegacy('.bi-time', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
    letterSpacing: '.04em',
});
atLegacy('.bi-fold', {
    display: 'flex',
    gap: '14px',
    marginTop: '14px',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.bi-fold b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '500',
});
atLegacy('.bi-fold span', {
    cursor: 'pointer',
    borderBottom: '1px solid transparent',
    paddingBottom: '2px',
});
atLegacy('.bi-fold span:hover', {
    color: 'var(--ink)',
    borderBottomColor: 'var(--line2)',
});
/* 台本：这一段是「说出来的话」，用斜体＋主题色淡底标出来。
   底色走 --accent（紫毫）而不是 --accent-soft（那一层是「当前拍」的朱光），两者不打架。 */
atLegacy('.bi-dl', {
    background:
        'linear-gradient(100deg, color-mix(in srgb, var(--accent) 24%, transparent) 0%, color-mix(in srgb, var(--accent) 9%, transparent) 64%, color-mix(in srgb, var(--accent) 3%, transparent) 100%)',
    borderLeft: '3px solid var(--accent)',
    borderRadius: '0 8px 8px 0',
    padding: '8px 13px 9px 13px',
    margin: '0 0 12px 2px',
    fontStyle: 'italic',
});
atLegacy('.bi-who', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
    letterSpacing: '.03em',
});
atLegacy('.bi-who .did', {
    fontStyle: 'normal',
    fontSize: 'var(--fs1)',
    opacity: '.8',
});
atLegacy('.bi-who .dv.spk,.bi-who .dv.to', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.bi-who .man', {
    color: 'var(--ink2)',
});
atLegacy('.bi-say', {
    fontSize: 'var(--fs-syn)',
    lineHeight: '1.95',
    color: 'var(--ink)',
    marginTop: '5px',
});
/* 台本这一节的开关标签也用主题色，一眼看出「这一节是台词」 */
atLegacy('.bi-fold span[data-fold="dlg"],.bi-fold span[data-fold="dlg"] b', {
    color: 'var(--accent)',
});
atLegacy('.bi-prose .para .tx', {
    fontSize: 'var(--fs3)',
    lineHeight: '2.05',
    color: 'var(--ink)',
});
atLegacy('.dcurve', {
    vars: {
        '--cvpad': '22px',
    },
    background: 'transparent',
    padding: '10px var(--cvpad) 6px',
    flex: '0 0 auto',
    overflow: 'hidden',
});
atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});
atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--amber)',
    strokeWidth: '1.6',
});
/* 曲线下方：一层往下渐隐的暖墨面 */
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});
atLegacy('.cv-wash-a', {
    stopColor: 'var(--amber)',
    stopOpacity: '.26',
});
atLegacy('.cv-wash-b', {
    stopColor: 'var(--amber)',
    stopOpacity: '.07',
});
/* 曲线图窗口的下边缘：与曲线图区域同宽的一条琥珀边缘色（两头不渐隐）*/
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad)',
    right: 'var(--cvpad)',
    bottom: '0',
    height: '2px',
    background: 'var(--amber)',
    opacity: '.85',
});
atLegacy('.cv-pt', {
    fill: 'var(--amber)',
});
atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});
/* 当前被选中的拍：柔和的夕阳黄昏色（与已验收的绿、未验收的赭墨区分开）*/
atLegacy('.cv-pt.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--amber)',
    strokeWidth: '1.4',
    filter: 'drop-shadow(0 0 5px rgba(224,163,90,.7))',
});
atLegacy('.cv-pt.ok.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--ok)',
    strokeWidth: '1.6',
});
atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});
atLegacy('.cv-blab', {
    fill: 'var(--bg)',
    fontSize: '9px',
});
atLegacy('.cv-grid', {
    stroke: 'var(--line)',
});
atLegacy('.cv-batch', {
    stroke: 'var(--line2)',
    strokeDasharray: '2 4',
});
atLegacy('.cv-lab', {
    fill: 'var(--ink3)',
    fontSize: '10px',
    fontFamily: 'var(--sans)',
});
atLegacy('.cv-key', {
    display: 'inline-flex',
    gap: '5px',
    alignItems: 'center',
    marginRight: '14px',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.dtbar', {
    padding: '10px 26px',
});
atLegacy('.cchip', {
    padding: '4px 11px',
    fontSize: 'var(--fs2)',
    borderColor: 'transparent',
    background: 'transparent',
    color: 'var(--ink3)',
    position: 'relative',
    borderRadius: '2px',
});
atLegacy('.cchip:hover', {
    color: 'var(--ink)',
    background: 'var(--wash)',
});
atLegacy('.cchip .cdot', {
    display: 'inline-block',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    marginRight: '7px',
    verticalAlign: '1px',
});
atLegacy('.cchip.arch .cdot', {
    background: 'var(--ok)',
});
atLegacy('.cchip.design .cdot', {
    background: 'var(--warn)',
});
atLegacy('.cchip.written .cdot', {
    background: 'var(--info)',
});
atLegacy('.cchip.none .cdot', {
    background: 'transparent',
    border: '1px solid var(--ink3)',
});
atLegacy('.cchip.on', {
    background: 'transparent',
    color: 'var(--ink)',
    borderColor: 'var(--seal)',
});
atLegacy('.cchip .ccnt', {
    background: 'transparent',
    color: 'var(--warn)',
    marginLeft: '7px',
    fontFamily: 'var(--mono)',
});
/* ---------- 右侧常驻栏：只留「你写的那一句」 ---------- */
atLegacy('#airail', {
    background: 'var(--layer)',
    borderLeft: 'none',
});
atLegacy('#airail::before', {
    content: "''",
    position: 'absolute',
    left: '0',
    top: '0',
    bottom: '0',
    width: '1px',
    opacity: '.75',
    background: 'linear-gradient(180deg,transparent,var(--line) 12%,var(--line2) 50%,var(--line) 88%,transparent)',
});
atLegacy('body[data-rail="off"] #airail::before', {
    display: 'none',
});
atLegacy('.ar-h', {
    padding: '12px 14px',
    background: 'transparent',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.ar-h b', {
    fontFamily: 'var(--serif)',
    fontWeight: '400',
    letterSpacing: '.16em',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
atLegacy('.ar-fold', {
    borderColor: 'transparent',
    color: 'var(--ink3)',
});
atLegacy('.ar-fold:hover', {
    borderColor: 'var(--line2)',
    background: 'var(--wash)',
    color: 'var(--ink)',
});
atLegacy('.ar-cnt:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.ar-cnt.on', {
    background: 'transparent',
    borderColor: 'var(--line2)',
});
/* 收起态的唯一入口：贴在纸边上的书签（竖排字·带待处理条数） */
atLegacy('.ar-tab', {
    background: 'var(--layer)',
    borderColor: 'var(--line2)',
    color: 'var(--ink2)',
    borderRadius: '3px 0 0 3px',
});
atLegacy('.ar-tab:hover', {
    background: 'var(--layer2)',
    borderColor: 'var(--ink3)',
    color: 'var(--ink)',
});
atLegacy('.ar-tab-txt', {
    fontFamily: 'var(--serif)',
    letterSpacing: '.16em',
    lineHeight: '1.2',
});
atLegacy('.ar-tab-n', {
    background: 'var(--warn)',
    color: '#f7f1e6',
});
atLegacy('.ar-tab.zero .ar-tab-n', {
    background: 'transparent',
    borderColor: 'var(--line2)',
    color: 'var(--ink3)',
});
atLegacy('.ar-list', {
    padding: '12px 14px',
});
atLegacy('.nitem', {
    background: 'transparent',
    border: 'none',
    borderLeft: '1px solid var(--accent)',
    borderRadius: '0',
    padding: '10px 0 12px 14px',
    margin: '0 0 18px',
});
atLegacy('.nitem.hold', {
    opacity: '.45',
    borderLeftColor: 'var(--line2)',
});
atLegacy('.ni-h', {
    gap: '10px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.ni-q', {
    margin: '8px 0 6px',
    padding: '0',
    borderLeft: 'none',
    background: 'transparent',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.7',
    maxHeight: '2.6em',
    overflow: 'hidden',
    fontFamily: 'var(--serif)',
});
atLegacy('.ni-c', {
    fontSize: 'var(--fs3)',
    lineHeight: '1.9',
    color: 'var(--ink)',
});
atLegacy('.ni-rec', {
    marginTop: '10px',
    paddingTop: '0',
    borderTop: 'none',
});
atLegacy('.ni-rc', {
    color: 'var(--ink2)',
});
atLegacy('.ni-acts', {
    gap: '2px',
    marginTop: '10px',
    opacity: '.35',
    transition: 'opacity .25s',
});
atLegacy('.nitem:hover .ni-acts', {
    opacity: '1',
});
atLegacy('.ni-acts .act', {
    borderColor: 'transparent',
    padding: '3px 8px',
    fontSize: '11px',
});
atLegacy('.ar-ai', {
    background: 'transparent',
    borderTop: '1px solid var(--line)',
});
/* ---------- 浮层与抽屉：纸上浮纸 ---------- */
atLegacy('.det,.sheet,.notebox', {
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: '3px',
    boxShadow: '0 18px 50px var(--shade)',
});
atLegacy('.det .dh,.sheet .sh', {
    background: 'var(--layer2)',
});
atLegacy('.toast', {
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
    color: 'var(--ink)',
    borderRadius: '2px',
});
/* ---------- 状态条与角标：最低存在感 ---------- */
atLegacy('.status', {
    color: 'var(--ink3)',
    fontSize: '10px',
    letterSpacing: '.06em',
});
atLegacy('.status b', {
    color: 'var(--ink2)',
});
atLegacy('.proto-badge', {
    background: 'var(--layer)',
    borderColor: 'var(--line2)',
    fontFamily: 'var(--sans)',
    boxShadow: '0 8px 26px var(--shade)',
});
atLegacy('.proto-badge .dot', {
    background: 'var(--amber)',
});
