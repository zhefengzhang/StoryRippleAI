/** 批注屏的样式（`components` 层）——M4 逐屏迁移的第三屏。
 *
 *  ## 迁的是什么
 *  `styles/notesScreen.css` 全文（216 行）搬到这里，按选择器逐条搬、**数值一个字不改**：
 *  这一屏的验收判据是「与迁移前逐像素相同」。
 *
 *  ## 分三组
 *  1. **屏容器与屏头**（`.panel-notes`、`body[data-win='notes'] .winhead`）——只这一屏有。
 *  2. **筛选折叠列**（`.nsel`／`.nsel-pop`／`.nsel-o`）——只这一屏有（浮层挂在 `body` 上，`position: fixed`）。
 *  3. **行卡里的「方案回复」折叠钮**（`.note-fold*`）——`noteRows.ts` 产出，批注屏与台面批注窗都用，
 *     但样式一直放在这一份里（`review.css` 已到行数上限）。位置搬走，归属仍是「共用组件」。
 *
 *  ## 与 `fontScale.css` 的关系
 *  这一屏有两处字号被覆盖表压过（`.panel-notes .nsel` 与 `.ns-del` → `--fs-ui-sm`；
 *  `.note-fold-h` → `--fs-meta`）。覆盖表在 `legacy-unmigrated` 层、本件在 `components` 层，
 *  **本件更强**——所以这里**不写字号**（写了就压掉覆盖表，字号档位会失灵），
 *  与实际生效值保持一致。实测：`.nsel` 计算值 12px、`.note-fold-h` 12px 都来自覆盖表。
 *
 *  ## 限制
 *  行卡本体（`.note-row`／`.note-head`／`.note-acts`／`.note-comment`／`.note-reply*`）仍留在
 *  `review.css`——那是批注**行**的样式，与「哪一屏显示它」无关（台面批注窗也用同一套）。
 *  搬它属于「抽共用组件」，不在逐屏迁移的范围里。
 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
// 批注行本体在 `common/noteRows.css.ts`（M5-4 换符号）：本件那两条「折叠钮块里」的覆盖要接它的符号类名·
// 否则后半按旧字面量写就命不到（实测：`.note-replies` 的 margin 从 6px 变成屏件里的 8px）。
import { noteReplies } from '@ui/common/noteRows.css';
import { tokens } from '@ui/design-system/tokens.css';

/** 屏容器。 */
export const panel = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            padding: '14px 18px 20px',
        },
    },
});

/** 屏头那两条**不搬**——它们在旧代码里从未生效。
 *
 *  旧件 `notesScreen.css:19-27` 写了 `body[data-win='notes'] .winhead { padding: 6px var(--s4); gap: 0 }`
 *  与 `.winhead .stat { width: 100%; justify-content: flex-end }`，但前两条被 `legacy-2.css:22-24` 的
 *  `body:not([data-win="desk"]):not([data-win="read"]) .winhead` 盖住了：那边特异性（0,2,1）比这里（0,1,1）高，
 *  与层序无关（同一个 `legacy-unmigrated` 层里先写的也会输）。
 *
 *  实测（迁移前后各量一次）：迁移前 `padding: 8px 14px`、`gap: 10px`、胶囊 x=1045；把它们搬到本层
 *  （`components` 比 `legacy-unmigrated` 强）之后变成 `6px 16px`、`gap: 0`、胶囊 x=1043——三个视口共 156 像素差。
 *  所以：**照抄文件里写的规则会改观感，必须按实际生效值搬**。
 *  `.stat` 那条**要搬**：
 *  它是 `body[data-win='notes'] .winhead .stat`（特异性 0,3,1），与 `legacy-2.css` 的
 *  `body:not([data-win="desk"]):not([data-win="read"]) .winhead .stat`（也是 0,3,1）同级，
 *  而 `notesScreen.css` 在交付顺序里排在 `legacy-2.css` 之后（当时两份都还按交付顺序拼进 `ui.css`）——所以它**是生效的**。
 *  实测：删掉它之后 `.stat` 宽度从 1066px 塔到 35px、胶囊跑到左缘（330 像素差）。
 */
globalStyle("body[data-win='notes'] .winhead .stat", {
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            justifyContent: 'flex-end',
        },
    },
});

/** 栏头：加批注钮与筛选片之间要有层次。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '10px',
            paddingBottom: '10px',
            borderBottom: `1px solid ${tokens.color.line}`,
        },
    },
});

/** 取数中那一句（贴在钮左边，不被 flex 推到中间悬着）。 */
export const summary = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            color: tokens.color.ink3,
            fontSize: '12px',
            marginRight: '4px',
        },
    },
});

/** 屏头右缘那枚「删除当前结果 N 条」（钮本体吃 `.act-btn`，这里只管推到右缘）。
 *  字号走 `--fs-ui-sm`（跟字号档）：原本是 `fontScale.css` 里 `.panel-notes .ns-del` 那条覆盖表的活；
 *  类名换成哈希后那条匹配不上了，所以在这里直接引用标尺（与覆盖表同一个值）。 */
export const delBtn = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            fontSize: 'var(--fs-ui-sm)',
        },
    },
    selectors: {
        '&:disabled': { opacity: 0.45, cursor: 'default' },
    },
});

