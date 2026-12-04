/** 旧平台改版层手写件（旧 `layer.css`）拆成的三段之一——逐字节移植：拆段只为单文件行数，拼回来与旧件逐字节相同。
 *  这一段＝版面与顶栏／阅读宽度那一族规则。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { createGlobalVar } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 原型重放·改版层样式（手写件·`--replay` 不覆盖）。
   平台现行样式在 platform.css（生成件·逐字来自 tools/platform_page.py 的 CSS 常量）；
   这一份只写改版要改的东西：同选择器后写即覆盖，不改生成件。
   看现行界面＝地址加 ?base=1。 */
atLegacy(':root', {
    vars: {
        '--railw': 'clamp(320px,24vw,420px)',
        '--railtab': '34px',
    },
});
/* 版面口径（负责人 2026-11-20 定）：随窗口收窄，不钉一档，也不悬浮覆盖——会话栏永远占自己那一列，
   台面跟着变窄、文字重新换行、高度自己调。≥1200 栏 320—420；≤1180 收到 280—380；≤860 收到 250—300；
   ≤620 收到 220—260；≤860 开局收起（N 或右边竖标签拉开）。整页不横向滚。 */
atLegacy('body', {
    minWidth: '0',
});
/* 底部那一行不再显示（负责人 2026-11-20 定）：只放服务地址与键位提示，不值一行台面；键位照用。 */
atLegacy('footer.status', {
    display: 'none',
});
atLegacy(':root', {
    '@media': {
        '(max-width:1180px)': {
            vars: {
                '--railw': 'clamp(280px,26vw,380px)',
            },
        },
    },
});
atLegacy(':root', {
    '@media': {
        '(max-width:860px)': {
            vars: {
                '--railw': 'clamp(250px,42vw,300px)',
            },
        },
    },
});
atLegacy('.brand span', {
    '@media': {
        '(max-width:860px)': {
            display: 'none',
        },
    },
});
/* 窄档先把品牌副题收掉·顶栏少换一行 */
atLegacy('.top', {
    '@media': {
        '(max-width:860px)': {
            gap: '12px',
        },
    },
});
atLegacy(':root', {
    '@media': {
        '(max-width:620px)': {
            vars: {
                '--railw': 'clamp(220px,46vw,260px)',
            },
        },
    },
});
atLegacy('.ar-h>b', {
    '@media': {
        '(max-width:620px)': {
            display: 'none',
        },
    },
});
/* 栏窄到这份上：头部那行摆不下「AI 会话」四个字，先收掉它（入口在顶栏图标与页签上都还在） */
atLegacy('.ar-h', {
    '@media': {
        '(max-width:620px)': {
            gap: '6px',
        },
    },
});
/* 不显示滚动条（负责人 2026-11-18）：滚动照用·条不出现也不占位 */
atLegacy('*', {
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
});
atLegacy('*::-webkit-scrollbar', {
    width: '0',
    height: '0',
    display: 'none',
});
/* 适配：body 是 grid（单列）·列宽默认 auto 会被顶栏一行撑得比窗口宽（右侧栏就被顶到窗口外）
   → 列宽钉在视口内，顶栏与选章条各自内部滚 */
atLegacy('body', {
    gridTemplateColumns: 'minmax(0,1fr)',
});
/* ---------- 阅读宽度：正文类铺满所在行，左右空余等量（行的内边距就是空余） ----------
   阅读宽度不用 ch 单位：ch 是「0」字形宽，中文一个字约 2ch，62ch 实际只有 31 字一行，
   而且它只截不涨——窗口再宽也停在同一个字数上，行数与块高就成了常数的函数。
   生成件里的同类上限（platform.css 的 .para .tx 84ch、.md p 84ch）在这一层一并放开；
   原型定稿后回写 tools/platform_page.py 的 CSS 常量。 */
atLegacy('.md p,.para .tx', {
    maxWidth: 'none',
});
/* ---------- A 顶栏：窗口钮归三组·宽度不够时按级让位 ----------
   让位顺序：tabs 先缩（内部横向滚·下限 220px）→ 「已同步」胶囊按宽度隐掉 → 实在放不下整块换行。
   .tools 不参与压缩（flex:0 0 auto）：它被压到比内容窄就会溢出到视口外，而滚动条全局隐藏＝看不见也滚不到（显示 Aa 就是这么没的）。 */
