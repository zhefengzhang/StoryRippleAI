/** 右栏引用浮层（`components` 层）——M5-4 换符号：旧 `.aq-h`／`.aq-q`／`.aq-c`／`.aq-t` 一族（6 条·
 *  只在 `styles/legacy-airail-ask.css.ts` 一处）。
 *
 *  ## 只换有规则的那几个类
 *  浮层里还有三个类名没有任何样式规则：`.aq-acts`（动作那一行的容器）、`.aq-e`（编辑框·样式走共用
 *  微件 `.inl`）、`.aq-msg`（浮层内那句提示）。它们留着当字面量是有意的——
 *  `quotePop.ts` 有两处按 `.aq-acts .act-pri`／`.aq-acts .act-armed` 查询（保存时把钮换成「保存中…」、
 *  重画后把焦点接回那枚「确认删?」）。换符号而不改查询点会静默失效（钮不变、焦点接不上），
 *  而它们本来就没有样式可换，换了只会增加风险。
 *
 *  ## 什么没换
 *  共用微件 `.inl`／`.act`／`.act-pri` 与状态短名 `act-armed` 不换；`b`／`em` 是 `.aq-h` 里的元素尾段。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 浮层第一行（旧 `.aq-h`：序号＋位置＋状态胶囊）。 */
export const head = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'baseline',
            gap: '6px',
            flexWrap: 'wrap',
            color: 'var(--ink3)',
            fontSize: 'var(--fs1)',
        },
    },
});
// 那一行里的序号（等宽、朱色）与状态胶囊。
globalStyle(`${head} b`, {
    '@layer': { [componentsLayer]: { fontFamily: 'var(--mono)', color: 'var(--accent)', fontSize: 'var(--fs2)' } },
});
globalStyle(`${head} em`, {
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            fontStyle: 'normal',
            fontSize: '10px',
            padding: '1px 6px',
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
        },
    },
});

/** 引文那一块（旧 `.aq-q`：左缘一条朱线）。 */
export const quote = style({
    '@layer': {
        [componentsLayer]: {
            margin: '7px 0 5px',
            padding: '4px 8px',
            borderLeft: '2px solid var(--accent)',
            background: 'var(--layer3)',
            fontSize: 'var(--fs2)',
            lineHeight: '1.7',
            color: 'var(--ink2)',
            maxHeight: '96px',
            overflow: 'auto',
        },
    },
});

/** 批注正文（旧 `.aq-c`：进编辑态会换成输入框，那一格是 `.inl`）。 */
export const comment = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs2)',
            lineHeight: '1.75',
            color: 'var(--ink)',
            whiteSpace: 'pre-wrap',
            maxHeight: '150px',
            overflow: 'auto',
        },
    },
});

/** 那一行底下的小字提示（旧 `.aq-t`）。 */
export const hint = style({
    '@layer': { [componentsLayer]: { marginTop: '6px', fontSize: '10px', color: 'var(--ink3)' } },
});
