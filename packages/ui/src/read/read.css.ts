/** 阅读屏的样式（`components` 层）——M5-4「换符号」的第一屏。
 *
 *  ## 迁的是什么
 *  旧改版层里的 `.rd-*` 一族：`legacy-read-page.css.ts` 的 20 条＋`legacy-fine-print.css.ts` 的 10 条
 *  ＋ 6 条配色态（`body[data-rdtheme=…] .rd-*`）＋`base.css.ts` 的 `.panel-read`。
 *  数值照旧件原样。这一屏的类名是 `rd-` 专属、没有跨件同名压层，所以不像 prefs／assets 那样要先量「实际生效值」。
 *
 *  ## 什么没换、为什么
 *  - **id 照旧**（`#rd-toc`／`#rd-panel`／`#rd-scroll`／`#rd-page`／`#rd-fill`／`#rd-pos`／`#rd-tocbtn`／`#rd-aabtn`）：
 *    JS 按 id 找节点，换符号只换类名。
 *  - **状态短名 `on` 保持共用**（`.rd-seg button.on`／`.rd-toc-i.on`）：`on` 是全平台的状态类，
 *    换成本屏哈希会把「同一状态口径」拆散（v3 §3.11 明确不换）。
 *  - **`--rd-fs`／`--rd-lh`／`--rd-w`** 由面板 `applyRd()` 现设（`setProperty`），闸门按「界面代码里现设」认。
 *  - **5 条 `body[data-win="read"]` 对壳的耦合**留在 `legacy-read-page.css.ts`：它们选的是壳的类名
 *    （`.wrap`／`.nav`／`#airail`／`#ctlbtn`／`.uictl`），要跟外壳一起做才干净，见 M5-4 的壳那一刀。
 *
 *  限制：旧件里那条 `.rd-selbtn`（划词浮钮）**没有产出者**——划词起批注框走的是
 *  `common/selectionNotePop.ts` 的 `.notebox` 那一套，全仓没人产 `.rd-selbtn` 这个类→死规则，随本次搬迁删掉。
 *颜色／间距仍写 `var(--x)`（与过渡件同一套令牌），这一轮不改成 `tokens.*` 符号——
 *  换类名与换令牌两件事不混在一批，出问题才分得清是哪一件引起的。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 屏容器：旧阅读页没有 `.panel` 卡片，这一层只做高度传递，不带内边距与边框。 */
export const panel = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', flexDirection: 'column', flex: '1', minHeight: '0', overflow: 'hidden' },
    },
});

/** 屏顶那一条：目录钮·面包屑·上一章／下一章·Aa。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flex: '0 0 auto',
            padding: '10px 18px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--layer)',
        },
    },
});

/** 面包屑：章名加粗，后面那一段（章标题·旧平台读链里没有这一字段）省略号收掉。 */
export const crumb = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'baseline',
            gap: '8px',
            minWidth: '0',
            overflow: 'hidden',
            fontSize: 'var(--fs2)',
            color: 'var(--ink3)',
        },
    },
});

// 后代耦合（旧件里就是 `.rd-crumb span`／`.rd-crumb b` 两条独立规则）：`style()` 的 `selectors` 不接受
// 带空格的后代写法（出码器报 `Invalid selector`）→ 按 M4 那几屏同一做法走 `globalStyle`＋符号插值。
globalStyle(`${crumb} span`, {
    '@layer': { [componentsLayer]: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
});
globalStyle(`${crumb} b`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink)', fontWeight: '600', whiteSpace: 'nowrap' } },
});

/** 排版面板里那两枚小钮的共用口径（旧件里 `.rd-step button` 与 `.rd-seg button` 是同一条规则）。 */
const smallButton = {
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    padding: '4px 9px',
    borderRadius: '6px',
    cursor: 'pointer',
};
const smallButtonHover = { borderColor: 'var(--ink2)', color: 'var(--ink)' };

/** 上一章／下一章。 */
export const nav = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: '6px',
            border: '1px solid var(--line2)',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            padding: '5px 12px',
            borderRadius: '8px',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
        },
    },
    selectors: {
        '&:hover:not([disabled])': smallButtonHover,
        '&[disabled]': { opacity: '.4', cursor: 'default' },
    },
});

