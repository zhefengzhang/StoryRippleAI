/** 剧情屏（逐拍表 + 拍详情抽屉）的样式——M4 第五屏。
 *
 *  ## 迁的是什么
 *  - `styles/plot.css` 全文：拍详情抽屉、字面表单、台词编辑。
 *  - `styles/base.css` 里 `.panel-beats …` 的 12 条规则：逐拍表的横向滚动与列宽。
 *
 *  数值按迁移前的实测计算样式搬，不改观感。表格共用皮仍在 `base.css` 的 `table.grid`；
 *  这里只加剧情屏的前缀与列宽，避免把共用表格拖进本件。
 *
 *  ## 两处不能照抄文件的选择器
 *  1. `.panel-beats .cell-text` 的 `font-family: var(--font)` 在现役令牌里没有定义，实际继承无衬线；
 *     这里写 `tokens.font.sans`，与实测一致。
 *  2. `.bd-syn` 的字体按实测保留：旧 `font: inherit` 已经覆盖了通用字体组，计算样式是无衬线，
 *     不把「文件里写了 serif」误当成实际观感。
 *
 *  ## 窄屏
 *  台词行在 1100px 以下从五列收成三列，原文与提示跨三列；媒体查询保留原断点。
 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { tokens } from '@ui/design-system/tokens.css';

/** 屏容器（旧类名没有独立规则，留编译期符号）。 */
export const panel = style({});

/** 逐拍表的内容区：窄窗横向滚，不把十二列挤成一团。 */
export const body = style({
    '@layer': {
        [componentsLayer]: {
            overflowX: 'auto',
        },
    },
});

/** 逐拍表的编译期身份；列宽规则在下方 `globalStyle` 里。 */
export const table = style({});

/** 列宽与行交互只加在剧情屏，不污染别处的 `table.grid`。
 *  选择器保留「屏容器 + 表格类」两级，特异性与旧的 `.panel-beats table.grid …` 一致。 */
globalStyle(`.${panel} .${table}`, {
    '@layer': {
        [componentsLayer]: {
            minWidth: '1240px',
        },
    },
});

globalStyle(`.${panel} .${table} td`, {
    '@layer': {
        [componentsLayer]: {
            paddingRight: '18px',
            whiteSpace: 'nowrap',
        },
    },
});

const columnWidths: readonly string[] = [
    '56px',
    '96px',
    '88px',
    '150px',
    '48px',
    '48px',
    '48px',
    '112px',
    '84px',
    '150px',
];
for (let index = 0; index < columnWidths.length; index += 1) {
    globalStyle(`.${panel} .${table} th:nth-child(${index + 1})`, {
        '@layer': {
            [componentsLayer]: {
                width: columnWidths[index] ?? 'auto',
            },
        },
    });
}

globalStyle(`.${panel} .${table} tr:focus-visible`, {
    '@layer': {
        [componentsLayer]: {
            outline: `2px solid ${tokens.color.accent}`,
            outlineOffset: '-2px',
        },
    },
});

globalStyle(`.${panel} .${table} tr:hover`, {
    '@layer': {
        [componentsLayer]: {
            backgroundColor: tokens.color.wash,
        },
    },
});

/** 梗概单元格：单行截断，列宽有上限。 */
export const synopsisCell = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-block',
            maxWidth: '360px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            verticalAlign: 'bottom',
            fontFamily: tokens.font.sans,
            color: tokens.color.ink2,
        },
    },
});

/* 〔特异度补偿·不能省〕梗概列的字体要比表格那族更具体。
 *  旧版：表格的 `table.grid td{font-family:var(--mono)}` 在旧层·本件的 sans 在 `components` 层·层序直接赢·
 *  所以梗概列一直是 sans（其余单元格才是 mono）。
 *  M6-2 把 `table.grid` 迁进 `plot/plotTable.css.ts` 后两者同层·`.哈希名 td`（0,1,1）反而压过
 *  `.哈希名`（0,1,0）·梗概列被拉成等宽（实测 4 个单元格 fontFamily 报差）。
 *  这里用「表格符号＋梗概列符号」两级写·特异度 (0,2,0) 高于 (0,1,1)·恢复旧胜负。 */