/** 上膛态（第一下点过、第二下才落盘）：朱印描边——与删书、其余屏那道「确认删?」同一档。
 *  DOM 上 `act-pri` 是跑动加的（`notesPanel.ts:133`），这里用 `&.act-pri:hover` 接住它，不必把它也改成符号。 */
globalStyle(`.${delBtn}.act-pri:hover`, {
    '@layer': {
        [componentsLayer]: {
            background: tokens.color.sealSoft,
        },
    },
});

/** 栏头：三枚折叠选择与计数行同一行。 */
export const filterRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '10px',
            paddingBottom: '10px',
            borderBottom: `1px solid ${tokens.color.line}`,
        },
    },
});

/** 一枚折叠选择：左半边是它管什么、右半边是现在选的是哪个。 */
export const nsel = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            border: `1px solid ${tokens.color.line}`,
            background: tokens.color.layer,
            color: tokens.color.ink2,
            borderRadius: '999px',
            padding: '4px 11px',
            // 原本由 `fontScale.css` 的 `.panel-notes .nsel` 覆盖表给 `--fs-ui-sm`；类名换哈希后要在这里直引。
            fontSize: 'var(--fs-ui-sm)',
            cursor: 'pointer',
        },
    },
    selectors: {
        '&:hover': { borderColor: tokens.color.line2 },
        '&.on': { borderColor: tokens.color.accent, background: tokens.color.wash },
    },
});

/** 折叠选择里的「它管什么」（灰字）。 */
export const nselKey = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink3,
        },
    },
});

/** 折叠选择里的「现在选的是哪个」（深字加重）。 */
export const nselValue = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink,
            fontWeight: 600,
        },
    },
});

/** 选中态下那个值走朱印。 */
globalStyle(`.${nsel}.on .${nselValue}`, {
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.accent,
        },
    },
});

/** 折叠箭头。 */
export const nselCaret = style({
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.ink3,
            fontStyle: 'normal',
            fontSize: '10px',
            transition: 'transform 0.16s',
        },
    },
});

/** 展开时箭头翻过来、走朱印。 */
globalStyle(`.${nsel}.on .${nselCaret}`, {
    '@layer': {
        [componentsLayer]: {
            color: tokens.color.accent,
            transform: 'rotate(180deg)',
        },
    },
});

/** 折开的那一列（挂在 `body` 上、浮在按钮下方）。 */
export const pop = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            zIndex: 90,
            minWidth: '148px',
            maxHeight: '320px',
            overflow: 'auto',
            padding: '6px',
            border: `1px solid ${tokens.color.line2}`,
            borderRadius: '6px',
            background: tokens.color.on,
            boxShadow: `0 14px 40px ${tokens.color.shade}`,
        },
    },
});

/** 浮层头那一行小字（「按状态」这类）。 */
export const popHead = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '10px',
            letterSpacing: '0.14em',
            color: tokens.color.ink3,
            padding: '5px 8px 4px',
        },
    },
});

/** 选项列表。 */
export const popList = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
        },
    },
});

/** 一枚选项。 */
export const popOption = style({
    '@layer': {
        [componentsLayer]: {
            border: 0,
            borderRadius: '6px',
            background: 'none',
            font: 'inherit',
            fontSize: '13px',
            color: tokens.color.ink2,
            textAlign: 'left',
            padding: '6px 9px',
            cursor: 'pointer',
        },
    },
    selectors: {
        '&:hover': { background: tokens.color.wash, color: tokens.color.ink },
        '&.on': { color: tokens.color.accent, fontWeight: 600 },
    },
});

/** 屏内内容区。 */
export const body = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'auto',
            paddingTop: '10px',
        },
    },
});

/** 空态那一行。 */
export const empty = style({
    '@layer': {
        [componentsLayer]: {
            padding: '24px 4px',
            color: tokens.color.ink3,
            fontSize: '13px',
        },
    },
});

/** 「方案回复」折叠块（`noteRows.ts` 产出，批注屏与台面批注窗共用）。 */
export const fold = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '8px',
        },
    },
});

/** 折叠钮。字号不写：由 `fontScale.css` 的覆盖表给 `--fs-meta`（跟字号档走）。 */
export const foldHead = style({
    '@layer': {
        [componentsLayer]: {
            border: `1px solid ${tokens.color.line}`,
            background: tokens.color.layer,
            color: tokens.color.ink2,
            borderRadius: '999px',
            padding: '2px 10px',
            // 原本由 `fontScale.css` 的 `.note-fold-h` 给 `--fs-meta`（它确实生效：100% 档下 12px）。
            fontSize: 'var(--fs-meta)',
            cursor: 'pointer',
        },
    },
    selectors: {
        '&:hover': { borderColor: tokens.color.line2, color: tokens.color.ink },
        '&.on': {
            borderColor: tokens.color.accent,
            color: tokens.color.accent,
            background: tokens.color.wash,
        },
    },
});

/** 展开后往来那一段的上边距。 */
globalStyle(`.${fold} .${noteReplies}`, {
    '@layer': {
        [componentsLayer]: {
            marginTop: '6px',
        },
    },
});
