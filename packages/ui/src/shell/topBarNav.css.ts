/** 顶栏页签分组与「向下展开」的屏列表（`components` 层）——M5-4 换符号：旧 `.tgroup`／`.tdrop`／`.car`／
 *  `.nav-pop`／`.nav-pop-in`／`.nav-i` 一族（16 条）。
 *
 *  ## 为什么只换这一半
 *  顶栏的壳 `.top`／`.brand`／`.tabs`／`.tools` 写在 `骨架声明件 `packages/ui/src/shell/scaffold.ts`（出码生成 HTML·M6-1）` 的静态骨架里（第 22–37 行），
 *  换成编译期哈希类名后 HTML 里写不进去；`.top` 还被 `shell/topBarHeight.ts` 按类名查询（把高度写进
 *  `--topbar-h`）。`.tab` 是跨屏共用的页签类、按口径不换。所以本件只收 **JS 动态造的那一半**：
 *  `shell/topBar.ts` 的 `dropGroup()` 造出来的分组、触发钮状态、展开层与里面的屏项。
 *
 *  ## 有没有跨件覆盖
 *  这一族只在 `styles/legacy-topbar.css.ts` 一件里出现（已全仓搜过），没有别的件压它们；
 *  件内同名两条（`.tgroup` 的常规与 `@media (max-width:1560px)`）在本件里按同样的关系写回。
 *
 *  ## 顺带清掉一条死规则
 *  旧 `.tgroup-lab`（`@media` 下 `display:none`）全仓无产出者、页面实测命中 0·按 M5 判死口径删掉不搬。
 *
 *  ## 什么没换
 *  状态短名 `on`／`open`／`new` 与属性选择器 `[hidden]` 按口径保持字面量；`b`／`em`／`span` 是元素尾段。
 *  `#tabs` 是 id·不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 顶栏中间的一个分组（旧 `.tgroup`）：窄窗口里收紧左右留白。 */
export const tabGroup = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            padding: '0 9px',
            borderRight: '1px solid var(--line)',
            '@media': {
                '(max-width:1560px)': { padding: '0 4px' },
            },
        },
    },
});
globalStyle(`${tabGroup}:first-child`, { '@layer': { [componentsLayer]: { paddingLeft: '0' } } });
globalStyle(`${tabGroup}:last-child`, { '@layer': { [componentsLayer]: { borderRight: 'none' } } });

/** 走「向下展开」那种分组（旧 `.tgroup-drop`）：右边不再留白，因为分隔线在这一组没有。 */
export const dropGroup = style({ '@layer': { [componentsLayer]: { paddingRight: '0' } } });

/** 展开钮本身（旧 `.tdrop`）：本件不给它自己的声明（它的尺寸与颜色走共用页签类 `.tab`·那一类不换），
 *  这一符号只为下面两条提供类名前缀。 */
export const dropTrigger = style({ '@layer': { [componentsLayer]: {} } });
globalStyle(`${dropTrigger} em`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            color: 'var(--ink3)',
            marginLeft: '5px',
            fontSize: 'var(--fs1)',
        },
    },
});

/** 那枚倒三角（旧 `.tdrop .car`）：展开时翻上去。 */
export const caret = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-block',
            width: '0',
            height: '0',
            marginLeft: '7px',
            border: '3.5px solid transparent',
            borderTopColor: 'currentColor',
            verticalAlign: '2px',
            opacity: '.68',
        },
    },
});
globalStyle(`${dropTrigger}.open ${caret}`, {
    '@layer': { [componentsLayer]: { transform: 'translateY(-3px) rotate(180deg)', opacity: '1' } },
});

/** 展开层外壳（旧 `.nav-pop`）：跟着顶栏那一组通栏铺，`[hidden]` 时不显示。 */
export const popBox = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: '0',
            right: '0',
            zIndex: '60',
            selectors: { '&[hidden]': { display: 'none' } },
        },
    },
});

/** 展开层里的卡片排（旧 `.nav-pop-in`）。 */
export const popInner = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px',
            padding: '9px 10px',
            background: 'var(--layer)',
            border: '1px solid var(--line2)',
            borderRadius: '10px',
            boxShadow: '0 16px 34px rgba(24,16,10,.16)',
        },
    },
});

/** 层里的一项＝一个屏（旧 `.nav-i` 及 `b`／`span`／`:hover`／`.on`／`.on b`）。 */
export const navItem = style({
    '@layer': {
        [componentsLayer]: {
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
            selectors: {
                '&:hover': { background: 'var(--wash)', borderColor: 'var(--line)' },
                '&.on': { background: 'var(--accent-soft)', borderColor: 'var(--accent)' },
            },
        },
    },
});
globalStyle(`${navItem} b`, {
    '@layer': {
        [componentsLayer]: { fontWeight: '600', color: 'var(--ink)', letterSpacing: '.02em', whiteSpace: 'nowrap' },
    },
});
globalStyle(`${navItem} span`, {
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs1)', color: 'var(--ink3)', letterSpacing: '.04em' } },
});
globalStyle(`${navItem}.on b`, { '@layer': { [componentsLayer]: { color: 'var(--accent)' } } });
