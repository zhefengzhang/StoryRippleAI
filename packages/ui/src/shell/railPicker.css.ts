/** 右栏会话框的两套弹出层外壳（`components` 层）——M5-4 换符号：旧 `.ar-skchip`／`.skc`／`.skx` 与 `.ar-sk*`。
 *
 *  ## 这一族被两个产出者共用（换的时候必须两边一起换）
 *  `/` 引 skill 的面板在 `shell/skillPicker.ts`，`@` 引内容的面板在 `shell/atPicker.ts`＋`shell/atView.ts`——
 *  两边挂的是同一批类名（`.ar-sk`／`.ar-sk-h`／`.ar-sk-l`／`.ar-sk-i`／`.ar-sk-n`／`.ar-sk-d`／`.ar-sk-f`／
 *  `.ar-sk-none`），`@` 侧只额外加 `.ar-at`／`.at-i` 作变体。所以只换一边就会让另一边命不到。
 *  `@` 那一族（`.at-crumb`／`.at-cb`／`.at-pick`／`.at-i`／`.ar-at`）也已随 M5-4 并入本件（见文件末尾）：
 *  它与上面那一族是同一批面板·分开写就会变成两处真源。
 *
 *  ## 有没有跨件覆盖
 *  只有 `styles/legacy-ask-refs.css.ts` 一件写这些规则（已全仓搜过），没有别的件在压它们；
 *  该件内部同名规则的先后（`.ar-sk-i.on .ar-sk-n` 这类「状态＋子元素」）在本件里按同样的先后写回·
 *  所以胜负不变。`.ar-inwrap` 已迁过（在 `shell/aiRail.css.ts`·`inputWrap`）·本件不再写。
 *
 *  ## 什么没换
 *  状态短名 `on`／`off`／`dim` 按口径保持字面量。`i`／`b`／`em` 是元素尾段·跟在符号后走 `globalStyle`。
 *  面板高度由 `skillPicker.fit()` 现算写进 `list.style.maxHeight`·样式里那条 244px 只是上限兜底。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 已引用 skill 那一行（旧 `.ar-skchip`·DOM 上是 `#ar-skchip`）。
 *  `off`（没有引用）要整行收掉·不能只隐内容：它不占位·否则输入框那块会被撑高 8px·
 *  贴在它上沿的 `/`·`@` 面板也就跟着上移（实测过）。 */
export const chipRow = style({
    '@layer': {
        [componentsLayer]: {
            padding: '0 0 6px',
            selectors: { '&.off': { display: 'none' } },
        },
    },
});

/** 那一枚芯片（旧 `.skc` 及其中 `i`／`b`／`em`）。 */
export const refChip = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            maxWidth: '100%',
            border: '1px solid var(--accent)',
            borderRadius: '999px',
            background: 'var(--accent-soft)',
            color: 'var(--ink)',
            fontSize: '11px',
            lineHeight: '1',
            padding: '4px 4px 4px 8px',
        },
    },
});
globalStyle(`${refChip} i`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            color: 'var(--accent)',
            fontStyle: 'normal',
            fontSize: '9px',
            lineHeight: '1',
        },
    },
});
globalStyle(`${refChip} b`, {
    '@layer': { [componentsLayer]: { fontWeight: '600', whiteSpace: 'nowrap' } },
});
globalStyle(`${refChip} em`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: '0',
        },
    },
});

/** 芯片上那枚取消引用（旧 `.skx` 及 `:hover`）。 */
export const chipDrop = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: '16px',
            height: '16px',
            border: '0',
            borderRadius: '50%',
            background: 'transparent',
            color: 'var(--ink3)',
            cursor: 'pointer',
            fontSize: '10px',
            lineHeight: '1',
            padding: '0',
            selectors: { '&:hover': { background: 'var(--layer3)', color: 'var(--ink)' } },
        },
    },
});

/** 弹出层外壳（旧 `.ar-sk`）：贴在输入框上沿向上弹。`@` 侧多挂一个 `.ar-at`。 */
export const pickerBox = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            left: '0',
            right: '0',
            bottom: '100%',
            marginBottom: '6px',
            zIndex: '40',
            border: '1px solid var(--line2)',
            borderRadius: '8px',
            background: 'var(--layer)',
            boxShadow: '0 12px 30px var(--shade)',
            overflow: 'hidden',
            // 旧版 `.ar-sk.off` 也在那条五族共用的隐藏规则里·同样拆进来。
            selectors: { '&.off': { display: 'none' } },
        },
    },
});

