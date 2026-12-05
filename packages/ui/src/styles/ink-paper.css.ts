/** 旧平台的「纸墨」层（手写件）——逐字节移植：令牌与纸面底色都在这一份里。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */

/** 旧平台「纸墨」层（手写件·令牌与纸面·逐字节搬进来）——这一段装的是**纸与墨：底色与暖光、字体分工、去框线改墨痕、控件方角、墨点状态与折叠计数**。
 *  由 `ink.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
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
atLegacy('h1,h2,h3,.bi-ti,.bi-syn,.bi-say,.nb-quote', {
    fontFamily: 'var(--serif)',
});
atLegacy('.winhead h2', {
    fontWeight: '400',
    letterSpacing: '.06em',
});
atLegacy('.winhead .stat,.chip,.stbtn,.act,.kbd,.dcurve-h,.cv-lab', {
    fontFamily: 'var(--sans)',
});
/* ---------- 去框线：改成渐隐的墨痕 ---------- */
atLegacy('.top,.status,.winhead,.ar-h,.dtbar,.dcurve', {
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

/* 注：`gstart` 不是死类名——它是**条件拼接**挂上去的（章首那一块），不在按挂法搜索的五种模式里，
   差点被误删（实测 desk 页上 `.bitem.gstart` 有 2 个·删后 desk 三屏差 5.5%～5.7%）。教训：定性除了
   按挂法搜与字符串口径，还要看页面上该选择器到底命中几个元素。 */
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
/* `.para` 已删：旧正文段那一族零产出者——新平台的正文段在 `read/` 屏件里按哈希类写
   （实测读屏上挂的是 `read_seg__…`·旧名 `.para` 命中 0）。 */
/* ---------- 控件：方角·细墨边·不堆阴影 ---------- */
atLegacy('.act,.sbtn,.tab,.cchip,.stbtn', {
    borderRadius: '2px',
    fontFamily: 'var(--sans)',
    letterSpacing: '.04em',
    background: 'transparent',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    transition: 'border-color .25s,color .25s,background .25s',
});
atLegacy('.act:hover,.sbtn:hover,.tab:hover', {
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
/* 纸墨主题里挂在旧类名上的覆盖已拆掉死成员：`allopen`（全展开）、
   `.bi-dlg`／`.bi-prose`（旧对话与正文块）、`ni-tog`／`ni-recs`／`ni-rec`（旧 AI 栏批注行）、`vbtn`、
   `.para .tx`／`.dsyn .p`／`.ni-c`、`.bi-lab`／`.ar-meta`——这些类名全仓零产出者（两种口径搜过、
   且在 desk 页面上实测命中数也确为 0）。同一组里的活成员（`.act`／`.sbtn`／`.tab`／`.cchip`／`.stbtn`／
   `.chip`／`.kbd`／`.dcurve-h`／`.cv-lab`／`.bitem.gstart` 等）保留。 */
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
