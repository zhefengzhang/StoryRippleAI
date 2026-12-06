/** 事实就地编辑面（`components` 层）——M5-4 换符号：旧 `.fv-*` 一族（9 条·只在 `styles/graph.css.ts` 一处）。
 *
 *  ## 这一族放 `common/`
 *  产出者是 `common/factEdits.ts`（就地编辑表单）·被资产卡（`assets/assetsCardWrites.ts`）与档面共用·
 *  属于跨功能域的共用件·屏件跟着产出者走（`common/` 是共享地基·不违反依赖方向）。
 *
 *  ## 有没有跨件覆盖
 *  没有：全仓（含已符号化的屏件）搜过 `.fv-*`·只有 `graph.css.ts` 一份写这些规则·
 *  旧层里也没有靠 id／属性选择器赢过这一族的条目（换层不会打废谁）。
 *
 *  ## 什么没换
 *  共用微件类 `.act`／`.act.pri`／`.act.dan` 不换（跨屏共用）；`input`／`select`／`span`／`textarea`
 *  是元素尾段·跟在符号后走 `globalStyle`；`:focus` 是伪类保持字面量。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 编辑面的挂载位（旧 `.fv-holder`·`factEdits` 按这一格清掉旧的编辑面·查询点同步换符号）。 */
export const holder = style({ '@layer': { [componentsLayer]: { marginBottom: 'var(--s3)' } } });

/** 一张编辑面（旧 `.fv-edit`：朱色描边·表示「这一块的字是能改的」）。 */
export const edit = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--s2)',
            padding: 'var(--s3)',
            border: '1px solid var(--accent)',
            borderRadius: 'var(--r2)',
            background: 'var(--layer3)',
        },
    },
});

/** 一行「字段名 ＋ 控件」（旧 `.fv-row` 及其中 `span`）。 */
export const row = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--s2)',
            fontSize: 'var(--fs2)',
            color: 'var(--ink3)',
        },
    },
});
globalStyle(`${row} > span`, { '@layer': { [componentsLayer]: { minWidth: '44px' } } });

// 行里的输入框与下拉（旧 `.fv-row input, .fv-row select`）。
globalStyle(`${row} input, ${row} select`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1',
            minWidth: '0',
            background: 'var(--layer)',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r1)',
            color: 'var(--ink)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            padding: '3px 8px',
        },
    },
});
globalStyle(`${row} input:focus, ${row} select:focus`, {
    '@layer': { [componentsLayer]: { borderColor: 'var(--accent)', outline: 'none' } },
});

/** 那排按钮（旧 `.fv-acts`·按钮本身走共用微件 `.act`）。 */
export const acts = style({ '@layer': { [componentsLayer]: { display: 'flex', gap: 'var(--s2)' } } });

/** 整段改那一格（旧 `.fv-area`·`resize:vertical` 是从 grep 输出里读漏的一项·补回）。 */
export const area = style({
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            minHeight: '96px',
            background: 'var(--layer)',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r1)',
            color: 'var(--ink)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            lineHeight: '1.7',
            padding: '8px 10px',
            resize: 'vertical',
        },
    },
});
globalStyle(`${area}:focus`, { '@layer': { [componentsLayer]: { borderColor: 'var(--accent)', outline: 'none' } } });
