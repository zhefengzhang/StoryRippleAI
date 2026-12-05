/** 正文面的读数条（`components` 层）——M5-4 换符号第二刀的第一片：旧 `.pv-layer` 一族。
 *
 *  ## 这一片为什么先切出来
 *  `.pv-*` 整族有 57 条、代码侧 86 处引用，其中六条与 `.bitem` 混在同一组组合选择器里（要一起换才能拆组）。
 *  `.pv-layer` 这条读数条不一样：产出者只有 `desk/deskProse.ts` 的 `layerStripHtml()`（一处 innerHTML）、
 *  没有跨族组合、也没有别处按它做查询——所以它可以单独一刀换完、风险最低。
 *
 *  ## 按生效值写，不照抄旧声明
 *  这一族原本散在三份过渡件里（`legacy-review-faces` 给全套、`shell-prose-view` 在后头补、`desk.css` 最后压），
 *  最终生效值由 `tmp/m5/effective.mts` 按装配产物核出：
 *  - `.pv-layer`：`gap:8px`／`padding:5px 18px`／`background:var(--wash)`／`font-size:var(--fs1)`（后件压过前件）。
 *  - `.pv-layer-k`：`legacy-review-faces` 给 10px／`.06em`／描边胶囊（`1px solid var(--line)`、`border-radius:99px`、
 *    `padding:2px 7px`）——这一组是它自己的形态，不是被压掉的旧值。
 *  - `.pv-layer-v`：11px／`.02em`；`stale` 态换成 `--warn`。
 *
 *  ## 什么没换
 *  `.act`（全平台共用的动作钮类·属「共用件」那一刀）：旧 `.pv-layer .act` 挂在 `.pv-layer` 前缀下，
 *  换符号后命不到，所以本件用「符号前缀＋共用类字面量」的 `globalStyle` 接着写（见第一刀的教训）。
 *  状态短名 `stale` 按口径保持字面量。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 读数条本体（旧 `.pv-layer`）。 */
export const layerStrip = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 18px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--wash)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            selectors: {
                // 有段落被改动待复核：整条换一层暖底（状态短名 `stale` 不换）。
                '&.stale': { background: 'rgba(217,155,54,.10)' },
            },
        },
    },
});

/** 「正文」那一枚小标签（旧 `.pv-layer-k`）。 */
export const layerKey = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '10px',
            letterSpacing: '.06em',
            color: 'var(--ink3)',
            border: '1px solid var(--line)',
            borderRadius: '99px',
            padding: '2px 7px',
            whiteSpace: 'nowrap',
        },
    },
});

/** 「字 N」那一段（旧 `.pv-layer-m`）。 */
export const layerMeta = style({
    '@layer': { [componentsLayer]: { color: 'var(--ink3)' } },
});

/** 「验收 x/y」那一段（旧 `.pv-layer-v`）：`stale` 态转警示色。 */
export const layerVerdict = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '11px',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
            letterSpacing: '.02em',
            selectors: { '&.stale': { color: 'var(--warn)' } },
        },
    },
});

// 旧 `.pv-layer b` 与 `.pv-layer.stale b`：`vanilla-extract` 不接受 `'& b'`／`'&.stale b'` 这类
// 「复合后接元素」的 selectors 键·改用 `globalStyle` 插值符号类名（符号仍是编译期绑定）。
globalStyle(`${layerStrip} b`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink2)', fontWeight: '600' } },
});
globalStyle(`${layerStrip}.stale b`, {
    '@layer': { [componentsLayer]: { color: 'var(--warn)' } },
});

// 旧 `.pv-layer.stale .pv-layer-k`：警示态下标签也跟着换色与描边（符号前缀＋符号尾段，都在本件里）。
globalStyle(`${layerStrip}.stale ${layerKey}`, {
    '@layer': {
        [componentsLayer]: { color: 'var(--warn)', borderColor: 'rgba(217,155,54,.45)' },
    },
});

// 旧 `.pv-layer .act`（导出钮）：`.act` 是共用类不换，但前缀要跟着换成符号。
globalStyle(`${layerStrip} .act`, {
    '@layer': {
        [componentsLayer]: { marginLeft: 'auto', height: '24px', padding: '0 9px', fontSize: 'var(--fs1)' },
    },
});
