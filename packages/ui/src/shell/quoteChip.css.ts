/** 右栏的引用芯片与序号浮层（`components` 层）——M5-4 换符号：旧 `.ar-quotes`／`.ar-q`／`.ar-qpop` 一族。
 *
 *  ## 这一片的范围
 *  产出者只有两个文件：`shell/quoteChip.ts`（芯片本体与容器）与 `shell/quotePop.ts`（序号详情浮层）。
 *  代码侧的查询走的是 `b[data-qh]` 这类**属性选择器**（不是类名），所以换符号不会让它空掉——
 *  这正是面板栏那一刀踩过的坑（见 `AGENTS.md`「换符号必做动作①」）。
 *
 *  ## 按生效值写
 *  这一族散在 `legacy-airail-notes`／`legacy-airail-ask`／`ink-rail` 里，最终值由
 *  `tmp/m5/effective.mts` 按装配产物核出（含 `scrollbar-width:auto` 这种「右栏里恢复滚动条」的覆盖）。
 *
 *  ## 什么没换
 *  状态短名 `on`（序号芯片的选中态·由 `classList.toggle('on')` 挂）按口径保持字面量；
 *  `#ar-quotes`／`#ar-qpop` 这类 id 不换。`b`／`button` 是元素选择器·跟在符号后面用 `globalStyle` 写
 *  （`vanilla-extract` 的 `selectors` 键不接受「符号后再接元素」这种形式·见 `AGENTS.md`）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 芯片容器（旧 `.ar-quotes`，DOM 上是 `#ar-quotes`）。 */
export const quoteBox = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '3px',
            margin: '0 0 6px',
            maxHeight: 'min(48px,8vh)',
            overflowY: 'auto',
            alignContent: 'flex-start',
            paddingRight: '2px',
            // 全局把滚动条藏了，右栏这一条要恢复出来（芯片多于一屏时看得见能滚）。
            scrollbarWidth: 'auto',
            scrollbarGutter: 'stable',
            selectors: { '&:empty': { display: 'none' } },
        },
    },
});

/* 那一栏的 webkit 滚动条定制（旧 `railSettings.css.ts` 里按字面量 `.ar-quotes` 写的四条）：
   芯片容器早已换符号（DOM 上是 `class=quoteBox` ＋ `id="ar-quotes"`），旧层那四条按字面量写
   已经命不中——本轮按原值搬进屏件（同一层、跟容器一起），不是新增观感。
   注：`scrollbarWidth: 'auto'` 与 `scrollbarGutter` 上面已经写定（旧侧也是同一组值）。 */
globalStyle(`${quoteBox}::-webkit-scrollbar`, {
    '@layer': { [componentsLayer]: { width: '6px', display: 'block' } },
});
globalStyle(`${quoteBox}::-webkit-scrollbar-track`, {
    '@layer': { [componentsLayer]: { background: 'transparent' } },
});
globalStyle(`${quoteBox}::-webkit-scrollbar-thumb`, {
    '@layer': { [componentsLayer]: { background: 'var(--line2)', borderRadius: '99px' } },
});
globalStyle(`${quoteBox}::-webkit-scrollbar-thumb:hover`, {
    '@layer': { [componentsLayer]: { background: 'var(--ink3)' } },
});

/** 一枚引用芯片（旧 `.ar-q`）。 */
export const chip = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '1px',
            padding: '0 2px 0 3px',
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            background: 'var(--layer3)',
            fontSize: '10px',
            color: 'var(--ink2)',
        },
    },
});

/** 序号详情浮层（旧 `.ar-qpop`，DOM 上是 `#ar-qpop`）。 */
export const chipPop = style({
    '@layer': {
        [componentsLayer]: {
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
            selectors: { '&[hidden]': { display: 'none' } },
        },
    },
});

// 芯片里序号那一枚（旧 `.ar-q b`）：元素跟在符号后·走 globalStyle。
globalStyle(`${chip} b`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontFamily: 'var(--mono)',
            fontWeight: '600',
            color: 'var(--accent)',
            padding: '0 3px',
            borderRadius: '999px',
            cursor: 'pointer',
            // 悬停／选中变色是淡入的（旧 `.ar-q b` 带 `transition:background .12s`）：
            // 生效值工具没列这一条·但删掉会变成瞬时变色·照旧保留。
            transition: 'background .12s',
        },
    },
});
// 选中态（旧 `.ar-q b.on`／`:hover`／`:focus-visible`）：`on` 是状态短名·保持字面量。
globalStyle(`${chip} b.on`, { '@layer': { [componentsLayer]: { background: 'var(--accent-soft)' } } });
globalStyle(`${chip} b:hover`, { '@layer': { [componentsLayer]: { background: 'var(--wash)' } } });
globalStyle(`${chip} b:focus-visible`, {
    '@layer': { [componentsLayer]: { outline: '1px solid var(--accent)', outlineOffset: '1px' } },
});

// 芯片上的剔除钮（旧 `.ar-q button` 及 `:hover`）。
globalStyle(`${chip} button`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            border: '0',
            background: 'transparent',
            padding: '0 2px',
            color: 'var(--ink3)',
            font: 'inherit',
            fontSize: '11px',
            lineHeight: '1',
            cursor: 'pointer',
        },
    },
});
globalStyle(`${chip} button:hover`, { '@layer': { [componentsLayer]: { color: 'var(--ink)' } } });
