/** 伏笔屏的样式（`components` 层）——这一屏是 M1 的试点：屏自己的视觉全部由本件出，不再往 `styles/*.css` 里加东西。
 *
 *  ## 迁的是什么
 *  原来这一屏的骨架全靠三份共享老件：`.lrow` 一族在 `shell-legacy-1.css`、行内动作的收起与字号在
 *  `legacy-2.css`、按钮与 chip 的皮肤在 `shell-legacy-1.css` + `ink.css`。这里把**只属这一屏**的那部分
 *  （行、行头、引文、当前进度、动作排、屏内按钮、状态 chip、空态）收成编译期符号：
 *  面板里写 `row`／`head`／`quote` 这些名字，改样式只能回到这一份。
 *
 *  ## 为什么按钮整条重写而不是继续吃 `.act`
 *  `.act` 是二十多个面板共用的皮，改它等于改全站。这一屏的按钮尺寸与配色规则本来就和别处不同
 *  （行内要收成 `4px 6px`、要跟字号档）。整条写在这儿，这一屏就不再有「一半在 TS、一半在老件」的缝。
 *  别的屏的 `.act` 等 M2 出组件库时统一换掉。
 *
 *  ## 数值口径
 *  逐条对着改造前的计算样式抄（`tmp/m1/dump-foresh-style.mts` 量的），100% 档必须逐像素相同。
 *  颜色一律走 `tokens.color.*`，不写字面量。
 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { tokens } from '@ui/design-system/tokens.css';

/** 一行伏笔（`data-fid` 挂在它上面）。 */
export const row = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            gap: tokens.space.s3,
            padding: tokens.space.s3,
            borderBottom: `1px solid ${tokens.color.line}`,
        },
    },
    selectors: {
        // 键盘走到行上时把动作排显出来（与悬停同一档）。
        '&:focus-within': { outline: 'none' },
    },
});

/** 行头：编号 · 状态 chip。 */
export const head = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
            fontSize: 'var(--fs1)',
            color: tokens.color.ink3,
        },
    },
});

/** 条目正文（这一条伏笔写的是什么）。 */
export const quote = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '3px',
            fontSize: 'var(--fs2)',
            color: tokens.color.ink,
        },
    },
});

/** 当前进度（这一条落到第几章哪一拍）。 */
export const current = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '2px',
            fontSize: 'var(--fs2)',
            color: tokens.color.ink2,
        },
    },
});

/** 行尾动作排：平时收着，悬停或键盘进来才显。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '4px',
            opacity: 0,
            transition: 'opacity .12s',
        },
    },
    selectors: {
        [`${row}:hover &`]: { opacity: 1 },
        [`${row}:focus-within &`]: { opacity: 1 },
    },
});

/** 屏内按钮（行尾那三枚：翻状态／改条目／删除）。 */
export const act = style({
    '@layer': {
        [componentsLayer]: {
            padding: '4px 6px',
            border: `1px solid ${tokens.color.line2}`,
            borderRadius: tokens.size.radius,
            background: 'transparent',
            color: tokens.color.ink2,
            fontFamily: tokens.font.sans,
            fontSize: 'var(--fs-ui-sm)',
            letterSpacing: '.04em',
            lineHeight: 1.3,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            transition: 'border-color .25s, color .25s, background .25s',
        },
    },
    selectors: {
        '&:hover': { color: tokens.color.ink, borderColor: tokens.color.ink3 },
        '&:disabled': {
            opacity: 0.45,
            cursor: 'default',
            borderColor: tokens.color.line2,
            color: tokens.color.ink3,
            background: tokens.color.layer3,
        },
    },
});

/** 主行动作（空态里那个「给这一章立个空账」）。 */
export const actPrimary = style({
    '@layer': {
        [componentsLayer]: {
            borderColor: tokens.color.seal,
            color: tokens.color.seal,
        },
    },
    selectors: {
        '&:hover': { background: tokens.color.accentSoft },
    },
});

/** 删除（两下才落盘的那一枚）。 */
export const actDanger = style({
    '@layer': {
        [componentsLayer]: {
            borderColor: tokens.color.lineTodo,
            color: tokens.color.todo,
        },
    },
});

/** 状态 chip 的公共底（这一屏的 chip 无框无底，靠颜色说话）。 */
export const chip = style({
    '@layer': {
        [componentsLayer]: {
            padding: 0,
            border: 'none',
            background: 'none',
            borderRadius: 0,
            fontSize: 'var(--fs-ui-sm)',
            letterSpacing: '.02em',
            whiteSpace: 'nowrap',
        },
    },
});

/** 已回收。 */
export const chipOk = style({
    '@layer': {
        [componentsLayer]: { color: tokens.color.goalOk },
    },
});

/** 推进中。 */
export const chipAdvancing = style({
    '@layer': {
        [componentsLayer]: { color: tokens.color.goalWarn },
    },
});

/** 未回收（以及「不作为伏笔」——同样按待办色显）。 */
export const chipTodo = style({
    '@layer': {
        [componentsLayer]: { color: tokens.color.goalTodo },
    },
});

/** 屏内空态与失败条（一行字＋可选一枚钮）。 */
export const empty = style({
    '@layer': {
        [componentsLayer]: {
            padding: tokens.space.s5,
            color: tokens.color.ink3,
            fontSize: 'var(--fs2)',
        },
    },
});

/** 滚动容器：撑满剩余高度、自己滚。 */
export const scroll = style({
    '@layer': {
        [componentsLayer]: {
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
        },
    },
});

/** 屏头读数那枚胶囊里的数字（`#fcnt`）：等宽、加重。 */
globalStyle(`${empty} b`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: tokens.font.mono,
            fontWeight: 600,
        },
    },
});
