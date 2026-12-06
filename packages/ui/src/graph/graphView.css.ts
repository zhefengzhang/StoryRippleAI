/** 故事图谱屏（`components` 层）——M5-4 换符号的第五屏。
 *
 *  ## 迁的是什么
 *  前身是 `styles/graph.css.ts` 里属于本屏的那 24 条（工具条、画布与画布里的 SVG 元素、悬停浮签、
 *  链路明细、详情、伏笔台账、章滑块）。那一件里剩下的 `.fv-*`（就地编辑面·资产卡与图详情共用）、
 *  `.fentry*`（事实条·`docView.ts` 产出）与 `.md … .ops`（档面里的动作钮）**不是本屏的**，
 *  留给「共用件」那一刀，这一批不动。
 *
 *  ## 什么没换
 *  - `on`／`sel`／`hit`：SVG 里的状态短名（选中边、选中节点、搜索命中脉动），全平台同一口径（v3 §3.11）。
 *  - `.md` 与 `.empty`／`.sbtn`／`.srcbar`／`.pill`：档面族与壳的共用类。
 *  - `gv-pulse` 这个 keyframes 名：`animation` 按名字引用，跟着符号走反而更容易错，保持全局名。
 *  - 节点与边的**颜色**由 JS 用令牌写进 `stroke`／`border-left-color`（不在样式里）。
 *
 *  ## 换层前做过的核对（`world` 屏那一刀的教训）
 *  本屏没有与通用元素规则重叠的地方：产物里不存在对 `svg`／`text`／`circle`／`path` 的裸元素规则；
 *  `.gv-foreshadow h2/h3` 挂在 `.gv-detail` 里、不在 `.panel` 里，所以不会被壳的
 *  `body:not(…) .panel h3`（0,3,1）压住——旧版生效的就是本屏这条，换层后仍是它，胜负不变。
 *
 *  限制：取值仍写 `var(--x)`，换成 `tokens.*` 符号是 M5-5 的事。 */
import { globalKeyframes, globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { docSheet } from '@ui/design-system/docSheet.css';

/** 工具条（旧 `.srcbar.gv-bar`）：只补一个居中——**不写 `gap`**。
 *  旧版里 `.gv-bar{gap: var(--s2)}` 从来没生效：壳的 `.srcbar{gap: 4px}` 在 `legacy-unmigrated` 区内排在它后面（同层同特异性·后者胜），
 *  所以工具条的间隙一直是 4px。本件在 `components` 层会天然压过 `.srcbar`，照搬旧声明会把间隙改成 8px：
 *  实测工具条每个子元素从第二个起右移 4px，窄屏（1024）直接换行——那一屏的 4.8% 差异就是它。 */
export const bar = style({
    '@layer': { [componentsLayer]: { alignItems: 'center' } },
});

/** 实体检索框与链路跳数输入（旧 `.gv-search`／`.gv-path`）。 */
export const searchBox = style({
    '@layer': {
        [componentsLayer]: {
            background: 'var(--layer3)',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r1)',
            color: 'var(--ink)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            padding: '3px 8px',
        },
    },
    selectors: { '&:focus': { borderColor: 'var(--accent)', outline: 'none' } },
});

export const searchField = style({
    '@layer': { [componentsLayer]: { width: '150px' } },
});

export const pathField = style({
    '@layer': { [componentsLayer]: { width: '64px' } },
});

/** 画布：纸面底（不抢节点的色）。高度跟着图的 viewBox 走（不 flex 撑满），下面的详情占剩下的高度。 */
export const stage = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            flex: '0 0 auto',
            maxHeight: '62vh',
            overflow: 'auto',
            background: 'var(--layer)',
            borderBottom: '1px solid var(--line)',
        },
    },
});

export const svg = style({
    '@layer': {
        [componentsLayer]: { display: 'block', width: '100%', height: 'auto', minHeight: '260px' },
    },
});

/** 画布里的元素：标签、边、节点、分组标题与计数。状态短名（`on`／`sel`／`hit`）留在字面量里。 */
export const label = style({});
export const edge = style({});
export const node = style({});
export const group = style({});
export const groupName = style({});
export const groupCount = style({});

// ── 画布内部（带后代与状态的耦合走 globalStyle＋符号插值）──

