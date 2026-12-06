/** 事实档的「一条事实」（`components` 层）——M5-4 换符号：旧 `.fentry*` 一族（8 条·寄居在
 *  `styles/graph.css.ts`·那里注明过它「不是图谱屏的」）。
 *
 *  ## 为什么进 `design-system/`
 *  产出者是共用件 `common/docView.ts`，三处屏共用同一份渲染：资产卡抽屉、世界观观测屏、图谱详情面板。
 *  按已裁定归属·跨屏共用微件进 `design-system/`（照 `.pill`／`.kbd`／`.uictl`／`.editgrid`）。
 *
 *  ## 三条 `[data-visibility=…]` 属性选择器必须同层搬
 *  旧侧靠属性选择器在旧层内部赢过 `.fentry` 本体（作者可见那一档换朱底；三档未公开时正文换回主墨色）。
 *  一旦类名换进 `components` 层而这几条留在 `legacy-unmigrated`·**层序压过特异性**·三档配色全丢
 *  （见 AGENTS.md「层序高于特异性」）。`data-visibility` 是宿主写的属性态·值不换。
 *
 *  ## 字号一条从 `fontScale.css.ts` 搬进来
 *  `fs('.ck-excerpt, …, .fentry-cite','--fs-syn-sm')` 在装配序上排在 `graph.css` 之后·所以引用那一行的
 *  字号生效是标尺值而不是本体的 `10px`。照 `.note-*`／`.mkdlg` 那一刀的做法：把标尺引用搬进屏件
 *  （同一个标尺·不是第二真源）·并从 `fontScale.css.ts` 的正向清单里摘掉这一成员（其余 `.ck-*` 留下）。
 *
 *  ## 什么没换
 *  `.pill`（徽标那一格与 `fentry-tag` 拼在一起用）已换过符号、不换第二遍；`b`／`span`／`div` 是元素尾段。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 一条事实那张卡（旧 `.fentry`）。 */
export const entry = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderLeft: '3px solid var(--line2)',
            borderRadius: 'var(--r2)',
            background: 'var(--layer2)',
            padding: '9px 12px 10px',
            margin: '0 0 7px',
            boxShadow: 'none',
        },
    },
});

// 「仅作者可见」那一档换朱底（`docView` 按 `entry.visibility` 写 `data-visibility`）。
globalStyle(`${entry}[data-visibility="author-only"]`, {
    '@layer': { [componentsLayer]: { background: 'var(--accent-soft)' } },
});

/** 那一行的头（键名＋徽标）。 */
export const head = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', alignItems: 'center', gap: 'var(--s2)', minWidth: '0' },
    },
});

/** 键名（等宽小字·长了截断）。 */
export const key = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: 'var(--fs1)',
            fontWeight: '600',
            letterSpacing: '0.02em',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
        },
    },
});

/** 右侧那格可见性徽标（与已换符号的 `.pill` 拼在一起挂）。 */
export const tag = style({ '@layer': { [componentsLayer]: { marginLeft: 'auto', flex: '0 0 auto' } } });

/** 正文那一行。 */
export const value = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '5px',
            fontSize: 'var(--fs2)',
            lineHeight: '1.72',
            color: 'var(--ink2)',
            overflowWrap: 'anywhere',
        },
    },
});

// 未公开的三档：正文换回主墨色（旧侧是一条三行的组合选择器·这里按档循环生成）。
for (const state of ['author-only', 'to-reveal', 'undecided'] as const) {
    globalStyle(`${entry}[data-visibility="${state}"] ${value}`, {
        '@layer': { [componentsLayer]: { color: 'var(--ink)' } },
    });
}

/** 底下那行出处／注（字号取标尺 `--fs-syn-sm`·见文件头）。 */
export const cite = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '4px',
            fontFamily: 'var(--mono)',
            fontSize: 'var(--fs-syn-sm)',
            color: 'var(--ink3)',
            opacity: '0.85',
        },
    },
});
