/** 正文面的样式（`components` 层）——M4 逐屏迁移的第四屏。
 *
 *  ## 迁的是什么
 *  `styles/base.css:244-326` 那一块（12 条规则，`.prose-row` 到 `.prose-edit-area:focus-visible`）。
 *  按选择器逐条搬、**数值照实际生效值**（不是照文件里写的字）：
 *  迁移前先用 `tmp/m4/probe-prose.mts` 量过一遍整屏（`.prose-row` padding `8px 12px 10px`、
 *  margin-bottom `8px`、border `1px solid rgba(58,50,40,.16)`、背景 `--layer` 等）。
 *
 *  ## 两条不在这一份里
 *  1. `.prose-text` 的 `font-family` 来自 `tokens.css:130-139`（「正文走墨笔衬线」那一组），
 *     不在这里重写——写了就得多维护一处。实测它的计算值确实是衬线族。
 *  2. `.prose-hint` 的 `font-size: 12px` 也照抄，但**字号档位不跟**（`base.css` 里它是写死的，
 *     `fontScale.css` 没有覆盖它）——这是现状，迁移不改行为。
 *
 *  ## 与 `fontScale.css` 的关系
 *  这一屏的 `.prose-text` 字号是 `15px` 写死（`base.css:286-293`），而 `#body` 是 `--fs-body`（15px × 档位）。
 *  100% 档下两者同值；150% 档下 `#body` 变 22.5px、`.prose-text` 仍是 15px——**这是现存断层**，
 *  不在这一轮修（M4 的判据是「与迁移前逐像素相同」）。要修得单独一笔，改 `--fs-body` 引用。
 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { tokens } from '@ui/design-system/tokens.css';

/** 屏容器（旧件里 `panel-prose` 没有规则·只为面板有个符号可用）。 */
export const panel = style({});

/** 一段一行：外层框。 */
export const row = style({
    '@layer': {
        [componentsLayer]: {
            border: `1px solid ${tokens.color.line}`,
            borderRadius: tokens.size.radius,
            background: tokens.color.layer,
            padding: '8px 12px 10px',
            marginBottom: '8px',
        },
    },
    selectors: {
        // 鼠标落在哪一段：走一档纸色 + 一道重墨边（这一行身上有 Space／E／D 与划选起批注）。
        '&:hover': { borderColor: tokens.color.line2, background: tokens.color.layer2 },
        '&:focus-visible': { outline: `2px solid ${tokens.color.accent}`, outlineOffset: '-2px' },
    },
});

/** 段头那一条：段号、指纹、验收态、批注计数、拍锚、动作排。 */
export const meta = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
            fontSize: '12px',
            color: tokens.color.ink2,
            borderBottom: `1px solid ${tokens.color.line}`,
            paddingBottom: '6px',
            marginBottom: '8px',
        },
    },
});

/** 段号（等宽加重）。 */
export const no = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: tokens.font.mono,
            fontWeight: 600,
            color: tokens.color.ink,
        },
    },
});

/** 动作排（推到右缘）。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
        },
    },
});

/** 段正文。字号与行高写死（现状如此，见文件头那条说明）；字体走衬线。
 *
 *  `fontFamily` 这一条必须写在这里：它原本在 `styles/tokens.css` 的「正文走墨笔衬线」那一组里
 *  （`.prose-text` 与 `h1`／`.md-body` 共用），类名换成编译期哈希之后那条匹配不上了——
 *  实测：不写这一条，正文从 `"Songti SC", …` 掉回 `"Segoe UI", …`，三个视口共 1.665%～2.329% 像素差。
 */
export const text = style({
    '@layer': {
        [componentsLayer]: {
            whiteSpace: 'pre-wrap',
            lineHeight: 1.8,
            fontSize: '15px',
            fontFamily: tokens.font.serif,
            // 一行别拉太长：按字数限宽，划选也好点中。
            maxWidth: '46em',
        },
    },
});

/** 屏顶那行操作提示。 */
export const hint = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '12px',
            color: tokens.color.ink2,
            margin: '-6px 0 10px',
        },
    },
});

/** 就地改正文那块录入区。 */
export const edit = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            alignItems: 'flex-start',
            marginTop: '10px',
        },
    },
});

/** 多行输入框。 */
export const editArea = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 100%',
            minHeight: '140px',
            font: 'inherit',
            fontSize: '15px',
            lineHeight: 1.8,
            padding: '10px 12px',
            border: `1px solid ${tokens.color.line}`,
            borderRadius: '8px',
            background: tokens.color.layer,
            color: tokens.color.ink,
            resize: 'vertical',
        },
    },
    selectors: {
        '&:focus-visible': {
            outline: `2px solid ${tokens.color.accent}`,
            outlineOffset: '1px',
            borderColor: tokens.color.accent,
        },
    },
});
