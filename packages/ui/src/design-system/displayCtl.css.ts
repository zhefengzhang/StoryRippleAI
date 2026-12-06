/** 顶栏字号控件（`components` 层）——M5-4 换符号：旧 `.uictl` 一族（8 条·散在 4 份过渡件）。
 *
 *  ## 这一族正是「层序高于特异性」的陷阱·必须把 id 前缀那几条一起搬
 *  旧侧有 4 条写成 `#tools .uictl` / `#tools.showctl .uictl` / `body[data-win=read] #tools.showctl .uictl`·
 *  靠 id 特异性在旧层内部赢过 `.uictl` 本体。一旦 `.uictl` 换符号进 `components` 层、那几条还留在
 *  `legacy-unmigrated`·**层序压过特异性**·旧层的显隐规则就全废（字号控件会一直显出来·不再受「Aa」钮与
 *  阅读面管着）。所以本件把带 `#tools` 前缀的几条一并写进同一层·保持彼此先后。
 *  `#tools` 与 `#ctlbtn` 是静态骨架与写入点的 id、`showctl`／`on`／`read` 是宿主与状态短名·都不换。
 *
 *  ## 按产物先后合成的结果
 *  `shell-prefs`(470·本体) → `legacy-topbar`(1191/1194·`#tools` 下默认收、`showctl` 时显) →
 *  `legacy-read-page`(1576·阅读面即使 `showctl` 也收) → `shellChrome`(2537/2540·`gap` 与钮尺寸)。
 *  净效果：控件默认收起（旧侧 `#tools .uictl{display:none}` 赢过本体的 `inline-flex`）·
 *  点「Aa」（`#ctlbtn.on`·`#tools.showctl`）才显出来·在阅读面始终收起。
 *
 *  ## 什么没换
 *  共用微件类 `.act` 不换·只换它前面的 `.uictl` 段；`.lab` 是控件内的标签格·一并换（只这一族在用）；
 *  `b` 是元素尾段。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 那一组字号控件（旧 `.uictl`·`shell-prefs` 的本体 ＋ `shellChrome` 的 `gap`）。 */
export const ctl = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            marginLeft: '10px',
        },
    },
});

// 顶栏里默认收起、点「Aa」（`#tools.showctl`）才显出来；阅读面即使显出来也收着。
globalStyle(`#tools ${ctl}`, { '@layer': { [componentsLayer]: { display: 'none' } } });
globalStyle(`#tools.showctl ${ctl}`, { '@layer': { [componentsLayer]: { display: 'inline-flex' } } });
globalStyle(`body[data-win="read"] #tools.showctl ${ctl}`, {
    '@layer': { [componentsLayer]: { display: 'none' } },
});

/** 控件前那个「字号」标签（旧 `.uictl .lab`）。 */
export const label = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '.06em',
            marginRight: '2px',
        },
    },
});

/** 那一格百分比读数（旧 `.uictl b`）。 */
globalStyle(`${ctl} b`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            minWidth: '40px',
            textAlign: 'center',
        },
    },
});

/** 控件里那两枚钮（旧 `.uictl .act`／`#tools .uictl .act`·`.act` 本身是共用微件不换）。 */
globalStyle(`${ctl} .act`, {
    '@layer': { [componentsLayer]: { padding: '3px 8px', minWidth: '24px' } },
});
globalStyle(`#tools ${ctl} .act`, {
    '@layer': { [componentsLayer]: { padding: '0 7px', minWidth: '24px' } },
});