/** 翻章钮里那段目标章的号与名（旧 `.rd-nav-t`）：淡一档、太长截断；钮不可用时整段隐去（只留「上一章」）。 */
export const navT = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs1)',
            letterSpacing: '.02em',
            color: 'var(--ink3)',
            maxWidth: '200px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
        },
    },
    selectors: {
        [`${nav}[disabled] &`]: { visibility: 'hidden' },
    },
});

/** 目录／Aa 两枚。 */
export const ctl = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line2)',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            padding: '5px 12px',
            borderRadius: '8px',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
        },
    },
    selectors: { '&:hover': smallButtonHover },
});

/** 顶栏里那段弹性空档。 */
export const sp = style({ '@layer': { [componentsLayer]: { flex: '1' } } });

/** 正文滚动区（配色态会改它的底色）。 */
export const scroll = style({
    '@layer': { [componentsLayer]: { flex: '1', overflow: 'auto', padding: '38px 24px 72px' } },
});

/** 字体开关（宋体）。 */
export const serif = style({});

/** 首行缩进开关（关掉那一档）。 */
export const noindent = style({});

/** 一段一个 `p`（`data-pid` 给它，划词写批注要认面）。 */
export const p = style({
    '@layer': { [componentsLayer]: { margin: '0 0 .3em', textIndent: '2em', textWrap: 'pretty' } },
});

/** 阅读页本体：字号／行距／页宽三档由面板现设成 `--rd-*`（不吃顶栏字号乘子）。 */
export const page = style({
    '@layer': {
        [componentsLayer]: {
            maxWidth: 'var(--rd-w,32em)',
            margin: '0 auto',
            fontSize: 'var(--rd-fs,20px)',
            lineHeight: 'var(--rd-lh,1.9)',
            color: 'var(--ink)',
        },
    },
});

globalStyle(`${page}.${serif}`, { '@layer': { [componentsLayer]: { fontFamily: 'var(--serif)' } } });
globalStyle(`${page}.${noindent} ${p}`, { '@layer': { [componentsLayer]: { textIndent: '0' } } });

/** 章名（居中·em 跟随阅读字号）。 */
export const ch = style({
    '@layer': {
        [componentsLayer]: {
            margin: '0 0 6px',
            fontSize: '1.3em',
            fontWeight: '600',
            letterSpacing: '.02em',
            textAlign: 'center',
        },
    },
});

/** 标题里那段章节名（旧 `.rd-ch .rd-cht`）：行内跟在中文章号后面·小一档、淡一色。
 *  旧件的 `.rd-cht` 是独立一行的排法（块级＋下边距 2.2em）——作者要的是一行写完，所以这里只借字色字号、改成行内。 */
export const cht = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline',
            margin: '0 0 0 .42em',
            fontSize: '.82em',
            fontWeight: '400',
            color: 'var(--ink2)',
            letterSpacing: '.02em',
        },
    },
});

/** 「全 N 段」收尾（配色态会改色）。 */
export const end = style({
    '@layer': {
        [componentsLayer]: { marginTop: '2.6em', fontSize: '.7em', color: 'var(--ink3)', textAlign: 'center' },
    },
});

/** 这一章没有正文的空态（带「去读最近有正文的」跳钮）。 */
export const empty = style({
    '@layer': { [componentsLayer]: { marginTop: '3em', fontSize: '15px', lineHeight: '2', color: 'var(--ink3)' } },
});

/** 空态里的跳钮。 */
export const jump = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '14px',
            border: '1px solid var(--line2)',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            padding: '7px 14px',
            borderRadius: '8px',
            cursor: 'pointer',
        },
    },
    selectors: { '&:hover': smallButtonHover },
});

/** 屏底那一条：进度轨与「第 n / N 段 · %」。 */
export const foot = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flex: '0 0 auto',
            padding: '10px 18px',
            borderTop: '1px solid var(--line)',
            background: 'var(--layer)',
        },
    },
});

/** 进度轨（填充条是它的 `i`·宽度由面板按滚动位置设）。 */
export const track = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1',
            minWidth: '0',
            height: '3px',
            borderRadius: '2px',
            background: 'var(--line)',
            overflow: 'hidden',
        },
    },
});

