/** 台面的引导句（`components` 层）——M5-4 换符号：旧 `.dguide` 一族（4 条·只在
 *  `styles/legacy-ask-tab.css.ts` 一处）。
 *
 *  ## 这一族是什么
 *  四面（创作流程／骨架／剧情／正文）在「这一章还没有件」时摆的那段引导：一句粗体标题＋一句怎么做＋
 *  一枚跳去下一步的钮。产出者全在 `desk/`：`deskBeats`／`deskFlow`／`deskPanel`／`deskProse`／
 *  `deskSkelView`／`deskSkel`（共 6 处挂法·无查询点）。
 *
 *  ## 字号两条从 `fontScale.css.ts` 搬进来
 *  旧侧 `fs('.dguide b','--fs-body')` 与 `fs('.dguide span, .keys','--fs-meta')` 排在 `legacy-ask-tab`
 *  之后，所以标题与说明的字号生效是标尺值而不是本体的 15px／12px。照 `.note-*`／`.mkdlg` 那一刀的做法：
 *  把标尺引用搬进屏件（同一个标尺、不是第二真源），并从 `fontScale.css.ts` 的正向清单里摘掉这两个成员。
 *  顺带说明：那第二条原本是 `.dguide span, .keys` 的组合·摘出 `.dguide span` 后在 `fontScale.css.ts` 里
 *  单独给 `.keys` 留了一条 `fs('.keys','--fs-meta')`——`.keys` 还没换符号、仍在旧层活着（页面上实测有
 *  1 个、生效就是 `--fs-meta` 的 12px）·一并清掉会让本体里的 12px 暴露、被字号闸门报红。
 *
 *  ## 什么没换
 *  `.dempty` 不换：它是跨屏共用的空态容器（台面四面与阅读屏的目录空态都在用·`legacy-fine-print.css.ts`
 *  一处定义），按跨屏共用类口径留着；挂法 `"dempty dguide"` 里两半各走各的（一半符号、一半字面量）。
 *  `.act` 是共用微件、`b`／`span` 是元素尾段。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 那段引导（旧 `.dguide`：一行一句、左对齐排）。 */
export const guide = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            justifyItems: 'start',
            gap: '8px',
            padding: '36px 26px',
        },
    },
});

/** 引导句的标题（旧 `.dguide b`·字号取标尺 `--fs-body`·见文件头）。 */
globalStyle(`${guide} b`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs-body)',
            color: 'var(--ink)',
            fontFamily: 'var(--serif)',
            fontWeight: '400',
        },
    },
});

/** 引导句那句怎么做（旧 `.dguide span`·字号取标尺 `--fs-meta`）。 */
globalStyle(`${guide} span`, {
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs-meta)', color: 'var(--ink3)' } },
});

/** 引导句里那枚跳去下一步的钮（旧 `.dguide .act`·`.act` 本身是共用微件不换）。 */
globalStyle(`${guide} .act`, { '@layer': { [componentsLayer]: { marginTop: '6px' } } });