globalStyle(`.${table} .${synopsisCell}`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: tokens.font.sans,
        },
    },
});

/** 拍详情抽屉。 */
export const detail = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginTop: '10px',
            padding: '10px 12px',
            border: `1px solid ${tokens.color.accent}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.layer,
        },
    },
    selectors: {
        // `display: flex` 会盖掉 UA 的 `[hidden]`，显式让位。
        '&[hidden]': { display: 'none' },
    },
});

/** 抽屉标题。 */
export const detailHead = style({
    '@layer': {
        [componentsLayer]: {
            fontWeight: 600,
        },
    },
});

/** 抽屉副标题（批次、场景、段锚、台本句数）。 */
export const detailSub = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink2,
            fontSize: '12px',
        },
    },
});

/** 字面表单与台词区共用的纸面框。 */
export const formBox = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '8px 10px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.bg,
        },
    },
});

/** 字段标签与小节标题。 */
export const label = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink2,
            fontSize: '12px',
        },
    },
});

/** 小节标题（比字段标签重一档）。 */
export const section = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink2,
            fontSize: '12px',
            fontWeight: 600,
        },
    },
});

/** 字面输入控件共用的皮。 */
export const field = style({
    '@layer': {
        [componentsLayer]: {
            padding: '4px 8px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.layer,
            color: tokens.color.ink,
            font: 'inherit',
        },
    },
});

/** 梗概输入：可纵向拖大。
 *  字体保持继承无衬线：旧规则同时写了 `font: inherit` 与 `.bd-syn { font-family: var(--serif) }`，
 *  两条同特异性、后者虽在 `tokens.css` 里位置更早，实际胜出的是 `font: inherit`，计算样式为无衬线。 */
export const synopsis = style({
    '@layer': {
        [componentsLayer]: {
            minHeight: '88px',
            lineHeight: 1.7,
            resize: 'vertical',
        },
    },
});

/** 张力与在场名单同一行。 */
export const inline = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px',
        },
    },
});

/** 在场名单：空间够时占满剩余一行。 */
export const actors = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 260px',
            minWidth: '180px',
        },
    },
});

/** 锁与字段提示。 */
export const hint = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink2,
            fontFamily: tokens.font.mono,
            fontSize: '12px',
        },
    },
});

/** 一句台词一行。宽屏五列；1100px 以下三列。 */
export const dialogueRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'auto minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) auto',
            gap: '6px',
            alignItems: 'center',
            padding: '6px 0',
            borderTop: `1px solid ${tokens.color.line}`,
        },
    },
    '@media': {
        'screen and (max-width: 1100px)': {
            '@layer': {
                [componentsLayer]: {
                    gridTemplateColumns: 'auto minmax(0, 1fr) minmax(0, 1fr)',
                },
            },
        },
    },
});

/** 台词句号。 */
export const dialogueId = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink2,
            fontFamily: tokens.font.mono,
            fontSize: '12px',
        },
    },
});

/** 台词原句与字段提示：横跨整行。 */
globalStyle(`.${dialogueRow} textarea, .${dialogueRow} .${hint}`, {
    '@layer': {
        [componentsLayer]: {
            gridColumn: '1 / span 5',
        },
    },
    '@media': {
        'screen and (max-width: 1100px)': {
            '@layer': {
                [componentsLayer]: {
                    gridColumn: '1 / span 3',
                },
            },
        },
    },
});

/** 台词原句输入框。 */
globalStyle(`.${dialogueRow} textarea`, {
    '@layer': {
        [componentsLayer]: {
            padding: '4px 8px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.layer,
            color: tokens.color.ink,
            font: 'inherit',
            minHeight: '48px',
            lineHeight: 1.7,
            resize: 'vertical',
        },
    },
});

/** 说话人／对谁说／怎么说三枚小输入。 */
globalStyle(`.${dialogueRow} input`, {
    '@layer': {
        [componentsLayer]: {
            padding: '4px 8px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.layer,
            color: tokens.color.ink,
            font: 'inherit',
        },
    },
});