globalStyle(`${track} i`, {
    '@layer': { [componentsLayer]: { display: 'block', width: '0', height: '100%', background: 'var(--amber)' } },
});

/** 进度读数（等宽小字）。 */
export const pos = style({
    '@layer': {
        [componentsLayer]: {
            flex: '0 0 auto',
            fontFamily: 'var(--mono)',
            fontSize: '12px',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
        },
    },
});

/** Aa 排版面板。 */
export const typeset = style({
    '@layer': {
        [componentsLayer]: {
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
        },
    },
});

/** 面板里的小节标题。 */
export const pHead = style({
    '@layer': {
        [componentsLayer]: {
            marginBottom: '8px',
            fontSize: 'var(--fs1)',
            letterSpacing: '.14em',
            color: 'var(--ink3)',
        },
    },
});

/** 面板里一行：左标签右控件。 */
export const pRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '6px 0',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
        },
    },
});

/** 加减档那一组（− 当前值 ＋）。 */
export const step = style({
    '@layer': { [componentsLayer]: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
});

globalStyle(`${step} b`, {
    '@layer': {
        [componentsLayer]: {
            minWidth: '54px',
            fontFamily: 'var(--mono)',
            fontSize: 'var(--fs2)',
            color: 'var(--ink)',
            textAlign: 'center',
        },
    },
});
globalStyle(`${step} button`, { '@layer': { [componentsLayer]: smallButton } });
globalStyle(`${step} button:hover`, { '@layer': { [componentsLayer]: smallButtonHover } });

/** 分段选择（宋体／黑体这类）。 */
export const seg = style({
    '@layer': { [componentsLayer]: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
});

globalStyle(`${seg} button`, { '@layer': { [componentsLayer]: smallButton } });
globalStyle(`${seg} button:hover`, { '@layer': { [componentsLayer]: smallButtonHover } });
// 状态短名不换：`on` 是全平台口径（见文件头「什么没换」）。
globalStyle(`${seg} button.on`, {
    '@layer': {
        [componentsLayer]: {
            borderColor: 'var(--line2)',
            background: 'var(--layer3)',
            color: 'var(--ink)',
            fontWeight: '600',
        },
    },
});

/** 面板底部那段说明。 */
export const pFoot = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '10px',
            paddingTop: '8px',
            borderTop: '1px solid var(--line)',
            fontSize: 'var(--fs1)',
            lineHeight: '1.7',
            color: 'var(--ink3)',
        },
    },
});

/** 目录面板。 */
export const toc = style({
    '@layer': {
        [componentsLayer]: {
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
        },
    },
});

/** 目录里一项（当前章加 `on`）。 */
export const tocItem = style({
    '@layer': {
        [componentsLayer]: {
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
        },
    },
    selectors: {
        '&:hover': { background: 'var(--wash)' },
        '&.on': { background: 'var(--accent-soft)', color: 'var(--ink)', fontWeight: '600' },
    },
});

/** 目录项里的章名（旧件里没有它的规则·这一枚只为面板有个符号可用·DOM 结构照旧）。 */
export const tocN = style({});

// ── 配色三档：`body[data-rdtheme]` 挂在全局（旧 `99b-layer.js:5053` 同一挂点），选的是本屏符号 ──
// 旧件里这六条在 `globals` 层、按先后压过基础规则；挪到 `components` 层只会更靠后，胜负不变。
const themeRows: readonly { theme: string; scroll: string; page: string; dim: string }[] = [
    { theme: 'sepia', scroll: '#f3e8d4', page: '#463c2c', dim: '#7d715c' },
    { theme: 'dark', scroll: '#211f1c', page: '#d9d3c7', dim: '#8d8677' },
];
for (const row of themeRows) {
    globalStyle(`body[data-rdtheme="${row.theme}"] ${scroll}`, {
        '@layer': { [componentsLayer]: { background: row.scroll } },
    });
    globalStyle(`body[data-rdtheme="${row.theme}"] ${page}`, {
        '@layer': { [componentsLayer]: { color: row.page } },
    });
    for (const one of [cht, end, empty]) {
        globalStyle(`body[data-rdtheme="${row.theme}"] ${one}`, {
            '@layer': { [componentsLayer]: { color: row.dim } },
        });
    }
}