/** 面板头（旧 `.ar-sk-h` 及 `em`）。 */
export const pickerHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'baseline',
            gap: '6px',
            padding: '7px 10px 6px',
            borderBottom: '1px solid var(--line)',
            fontSize: '11px',
            color: 'var(--ink2)',
            letterSpacing: '.02em',
        },
    },
});
globalStyle(`${pickerHead} em`, {
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            fontStyle: 'normal',
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            color: 'var(--ink3)',
            flex: 'none',
            maxWidth: '55%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
        },
    },
});
/** 面板外壳在 `@` 侧的变体标记（旧 `.ar-at`·只作标记·没有自己的声明）。
 *  声明得排在用它的地方之前（vanilla-extract 出码时求值·const 不提升）。 */
export const atBox = style({ '@layer': { [componentsLayer]: {} } });

// `@` 侧的面板头更紧凑（旧 `.ar-sk.ar-at .ar-sk-h`）：`.ar-at` 已换成上面的 `atBox`。
globalStyle(`${pickerBox}.${atBox} ${pickerHead}`, {
    '@layer': { [componentsLayer]: { padding: '6px 8px 5px', gap: '2px' } },
});

/** 列表区（旧 `.ar-sk-l`）：底部渐隐那层遮罩让「还有下一条」看得见。 */
export const pickerList = style({
    '@layer': {
        [componentsLayer]: {
            maxHeight: '244px',
            overflow: 'auto',
            padding: '3px 3px 7px',
            WebkitMaskImage: 'linear-gradient(#000 calc(100% - 13px),transparent)',
            maskImage: 'linear-gradient(#000 calc(100% - 13px),transparent)',
        },
    },
});

/** 一条（旧 `.ar-sk-i` 及 `.on`）。`@` 侧多挂一个 `.at-i`。 */
export const pickerItem = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gridTemplateAreas: '"n a" "d d"',
            gap: '1px 8px',
            width: '100%',
            textAlign: 'left',
            border: '0',
            borderRadius: '5px',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            padding: '6px 8px',
            cursor: 'pointer',
            selectors: {
                '&.on': { background: 'var(--accent-soft)', boxShadow: 'inset 2px 0 0 var(--accent)' },
            },
        },
    },
});

/** 条里的三段：技能名／别名·目录名／说明（旧 `.ar-sk-n`／`.ar-sk-a`／`.ar-sk-d` 及 `.on` 下的三档）。 */
export const itemName = style({
    '@layer': {
        [componentsLayer]: {
            gridArea: 'n',
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            color: 'var(--ink)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
        },
    },
});
export const itemAlias = style({
    '@layer': {
        [componentsLayer]: { gridArea: 'a', fontSize: '11px', color: 'var(--ink3)', whiteSpace: 'nowrap' },
    },
});
export const itemDesc = style({
    '@layer': {
        [componentsLayer]: {
            gridArea: 'd',
            fontSize: '10px',
            color: 'var(--ink3)',
            lineHeight: '1.55',
            display: '-webkit-box',
            WebkitLineClamp: '2',
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
        },
    },
});
// 选中那一条把三段都提亮（旧 `.ar-sk-i.on .ar-sk-n`／`.ar-sk-a`／`.ar-sk-d`）。
globalStyle(`${pickerItem}.on ${itemName}`, { '@layer': { [componentsLayer]: { color: 'var(--accent)' } } });
globalStyle(`${pickerItem}.on ${itemAlias}`, { '@layer': { [componentsLayer]: { color: 'var(--ink2)' } } });
globalStyle(`${pickerItem}.on ${itemDesc}`, { '@layer': { [componentsLayer]: { color: 'var(--ink2)' } } });

/** 一条都没有时那句（旧 `.ar-sk-none`）。 */
export const pickerNone = style({
    '@layer': {
        [componentsLayer]: {
            padding: '13px 10px',
            fontSize: '11px',
            color: 'var(--ink3)',
            lineHeight: '1.7',
            textAlign: 'center',
        },
    },
});