atLegacy('.top', {
    padding: '8px 16px',
    gap: '12px',
    minWidth: '0',
    flexWrap: 'wrap',
    rowGap: '6px',
    position: 'relative',
});
atLegacy('html .top', {
    zIndex: '70',
});
atLegacy('.brand', {
    whiteSpace: 'nowrap',
    flex: '0 0 auto',
});
atLegacy('.brand>div:last-child', {
    display: 'block',
});
atLegacy('.tabs', {
    flexWrap: 'nowrap',
    gap: '0',
    alignItems: 'center',
    flex: '1 1 0',
    minWidth: '220px',
    overflowX: 'auto',
});
/* flex-basis 必须给 0：flex 能不能同行是拿假想尺寸（auto＝内容宽）算的，
   给 auto 的话 tab 行内容宽（~800）一加进去，tools 就被判成“放不下”而整块换行。 */
atLegacy('.tgroup', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    padding: '0 9px',
    borderRight: '1px solid var(--line)',
});
atLegacy('.tgroup:first-child', {
    paddingLeft: '0',
});
atLegacy('.tgroup:last-child', {
    borderRight: 'none',
});
atLegacy('.tab', {
    padding: '5px 10px',
    fontSize: 'var(--fs2)',
    whiteSpace: 'nowrap',
});
atLegacy('.tab.new', {
    color: 'var(--accent)',
});
/* 顶栏中间那一组＝点一下向下展开的流式列表（不管宽度够不够都用这一模式） */
atLegacy('#tabs', {
    position: 'relative',
    overflow: 'visible',
});
atLegacy('.tgroup-drop', {
    paddingRight: '0',
});
atLegacy('.tdrop em', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    marginLeft: '5px',
    fontSize: 'var(--fs1)',
});
atLegacy('.tdrop .car', {
    display: 'inline-block',
    width: '0',
    height: '0',
    marginLeft: '7px',
    border: '3.5px solid transparent',
    borderTopColor: 'currentColor',
    verticalAlign: '2px',
    opacity: '.68',
});
atLegacy('.tdrop.open .car', {
    transform: 'translateY(-3px) rotate(180deg)',
    opacity: '1',
});
atLegacy('.nav-pop', {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    left: '0',
    right: '0',
    zIndex: '60',
});
atLegacy('.nav-pop[hidden]', {
    display: 'none',
});
atLegacy('.nav-pop-in', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    padding: '9px 10px',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: '10px',
    boxShadow: '0 16px 34px rgba(24,16,10,.16)',
});
atLegacy('.nav-i', {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '2px',
    flex: '1 1 148px',
    minWidth: '0',
    padding: '7px 11px',
    border: '1px solid transparent',
    borderRadius: '8px',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    textAlign: 'left',
    cursor: 'pointer',
});
atLegacy('.nav-i b', {
    fontWeight: '600',
    color: 'var(--ink)',
    letterSpacing: '.02em',
    whiteSpace: 'nowrap',
});
atLegacy('.nav-i span', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.04em',
});
atLegacy('.nav-i:hover', {
    background: 'var(--wash)',
    borderColor: 'var(--line)',
});
atLegacy('.nav-i.on', {
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
});
atLegacy('.nav-i.on b', {
    color: 'var(--accent)',
});
atLegacy('.tools', {
    gap: '6px',
    flexWrap: 'nowrap',
    alignItems: 'center',
    flex: '0 0 auto',
});
atLegacy('.tgroup-lab', {
    '@media': {
        '(max-width:1560px)': {
            display: 'none',
        },
    },
});
atLegacy('.tgroup', {
    '@media': {
        '(max-width:1560px)': {
            padding: '0 4px',
        },
    },
});
/* 顶栏不显示同步新鲜度（「已同步 Xs前」）·R 键立即重取照旧 */
atLegacy('#livepill', {
    display: 'none',
});
atLegacy('#tools .uictl', {
    display: 'none',
});
atLegacy('#tools.showctl .uictl', {
    display: 'inline-flex',
});
atLegacy('#ctlbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
/* ---------- B 左栏：九步图例不再占位（本章读数按负责人意见不做） ---------- */
/* body 的网格行：让 .wrap 吃剩余高度、状态条按内容高。
   生成件写的是 auto auto 1fr auto——.wrap 自动、状态条吃 1fr；内容短的窗口（无正文的阅读页）
   会把这 1fr 全给状态条，屏幕上长出一条 190px 高的空底栏。 */
atLegacy('body', {
    gridTemplateRows: 'auto minmax(0,1fr) auto',
});
atLegacy('.wrap', {
    gridTemplateColumns: '186px minmax(0,1fr)',
});
atLegacy('.nav', {
    padding: '10px 8px',
});
atLegacy('.nav .grp', {
    display: 'none',
});
atLegacy('.nav .chap', {
    padding: '4px 6px',
    fontSize: 'var(--fs2)',
});
atLegacy('.nav .chap .stage', {
    fontSize: '10px',
});
/* 待处理批注只在选章条上显示·左栅章表不再重复一遍 */
atLegacy('.nav .chap .cnt', {
    display: 'none',
});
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
/* ---------- D 工作台：横向选章条＋曲线可展开＋一个合并大列表 ---------- */
atLegacy('.desk-head', {
    gap: '10px',
    padding: '8px 14px',
});
atLegacy('.chapstrip', {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
    overflowY: 'hidden',
    flex: '1',
    minWidth: '0',
    padding: '2px 0',
});
atLegacy('.cchip', {
    position: 'relative',
    flex: '0 0 auto',
    padding: '5px 11px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    background: 'var(--layer2)',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});
atLegacy('.cchip:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--line2)',
});
atLegacy('.cchip.none', {
    color: 'var(--ink3)',
});
atLegacy('.cchip.newchap', {
    color: 'var(--ink3)',
    border: '1px dashed var(--line2)',
});
atLegacy('.cchip.newchap:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--ink3)',
    background: 'transparent',
});
atLegacy('.cchip .ccnt', {
    display: 'inline-block',
    marginLeft: '6px',
    minWidth: '14px',
    padding: '0 4px',
    borderRadius: '99px',
    background: 'var(--warn)',
    color: '#1b1206',
    fontSize: '10px',
    fontFamily: 'var(--mono)',
});
/* 工作台：曲线是一条自己的带·不盖列表·列表在带下面自己滚 */
atLegacy('body[data-win="desk"] #body', {
    overflow: 'hidden',
});
atLegacy('.dtbar', {
    flex: '0 0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    rowGap: '6px',
    gap: '10px',
    alignItems: 'center',
    padding: '8px 14px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.dtbar .act.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.dtbar .act.ic', {
    width: '32px',
    height: '26px',
    padding: '0',
    borderColor: 'transparent',
    background: 'transparent',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
});
atLegacy('.dtbar .act.ic:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.dtbar .act.ic.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
atLegacy('.dtbar .act.ic svg', {
    width: '17px',
    height: '17px',
    display: 'block',
});
/* 本章待处理批注：张力曲线那一行右侧的一行小注（无框无底无圆点·不跟图标钮争） */
atLegacy('.dtbar .dnote', {
    marginLeft: 'auto',
    flex: '0 0 auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    minHeight: '26px',
    padding: '0 2px',
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
    letterSpacing: '.02em',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
});
atLegacy('.dtbar .dnote b', {
    fontFamily: 'var(--mono)',
    fontWeight: '600',
    color: 'var(--warn)',
});
atLegacy('.dtbar .dnote .dnote-h', {
    opacity: '.72',
});
atLegacy('.dtbar .dnote:hover', {
    color: 'var(--ink2)',
});
/* ---------- 工作台两个审查面：剧情（按拍）／正文（按段） ---------- */
atLegacy('.dtbar .dseg', {
    display: 'inline-flex',
    border: '1px solid var(--line2)',
    borderRadius: '8px',
    overflow: 'hidden',
    flex: '0 0 auto',
});
atLegacy('.dtbar .dseg-b', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '5px 14px',
    minWidth: '52px',
    cursor: 'pointer',
});
atLegacy('.dtbar .dseg-b + .dseg-b', {
    borderLeft: '1px solid var(--line)',
});
atLegacy('.dtbar .dseg-b.on,.dtbar .dseg-b[aria-pressed="true"]', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.dtbar .dseg-b:hover', {
    color: 'var(--ink)',
});
atLegacy('body[data-mode="prose"] #d-curve,body[data-mode="prose"] .dcurve', {
    display: 'none',
});
atLegacy('.pv-row', {
    display: 'grid',
    gridTemplateColumns: '136px minmax(0,1fr) 100px',
    gap: '12px',
    alignItems: 'start',
    padding: '13px 18px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.pv-row:hover', {
    background: 'var(--wash)',
});
atLegacy('.pv-row.sel', {
    background: 'var(--accent-soft)',
    boxShadow: 'inset 3px 0 0 var(--seal)',
});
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
atLegacy('.pv-gut', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px',
    paddingTop: '3px',
});
atLegacy('.pv-no', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--ink3)',
});
/* 段落审批态：只显示状态，不在这里点（改态走右侧 ✓／✗） */
/* 段落审批态（负责人 2026-11-18）：不包围框、不占位——只当一行小字注在段号后面，
   靠颜色分态（待验收=琥珀·处理中=蓝·已验收=绿·驳回=红）；写成胶囊会把左栏撑宽、和正文抢眼 */
