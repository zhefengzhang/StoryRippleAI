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

/** 流程面底部那一行读数（旧 `.keys`）——同一刀顺手换：旧侧两条定义在 `shell-feedback`（本体·
 *  `fontSize: var(--fs1)`）与 `legacy-skel-fine-print`（大组合 `.keys,.keys b,.keys code{font-size:12px}`）。
 *  装配序上后者在后、赢·所以生效字号是 12px 而不是本体的 11px（现场 computed 证实）；后来 `fontScale.css.ts`
 *  又用 `fs('.keys','--fs-meta')` 接管这一档（`--fs-meta` 就是 12px）。现把标尺引用写进屏件、
 *  两处旧层定义与那条 `fs()` 一起清掉。
 *  注意：`common/noteBox.css.ts` 里也有一个导出名叫 `keys`（旧 `.nb-keys`·批注框底部那行键位提示）·
 *  与这一族无关·只是名字碰巧相同。 */
export const keys = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: 'var(--s3)',
            padding: 'var(--s2) var(--s4)',
            color: 'var(--ink3)',
            fontSize: 'var(--fs-meta)',
            borderTop: '1px solid var(--line)',
            background: 'var(--layer)',
            flexWrap: 'wrap',
        },
    },
});
// 那一行里的读数与令牌路径（旧 `.keys b`／`.keys code`·字号同样取 `--fs-meta`）。
globalStyle(`${keys} b`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-meta)' } } });
globalStyle(`${keys} code`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-meta)' } } });

/* ── 流程面本体与事务行（旧 `.flowcols`／`.trow`／`.trow .tk`／`.trow .tk em`）·同一刀搬完 ──
 *
 *  旧侧这一族散在五处·彼此靠「同层内先后＋特异性」定胜负·必须一次搬完：
 *  - `shell-feedback`：本体（`.flowcols`、`.trow`、`.trow .tk`、`.trow .tk em`）
 *  - `base.css`：`body[data-win='desk'][data-mode='flow'] .flowcols`（实测两个属性态都成立·**活**）
 *  - `legacy-panels`：两条 `body:not([data-win="desk"]):not([data-win="read"]) …`——事务行与流程列
 *    只在工作台的流程面产出（实测 `data-win="desk"`）·那两条选择器排除了 desk·**永远命不中**·按死规则删
 *  - `legacy-skel-fine-print`：大组合 `.trow .tk,.trow .tk em,#curstep,#flowopen,#acnt,#aview{font-size:12px}`
 *    只摘出前两个成员（后四个是读数位的 id·不动）；另一条 `body[data-win="flow"] .flowcols` 里
 *    `data-win` 从来不会取 `flow`（四面走的是 `data-mode`·实测值＝flow|beat|prose|skel）·**死**·删
 *  - `fontScale`：`fs('.trow .tk, .trow .tk em','--fs-meta')` 与 `fs('.flow-edit-area','--fs-syn-sm')`
 *    标尺引用同步搬进屏件·表里相应摘掉
 *
 *  按生效值合成（1440 宽实测）：`.flowcols` 的 padding／gap／列数取 `base.css` 那一版（在后·赢）·
 *  `.tk`／`.tk em` 的字号取 12px（＝`--fs-meta`·不是本体的 `--fs2` 12.5px 也不是 `em` 的 11px）。 */
export const flowCols = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill,minmax(232px,1fr))',
            columnGap: '30px',
            rowGap: '18px',
            padding: '0 18px',
            overflow: 'auto',
            alignItems: 'start',
            flex: '1',
            minHeight: '0',
        },
    },
});

/** 一条事务行（旧 `.trow`）。 */
export const taskRow = style({
    '@layer': { [componentsLayer]: { padding: '6px 0', borderBottom: '1px dashed var(--line)' } },
});

/** 行上的事务名（旧 `.trow .tk`·字号 12px 是 `--fs-meta`·不是本体的 `--fs2`）。 */
export const taskKey = style({
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            color: 'var(--ink)',
            fontSize: 'var(--fs-meta)',
            fontWeight: '600',
        },
    },
});

/** 事务名下的证据行（旧 `.trow .tk em`·同样 12px·不是本体的 11px）。 */
export const taskEvidence = style({
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            color: 'var(--ink2)',
            fontSize: 'var(--fs-meta)',
            fontStyle: 'normal',
            margin: '3px 0 5px',
            lineHeight: '1.5',
        },
    },
});

/** 按 E 就地改证据那一块（旧 `.flow-edit`／`.flow-edit-area`）。 */
export const evidenceBox = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            marginTop: '8px',
            alignItems: 'flex-start',
        },
    },
});

export const evidenceArea = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 360px',
            minHeight: '56px',
            padding: '8px 10px',
            font: 'inherit',
            // 旧侧这一档由 `fontScale` 的覆盖表压成 `--fs-syn-sm`（本体写的 13px 从来没生效）·现在直接引标尺。
            fontSize: 'var(--fs-syn-sm)',
            color: 'var(--ink)',
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius)',
            selectors: {
                '&:focus-visible': { outline: '2px solid var(--accent)', outlineOffset: '1px' },
            },
        },
    },
});