/** 键位提示那一行（旧 `.ar-sk-f` 及 `b`）。 */
export const pickerFoot = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '2px 8px',
            padding: '5px 10px',
            borderTop: '1px solid var(--line)',
            fontSize: '10px',
            color: 'var(--ink3)',
            lineHeight: '1.6',
        },
    },
});
globalStyle(`${pickerFoot} b`, {
    '@layer': { [componentsLayer]: { marginLeft: 'auto', fontFamily: 'var(--mono)', fontWeight: '400' } },
});

/* ===================== `@` 那一族（旧 `.at-*`）=====================
   面包屑＋每项右侧一枚「引用」（点主体＝往下钻·点这枚＝就引这一级）。
   与上面那一族共用面板外壳·所以写在一起（同一批面板不得有两处真源）。

   〔本刀顺带修的一处遗留缺陷〕旧 `.ar-sk-i.at-i` 与 `.at-i .ar-sk-d` 这两条·在 `ar-sk` 那一刀
   只把前半换成符号、后半 `at-i` 仍是字面量短名·整条就失效了——@ 面板的项因此丢了 @ 侧变体：
   gridTemplateAreas 从 `"n p" "d p"` 变成 `"n a" "d d"`（「引用」钮的 gridArea `p` 在 areas 里不存在）、
   padding 应为 5px 8px、desc 应为 1 行（现是 2 行·项高 45px→68px·钮位置跟着下移 30px）。
   当时 33 屏基线盖不到交互态·没暴露。下面按 8766 老版的生效值补回（实测对过）。 */

/** 一条在 `@` 侧的变体（旧 `.ar-sk-i.at-i`）：右侧那一列留给「引用」钮。 */
globalStyle(`${pickerItem}.at-i`, {
    '@layer': {
        [componentsLayer]: {
            gridTemplateColumns: '1fr auto',
            gridTemplateAreas: '"n p" "d p"',
            padding: '5px 8px',
            cursor: 'pointer',
        },
    },
});
/** @ 侧的说明只给一行（旧 `.at-i .ar-sk-d`）。 */
globalStyle(`${pickerItem}.at-i ${itemDesc}`, {
    '@layer': { [componentsLayer]: { lineHeight: '1.5', WebkitLineClamp: '1' } },
});

/** 面包屑那一格（旧 `.at-crumb`）。 */
export const atCrumb = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '1px',
            flexWrap: 'wrap',
            minWidth: 0,
        },
    },
});
/** 面包屑里的分隔符（旧 `.at-crumb i`）。 */
globalStyle(`${atCrumb} i`, {
    '@layer': {
        [componentsLayer]: { fontStyle: 'normal', color: 'var(--ink3)', fontSize: '10px', opacity: '.55' },
    },
});
/** 面包屑上一格（旧 `.at-cb` 及 `:hover`／`.on`）。 */
export const atCrumbItem = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: '11px',
            lineHeight: '1.6',
            padding: '1px 4px',
            borderRadius: '3px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            maxWidth: '132px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            selectors: {
                '&:hover': { color: 'var(--accent)', background: 'var(--layer3)' },
                '&.on': { color: 'var(--ink)', fontWeight: '600' },
            },
        },
    },
});
/** 每项右侧那枚「引用」（旧 `.at-pick` 及 `:hover`）。 */
export const atPick = style({
    '@layer': {
        [componentsLayer]: {
            gridArea: 'p',
            alignSelf: 'center',
            justifySelf: 'end',
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            background: 'transparent',
            color: 'var(--ink3)',
            font: 'inherit',
            fontSize: '10px',
            lineHeight: '1',
            padding: '3px 8px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flex: 'none',
            selectors: {
                '&:hover': { color: 'var(--accent)', borderColor: 'var(--accent)', background: 'var(--accent-soft)' },
            },
        },
    },
});
// 选中那一条把「引用」也提亮（旧 `.ar-sk-i.on .at-pick`）。
globalStyle(`${pickerItem}.on ${atPick}`, {
    '@layer': { [componentsLayer]: { color: 'var(--accent)', borderColor: 'var(--accent)' } },
});
