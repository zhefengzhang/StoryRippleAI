/** 会话分区屏的样式（`components` 层）——M4 逐屏迁移的第二屏（试点屏是伏笔）。
 *
 *  ## 迁的是什么
 *  原来这些规则住在 `styles/library.css` 的第 148—252 行（与书库屏挤在同一份里）。
 *  本件按选择器逐条搬过来，**数值一个字不改**：这一屏的验收判据是「与迁移前逐像素相同」。
 *
 *  ## 注意两处「没有样式的类名」
 *  `.sess-role` 与 `.sess-idle` 在旧件里根本没有规则（面板里拼了这两个类名，但从来没人给它们写样式）。
 *  这里给它们各留一个空 `style({})`：DOM 上的类名不变、观感不变，将来要加样式有地方可加。
 *  删掉它们也能过像素比对，但那样面板里就得退回写裸字符串（欠账表又会涨回去）。
 *
 *  ## 与旧件的差异
 *  无。`--surface` 与 `--layer` 是同一个值（`tokens.css` 里 `--surface: var(--layer)`），
 *  这里统一用 `tokens.color.layer`；`--radius` 与 `size.radius` 同理。
 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { tokens } from '@ui/design-system/tokens.css';

/** 屏容器（旧件里没有规则·这里只为面板有个类名可用）。 */
export const wrap = style({});

/** 顶部那条「平台现在绑着谁」。 */
export const bound = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            padding: '10px 12px',
            marginBottom: '12px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.layer,
        },
    },
});

/** 绑定说明那一行字。 */
export const boundText = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '14px',
        },
    },
});

/** 一行会话。 */
export const row = style({
    '@layer': {
        [componentsLayer]: {
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            padding: '10px 12px',
            marginBottom: '8px',
            background: tokens.color.layer,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
        },
    },
    selectors: {
        '&:focus-visible': { outline: `2px solid ${tokens.color.accent}`, outlineOffset: '1px' },
    },
});

/** 未绑定那一行（虚线框）。 */
export const unbound = style({
    '@layer': {
        [componentsLayer]: {
            borderStyle: 'dashed',
        },
    },
});

/** 已归档（整行压暗）。 */
export const archived = style({
    '@layer': {
        [componentsLayer]: {
            opacity: 0.62,
        },
    },
});

/** 行头那一排：名字、分工、在跑、批注计数、最近出现。 */
export const head = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'baseline',
            fontSize: '12px',
            color: tokens.color.ink2,
        },
    },
});

/** 会话名。 */
export const name = style({
    '@layer': {
        [componentsLayer]: {
            fontWeight: 600,
            fontSize: '14px',
            color: tokens.color.ink,
        },
    },
});

/** 分工那一格（旧件里没有规则·留个空位）。 */
export const role = style({});

/** 在跑。 */
export const run = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ok,
        },
    },
});

/** 空闲（旧件里没有规则·留个空位）。 */
export const idle = style({});

/** 批注计数／最近出现／那一行元信息（三处共用同一套字）。 */
export const count = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: tokens.font.mono,
            fontSize: '12px',
            color: tokens.color.ink2,
        },
    },
});

export const time = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: tokens.font.mono,
            fontSize: '12px',
            color: tokens.color.ink2,
        },
    },
});

export const meta = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: tokens.font.mono,
            fontSize: '12px',
            color: tokens.color.ink2,
            wordBreak: 'break-all',
        },
    },
});

/** 动作排。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            alignItems: 'center',
            marginTop: '4px',
        },
    },
});

/** 「平台现在绑的就是这个」。 */
export const flag = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ok,
            fontSize: '12px',
        },
    },
});

/** 过滤框。 */
export const search = style({
    '@layer': {
        [componentsLayer]: {
            font: 'inherit',
            fontSize: '13px',
            padding: '6px 10px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: '8px',
            minWidth: '240px',
            background: tokens.color.layer,
        },
    },
    selectors: {
        '&:focus-visible': { outline: `2px solid ${tokens.color.accent}`, outlineOffset: '1px' },
    },
});

/** 「没有批注的会话」那一块折叠区。 */
export const quiet = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginTop: '8px',
        },
    },
});
