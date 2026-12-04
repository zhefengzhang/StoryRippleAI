/** 面板栏的公共子结构（`components` 层）——M5-4 共用件第三刀。
 *
 *  ## 这一刀只换两个类
 *  `.panel-bar`（面板顶部那一行：标题＋控件＋读数）与 `.panel-summary`（行尾的读数）在 `base.css.ts`
 *  里有公共声明，产出者是三个面板：`body/prosePanel.ts`、`plot/beatsPanel.ts`、`sessions/sessionsPanel.ts`。
 *  其余的 `panel-body`／`panel-empty`／`panel-label` 在全仓**没有任何样式声明**，只是结构标记——
 *  给它们哈希类名只会增加噪声（还会牵动 `shell/scrollMemory.ts` 里的查询表），所以不换、也不登记。
 *
 *  ## 顺手删掉的三条死规则
 *  `queue.css.ts`／`overview.css.ts`／`check.css.ts` 里各有一条 `.panel-sessreq .panel-summary`
 *  之类的按屏定制，那三个容器类在界面代码里没有产出者（旧屏遗留）→ 就地删。
 *
 *  限制：取值仍写 `var(--x)`，换成 `tokens.*` 符号是 M5-5 的事。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 面板顶部那一行。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' },
    },
});

/** 行尾的读数（`margin-left:auto` 顶到最右，数字用等宽数位对齐）。 */
export const summary = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            color: 'var(--ink-soft)',
            fontSize: '13px',
            fontVariantNumeric: 'tabular-nums',
        },
    },
});