globalStyle(`${svg} .${label}`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--sans)',
            fontSize: '11px',
            fill: 'var(--ink2)',
            pointerEvents: 'none',
        },
    },
});
globalStyle(`${svg} .${edge}`, { '@layer': { [componentsLayer]: { strokeLinecap: 'round' } } });
globalStyle(`${svg} .${edge}.on`, { '@layer': { [componentsLayer]: { stroke: 'var(--accent)' } } });
globalStyle(`${svg} .${node} circle`, {
    '@layer': { [componentsLayer]: { cursor: 'pointer', transition: 'r 120ms ease-out' } },
});
globalStyle(`${svg} .${node}:hover circle`, { '@layer': { [componentsLayer]: { stroke: 'var(--ink)' } } });
/** 选中的那个节点：描边加粗一档（其余降到 18% 透明·高亮的另一半）。 */
globalStyle(`${svg} .${node}.sel circle`, {
    '@layer': { [componentsLayer]: { stroke: 'var(--ink)', strokeWidth: '2.5' } },
});
/** 搜索命中：脉动一次（`animation` 只跑一遍·不做持续动画）。 */
globalStyle(`${svg} .${node} circle.hit`, {
    '@layer': { [componentsLayer]: { animation: 'gv-pulse 900ms ease-out 1' } },
});
globalStyle(`${svg} .${groupName}`, {
    '@layer': { [componentsLayer]: { fontFamily: 'var(--sans)', fontSize: '13px', fontWeight: '600' } },
});
globalStyle(`${svg} .${groupCount}`, {
    '@layer': { [componentsLayer]: { fontFamily: 'var(--mono)', fontSize: '11px' } },
});

globalKeyframes('gv-pulse', {
    '0%': { stroke: 'var(--accent)', strokeWidth: '4' },
    '100%': { stroke: 'var(--on)', strokeWidth: '1' },
});

/** 悬停边的浮签（`hidden` 收掉·只在悬停时出现）。 */
export const tip = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            zIndex: '3',
            maxWidth: '320px',
            padding: '4px 8px',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r1)',
            background: 'var(--layer3)',
            color: 'var(--ink)',
            fontSize: 'var(--fs1)',
            lineHeight: '1.5',
            pointerEvents: 'none',
            transform: 'translate(-50%, 6px)',
        },
    },
});

/** 链路逐跳明细（`path` 模式才显示）。 */
export const route = style({
    '@layer': {
        [componentsLayer]: {
            padding: 'var(--s2) var(--s4)',
            borderBottom: '1px solid var(--line)',
            background: 'var(--layer2)',
            color: 'var(--ink2)',
            fontSize: 'var(--fs2)',
            lineHeight: '1.8',
        },
    },
});

/** 详情：复用 `.md` 那一套渲染（剩下的高度全给它，内部自己滚）。 */
export const detail = style({
    '@layer': {
        [componentsLayer]: { flex: '1 1 auto', minHeight: '0', overflow: 'auto', borderTop: '1px solid var(--line)' },
    },
});

/** 伏笔台账（详情面板里那一屏）：不是事实档，按行摆键值与拍清单。 */
export const foreshadow = style({
    '@layer': { [componentsLayer]: { padding: 'var(--s3) var(--s4)' } },
});
export const fsRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: 'var(--s2)',
            alignItems: 'baseline',
            padding: '3px 0',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
            lineHeight: '1.7',
        },
    },
});

globalStyle(`${foreshadow} h2`, {
    '@layer': {
        [componentsLayer]: {
            margin: '0 0 var(--s2)',
            fontFamily: 'var(--serif)',
            fontSize: 'var(--fs3)',
            color: 'var(--ink)',
        },
    },
});
globalStyle(`${foreshadow} h3`, {
    '@layer': { [componentsLayer]: { margin: 'var(--s3) 0 var(--s1)', fontSize: 'var(--fs2)', color: 'var(--ink2)' } },
});
globalStyle(`${foreshadow} ul`, {
    '@layer': {
        [componentsLayer]: {
            margin: '0',
            paddingLeft: '1.2em',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
            lineHeight: '1.7',
        },
    },
});
globalStyle(`${fsRow} b`, {
    '@layer': { [componentsLayer]: { flex: '0 0 auto', minWidth: '4em', color: 'var(--ink3)', fontWeight: '600' } },
});
globalStyle(`${detail} ${docSheet}`, { '@layer': { [componentsLayer]: { padding: 'var(--s3) var(--s4)' } } });

/** 未定那一行：斜体问句（带一条左侧虚线，跟事实条区分开）。 */
globalStyle(`${detail} ${docSheet} p:has(.ops)`, {
    '@layer': { [componentsLayer]: { padding: '5px 0 5px 10px', borderLeft: '2px dashed var(--line2)' } },
});

/** 章滑块：底部常驻（拖一下＝`asOf` 重取）。 */
export const slider = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--s3)',
            padding: 'var(--s2) var(--s4)',
            borderTop: '1px solid var(--line)',
            background: 'var(--layer2)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
        },
    },
});
export const chapter = style({
    '@layer': { [componentsLayer]: { minWidth: '56px', fontFamily: 'var(--mono)', color: 'var(--ink2)' } },
});
export const range = style({
    '@layer': { [componentsLayer]: { flex: '1', accentColor: 'var(--seal)' } },
});
