/** 创作流程面的那一列（`components` 层）——M5-4 换符号：旧 `.fcol` 一族（3 条生效·
 *  只在 `styles/shell-feedback.css.ts` 一处）。
 *
 *  ## 字号一条从大组合里拆出来
 *  旧侧 `.fcol h4` 的字号不是本体的 `var(--fs3)`（14px）·而是 `legacy-skel-fine-print.css.ts` 里那条
 *  大组合（`.fcol h4,.fcol h4 em,.trow .tk,.trow .tk em,#curstep,#flowopen,#acnt,#aview{font-size:12px}`）
 *  给的 12px（装配序上它在后）。现场 computed 证实：`h4` 的 `fontSize` 生效就是 12px。
 *  本轮只换这一组里的 `.fcol h4`／`.fcol h4 em` 两个成员·其余（`.trow .tk`、`#curstep` 这类 id）
 *  留在旧层那一条里；拆出来的这一半把 12px 直接并进屏件（同一个声明·结果不变）。
 *
 *  ## 删掉两条永不命中的死规则
 *  `legacy-panels.css.ts` 里有 `body:not([data-win="desk"]):not([data-win="read"]) .fcol`（及 `h4`）·
 *  而 `.fcol` 只由 `desk/deskFlow.ts` 产出、流程面只在工作台里（现场实测 `data-win="desk"`）——
 *  那两条永远不会命中。按「死规则 0」的收尾判据删掉·不搬进屏件。
 *
 *  ## 什么没换
 *  `h4`／`em` 是元素尾段（`deskFlow` 直接建这两个标签·不挂类名）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 一歩那一列（旧 `.fcol`）。 */
export const col = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderRadius: 'var(--r3)',
            background: 'var(--layer)',
            padding: 'var(--s2)',
        },
    },
});

/** 列头（旧 `.fcol h4`：歩名 ＋ 右侧那格「N 项」·字号取 `fine-print` 的 12px）。 */
globalStyle(`${col} h4`, {
    '@layer': {
        [componentsLayer]: {
            margin: '0 0 var(--s2)',
            fontSize: '12px',
            color: 'var(--ink)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '6px',
            alignItems: 'baseline',
            fontWeight: '700',
        },
    },
});

/** 列头右侧那格计数（旧 `.fcol h4 em`：等宽、正常体·字号取 `fine-print` 那条大组合的 12px·
 *  不是 `shell-feedback` 本体的 11px——现场 computed 对出来的·改前写成 11px 会让整列矮 1px）。 */
globalStyle(`${col} h4 em`, {
    '@layer': {
        [componentsLayer]: { color: 'var(--ink2)', fontStyle: 'normal', fontFamily: 'var(--mono)', fontSize: '12px' },
    },
});