atLegacy('.pv-st', {
    border: '0',
    background: 'none',
    color: 'var(--warn)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    whiteSpace: 'nowrap',
    display: 'inline-block',
    lineHeight: '1.5',
    letterSpacing: '.03em',
});
atLegacy('.pv-st.ok', {
    color: 'var(--ok)',
});
atLegacy('.pv-st.proc', {
    color: 'var(--info)',
});
atLegacy('.pv-st.no', {
    color: 'var(--todo)',
});
atLegacy('.pv-st.stale', {
    color: 'var(--ink3)',
    textDecoration: 'line-through dotted var(--warn) 1px',
    textUnderlineOffset: '3px',
});
atLegacy('.pv-row.stale', {
    background: 'rgba(176,134,52,.055)',
});
atLegacy('.pv-layer-v', {
    fontSize: '11px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    letterSpacing: '.02em',
});
atLegacy('.pv-layer-v.stale', {
    color: 'var(--warn)',
});
/* 段上验收钮（正文面·主行动）：不盒不底、与状态小字和同一调子——虚线代可点；已验收时换成「↺ 撤销」 */
atLegacy('.pv-acc', {
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    cursor: 'pointer',
    letterSpacing: '.03em',
    borderBottom: '1px dashed var(--line2)',
    lineHeight: '1.5',
    whiteSpace: 'nowrap',
});
atLegacy('.pv-acc:hover', {
    color: 'var(--accent)',
    borderBottomColor: 'var(--accent)',
});
atLegacy('.pv-acc.on', {
    color: 'var(--ink3)',
});
atLegacy('.pv-acts', {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '10px',
});
atLegacy('.pv-acc', {
    opacity: '.66',
});
atLegacy('.pv-row:hover .pv-acc,.pv-row.sel .pv-acc', {
    opacity: '1',
});
atLegacy('.pv-acc.on:hover', {
    color: 'var(--warn)',
    borderBottomColor: 'var(--warn)',
});
atLegacy('.pv-acc.no', {
    color: 'var(--todo)',
});
atLegacy('.stbtn.stale', {
    opacity: '.62',
    textDecoration: 'line-through dotted var(--warn) 1px',
    textUnderlineOffset: '3px',
});
/* 锚拍小标（1.1→去剧情面）：与状态小字同一调子——无底无框，虚线示可点，别在这一行里抢眼 */
atLegacy('.pv-bt', {
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    cursor: 'pointer',
    letterSpacing: '.02em',
    borderBottom: '1px dashed var(--line2)',
    lineHeight: '1.5',
});
atLegacy('.pv-bt:hover', {
    color: 'var(--accent)',
    borderBottomColor: 'var(--accent)',
});
atLegacy('.pv-nt', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--warn)',
});
atLegacy('.pv-tx', {
    margin: '0',
    fontSize: '15px',
    lineHeight: '1.85',
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
    textWrap: 'pretty',
});
atLegacy('.pv-act', {
    display: 'flex',
    gap: '4px',
    justifyContent: 'flex-end',
    opacity: '0',
    transition: 'opacity .12s',
});
atLegacy('.pv-act .act', {
    padding: '4px 5px',
    minWidth: '25px',
    textAlign: 'center',
    fontSize: '11px',
    lineHeight: '1.3',
});
atLegacy('.pv-row:hover .pv-act,.pv-row:focus-within .pv-act', {
    opacity: '1',
});
/* ---------- 阅读页：只读正文（不审批、不验收） ---------- */
atLegacy('body[data-win="read"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr)',
});
atLegacy('body[data-win="read"] .nav,body[data-win="read"] #airail', {
    display: 'none',
});
atLegacy('body[data-win="read"] .win', {
    position: 'relative',
});
atLegacy('.rd-bar', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flex: '0 0 auto',
    padding: '10px 18px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.rd-crumb', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    minWidth: '0',
    overflow: 'hidden',
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
});
atLegacy('.rd-crumb span', {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.rd-crumb b', {
    color: 'var(--ink)',
    fontWeight: '600',
    whiteSpace: 'nowrap',
});
/* 阅读页有自己的排版面板（Aa）：全局「显示 Aa」在这一窗不出现——两个 Aa 并排，读者分不清谁管排版 */
atLegacy('body[data-win="read"] #ctlbtn', {
    display: 'none',
});
atLegacy('body[data-win="read"] #tools.showctl .uictl', {
    display: 'none',
});
atLegacy('.rd-nav,.rd-ctl', {
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '5px 12px',
    borderRadius: '8px',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
});
atLegacy('.rd-nav:hover:not([disabled]),.rd-ctl:hover', {
    borderColor: 'var(--ink2)',
    color: 'var(--ink)',
});
atLegacy('.rd-nav[disabled]', {
    opacity: '.4',
    cursor: 'default',
});
atLegacy('.rd-sp', {
    flex: '1',
});
atLegacy('.rd-scroll', {
    flex: '1',
    overflow: 'auto',
    padding: '38px 24px 72px',
});
atLegacy('.rd-page', {
    maxWidth: 'var(--rd-w,32em)',
    margin: '0 auto',
    fontSize: 'var(--rd-fs,20px)',
    lineHeight: 'var(--rd-lh,1.9)',
    color: 'var(--ink)',
});
atLegacy('.rd-page.rd-serif', {
    fontFamily: 'var(--serif)',
});
atLegacy('.rd-ch', {
    margin: '0 0 6px',
    fontSize: '1.3em',
    fontWeight: '600',
    letterSpacing: '.02em',
    textAlign: 'center',
});
atLegacy('.rd-cht', {
    margin: '0 0 2.2em',
    fontSize: '.78em',
    color: 'var(--ink3)',
    textAlign: 'center',
});
atLegacy('.rd-p', {
    margin: '0 0 .3em',
    textIndent: '2em',
    textWrap: 'pretty',
});
atLegacy('.rd-page.rd-noindent .rd-p', {
    textIndent: '0',
});
atLegacy('.rd-end', {
    marginTop: '2.6em',
    fontSize: '.7em',
    color: 'var(--ink3)',
    textAlign: 'center',
});
atLegacy('.rd-empty', {
    marginTop: '3em',
    fontSize: '15px',
    lineHeight: '2',
    color: 'var(--ink3)',
});
atLegacy('.rd-jump', {
    marginTop: '14px',
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '7px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
});
atLegacy('.rd-jump:hover', {
    borderColor: 'var(--ink2)',
    color: 'var(--ink)',
});
atLegacy('.rd-foot', {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flex: '0 0 auto',
    padding: '10px 18px',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.tabs', {
    '@media': {
        '(max-width:1000px)': {
            flexWrap: 'wrap',
            rowGap: '2px',
        },
    },
});
atLegacy('#proto-badge a', {
    '@media': {
        '(max-width:1000px)': {
            padding: '5px 9px',
        },
    },
});
/* 小字债：键盘提示／品牌行／原型徽标抬到 12px（生成件里是 10–11px，定稿后回写 platform.css） */
atLegacy('.kbd', {
    fontSize: '12px',
});
atLegacy('.brand span', {
    fontSize: '12px',
});
atLegacy('#proto-badge', {
    fontSize: '12px',
});
atLegacy('.rd-track', {
    flex: '1',
    minWidth: '0',
    height: '3px',
    borderRadius: '2px',
    background: 'var(--line)',
    overflow: 'hidden',
});
atLegacy('.rd-track i', {
    display: 'block',
    width: '0',
    height: '100%',
    background: 'var(--amber)',
});
atLegacy('.rd-pos', {
    flex: '0 0 auto',
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.rd-panel', {
    position: 'absolute',
    top: '54px',
    right: '18px',
    zIndex: '30',
    width: '298px',
    padding: '12px 14px',
    border: '1px solid var(--line2)',
    borderRadius: '10px',
    background: 'var(--layer)',
    boxShadow: '0 10px 28px var(--shade)',
});
atLegacy('.rd-p-h', {
    marginBottom: '8px',
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
});
atLegacy('.rd-p-row', {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '6px 0',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});
atLegacy('.rd-step', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.rd-step b', {
    minWidth: '54px',
    fontFamily: 'var(--mono)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
    textAlign: 'center',
});
atLegacy('.rd-step button,.rd-seg button', {
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    padding: '4px 9px',
    borderRadius: '6px',
    cursor: 'pointer',
});
atLegacy('.rd-step button:hover,.rd-seg button:hover', {
    borderColor: 'var(--ink2)',
    color: 'var(--ink)',
});
atLegacy('.rd-seg button.on', {
    borderColor: 'var(--line2)',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.rd-p-foot', {
    marginTop: '10px',
    paddingTop: '8px',
    borderTop: '1px solid var(--line)',
    fontSize: 'var(--fs1)',
    lineHeight: '1.7',
    color: 'var(--ink3)',
});
atLegacy('.rd-toc', {
    position: 'absolute',
    top: '54px',
    left: '18px',
    zIndex: '30',
    width: '236px',
    maxHeight: '70vh',
    overflow: 'auto',
    padding: '10px',
    border: '1px solid var(--line2)',
    borderRadius: '10px',
    background: 'var(--layer)',
    boxShadow: '0 10px 28px var(--shade)',
});
atLegacy('.rd-toc-i', {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '8px',
    width: '100%',
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '6px 8px',
    borderRadius: '6px',
    textAlign: 'left',
    cursor: 'pointer',
});
atLegacy('.rd-toc-i:hover', {
    background: 'var(--wash)',
});
atLegacy('.rd-toc-i.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.rd-selbtn', {
    position: 'fixed',
    zIndex: '60',
    padding: '5px 11px',
    border: '0',
    borderRadius: '6px',
    background: 'var(--ink)',
    color: 'var(--bg)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    boxShadow: '0 6px 18px var(--shade)',
    cursor: 'pointer',
});
atLegacy('body[data-rdtheme="sepia"] .rd-scroll', {
    background: '#f3e8d4',
});
atLegacy('body[data-rdtheme="sepia"] .rd-page', {
    color: '#463c2c',
});
atLegacy('body[data-rdtheme="sepia"] .rd-cht,body[data-rdtheme="sepia"] .rd-end,body[data-rdtheme="sepia"] .rd-empty', {
    color: '#7d715c',
});
atLegacy('body[data-rdtheme="dark"] .rd-scroll', {
    background: '#211f1c',
});
atLegacy('body[data-rdtheme="dark"] .rd-page', {
    color: '#d9d3c7',
});
atLegacy('body[data-rdtheme="dark"] .rd-cht,body[data-rdtheme="dark"] .rd-end,body[data-rdtheme="dark"] .rd-empty', {
    color: '#8d8677',
});
atLegacy('.dtbar-hint', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
});
atLegacy('.dcurve', {
    flex: '0 0 auto',
    position: 'relative',
    zIndex: '1',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    padding: '6px var(--cvpad, 12px) 2px',
    overflow: 'hidden',
});
atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});
atLegacy('.dscroll', {
    flex: '1 1 auto',
    minHeight: '0',
    overflow: 'auto',
    position: 'relative',
    zIndex: '0',
    background: 'var(--bg)',
});
atLegacy('.dcurve-h', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
    marginBottom: '4px',
});
atLegacy('#d-svg', {
    width: '100%',
    display: 'block',
    cursor: 'crosshair',
});
atLegacy('.cv-grid', {
    stroke: '#242e39',
    strokeWidth: '1',
});
atLegacy('.cv-batch', {
    stroke: '#33404e',
    strokeWidth: '1',
    strokeDasharray: '3 3',
});
atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--accent)',
    strokeWidth: '2',
});
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});
atLegacy('.cv-wash-a', {
    stopColor: 'var(--accent)',
    stopOpacity: '.22',
});
atLegacy('.cv-wash-b', {
    stopColor: 'var(--accent)',
    stopOpacity: '.02',
});
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad, 12px)',
    right: 'var(--cvpad, 12px)',
    bottom: '0',
    height: '2px',
    background: 'var(--accent)',
    opacity: '.6',
});
atLegacy('.cv-pt', {
    fill: 'var(--accent)',
    cursor: 'pointer',
});
atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});
atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});
atLegacy('.cv-blab', {
    fill: '#1b1206',
    fontSize: '9px',
});
atLegacy('.cv-lab', {
    fill: '#7b8899',
    fontSize: '10px',
});
atLegacy('.dscroll', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
});
atLegacy('.dempty', {
    padding: 'var(--s5)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
});
atLegacy('.bitem', {
    borderBottom: '1px solid var(--line)',
    padding: '12px 18px 14px',
    position: 'relative',
});
atLegacy('.bitem.gstart', {
    borderTop: '2px solid var(--line2)',
});
atLegacy('.bitem.cur', {
    background: 'linear-gradient(90deg,var(--accent-soft),transparent 55%)',
    boxShadow: 'inset 3px 0 0 var(--accent)',
});
atLegacy('.bi-batch', {
    display: 'flex',
    gap: '12px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
    margin: '0 0 10px',
    padding: '0 0 6px',
    borderBottom: '1px dashed var(--line)',
});
atLegacy('.bi-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
});
atLegacy('.bi-id', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
    fontSize: 'var(--fs3)',
});
atLegacy('.bi-ti', {
    margin: '0',
    fontSize: 'var(--fs4)',
    fontWeight: '600',
    color: 'var(--ink)',
});
atLegacy('.bi-tens', {
    display: 'inline-flex',
    gap: '3px',
    alignItems: 'center',
});
atLegacy('.bi-tens i', {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
});
atLegacy('.bi-tens i.on', {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
});
atLegacy('.bi-chips', {
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
});
atLegacy('.bi-acts', {
    marginLeft: 'auto',
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
});
atLegacy('.bi-syn .synv', {
    cursor: 'text',
});
atLegacy('.bi-lab', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    margin: '12px 0 6px',
});
atLegacy('.bi-dl', {
    padding: '6px 10px',
    borderLeft: '2px solid var(--info)',
    background: 'var(--layer2)',
    marginBottom: '6px',
    borderRadius: '0 6px 6px 0',
});
atLegacy('.bi-who', {
    display: 'flex',
    gap: '5px',
    alignItems: 'baseline',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
});
atLegacy('.bi-who .did', {
    fontFamily: 'var(--mono)',
});
atLegacy('.bi-who .dv', {
    color: 'var(--ink2)',
});
atLegacy('.bi-who .man', {
    fontStyle: 'italic',
    color: 'var(--ink3)',
});
atLegacy('.dpen', {
    opacity: '.45',
    width: '22px',
    padding: '1px 4px',
    fontSize: '10px',
    lineHeight: '1.4',
});
atLegacy('.dpen:hover', {
    opacity: '1',
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
atLegacy('.bi-say', {
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
    marginTop: '4px',
    lineHeight: '1.8',
    display: 'flex',
    gap: '6px',
    alignItems: 'baseline',
});
atLegacy('.bi-say .dv', {
    cursor: 'text',
});
atLegacy('.bi-prose .para', {
    gridTemplateColumns: '46px minmax(0,1fr) auto',
    padding: '8px 0',
});
atLegacy('.bi-p', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
    padding: '6px 0',
});
atLegacy('textarea.inl,input.inl', {
    width: '100%',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    borderRadius: 'var(--r2)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '6px 8px',
    boxSizing: 'border-box',
});
