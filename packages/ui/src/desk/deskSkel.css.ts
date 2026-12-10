/** 骨架评审台（`components` 层）——M5-4 desk 换符号的第一批：面容器、面标题、切换钮、左右两栏。
 *
 *  ## 按生效值写，不照抄旧声明
 *  这一族原本散在三份过渡件里，靠 `globals` 层内先后叠出最终效果：
 *  - `.sbk2`：`legacy-skel-review` 给全套（`max-width:1000px`、`padding:14px 16px 16px`），
 *    `legacy-skel-fine-print` 在后头只改 `max-width:1780px` 与 `padding:16px 22px 18px`（负责人 2026-11-19
 *    标注：宽屏下 1000px 的卡只占四成）→ 这里取后者，其余属性取前者。
 *  - `.sbk2-h>b`／`.sbk2-h>em`：`review` 里写 15px／10px，`fine-print` 在后头压成 17px／11px（这一面要逐字读）
 *    → 取 17px／11px。
 *  - `.sbk2-body`：`review` 给 `238px minmax(0,1fr)`＋`gap:16px`，`fine-print` 在后头改成单列＋`gap:22px`，
 *    并在 ≥1700px 时才分两列（`minmax(400px,32%)`）→ 取后者；`margin-top:13px` 只有 `review` 写过，保留。
 *  跨件同名同属性已用工具核过为 0 处（除上面这三条），所以搬进 `components` 层不会改变胜负。
 *
 *  ## 什么没换
 *  `.act`／`.chip`（全平台共用的动作与徽标类）、状态短名 `on`；`#sbk-*` 这类 id 不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { detail, sparkBars } from '@ui/desk/deskSkelRows.css';

/** 评审台本体（旧 `.sbk2`）。 */
export const face = style({
    '@layer': {
        [componentsLayer]: {
            maxWidth: '1780px',
            margin: '16px auto 8px',
            padding: '16px 22px 18px',
            border: '1px solid var(--line2)',
            borderRadius: '11px',
            background: 'var(--on)',
            containerType: 'inline-size',
        },
    },
});

/** 面标题一行（旧 `.sbk2-h`）。 */
export const head = style({
    '@layer': { [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
});

globalStyle(`${head} > b`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--serif)',
            fontSize: '17px',
            fontWeight: '600',
            letterSpacing: '.03em',
            color: 'var(--ink)',
        },
    },
});

globalStyle(`${head} > em`, {
    '@layer': {
        [componentsLayer]: { fontStyle: 'normal', fontSize: '11px', color: 'var(--ink3)', fontFamily: 'var(--mono)' },
    },
});

/** 「候选／详情」那一组切换钮（旧 `.sbk2-switch`）。 */
export const switchBox = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            display: 'inline-flex',
            border: '1px solid var(--line2)',
            borderRadius: '8px',
            overflow: 'hidden',
            flex: '0 0 auto',
        },
    },
    '@container': { '(max-width: 460px)': { marginLeft: '0' } },
});

// 带后代的耦合走 `globalStyle`＋符号插值；`.act`／`.on` 是共用类与状态短名，保持字面量。
globalStyle(`${switchBox} .act`, {
    '@layer': {
        [componentsLayer]: {
            border: '0',
            borderRadius: '0',
            background: 'transparent',
            minHeight: '24px',
            padding: '2px 12px',
        },
    },
});
globalStyle(`${switchBox} .act+.act`, { '@layer': { [componentsLayer]: { borderLeft: '1px solid var(--line)' } } });
globalStyle(`${switchBox} .act.on`, {
    '@layer': { [componentsLayer]: { background: 'var(--layer3)', color: 'var(--ink)', fontWeight: '600' } },
});

/** 左右两栏（旧 `.sbk2-body`）：窄屏单列，≥1700px 才分「候选 32% ＋ 详情」。 */
export const body = style({
    '@layer': {
        [componentsLayer]: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: '22px', marginTop: '13px' },
    },
    '@media': {
        '(min-width: 1700px)': {
            gridTemplateColumns: 'minmax(400px,32%) minmax(0,1fr)',
            alignItems: 'start',
        },
        '(max-width: 840px)': { gridTemplateColumns: 'minmax(0,1fr)' },
    },
    '@container': { '(max-width: 660px)': { gridTemplateColumns: 'minmax(0,1fr)' } },
});

/** 候选列与详情列的容器（旧 `.sbk2-main`／`.sbk2-list` 里活下来的那一个）。 */
export const main = style({
    '@layer': { [componentsLayer]: { minWidth: '0' } },
});

// ── 第二批：详情族（立论／事实行／新术语／张力）。
// 同样按生效值写：`legacy-skel-fine-print` 在 `globals` 层里排在 `legacy-skel-review` 后面，
// 它改的那几个字号与颜色（14px／13.5px／11px／`--ink`）才是最终值，`review` 里的旧值从来没赢过。

/** 立论（旧 `.sbk2-angle`）。 */
export const angle = style({
    '@layer': {
        [componentsLayer]: {
            margin: '8px 0 0',
            fontFamily: 'var(--serif)',
            fontSize: '14px',
            lineHeight: '1.95',
            color: 'var(--ink)',
            maxWidth: '78ch',
        },
    },
});

/** 三行事实（胜负来源／章末断法／代价）的容器（旧 `.sbk2-facts`）。 */
export const facts = style({
    '@layer': { [componentsLayer]: { marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' } },
});

/** 一行事实（旧 `.sbk2-f`）。 */
export const factRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: '62px minmax(0,1fr)',
            gap: '9px',
            fontSize: '13.5px',
            lineHeight: '1.85',
        },
    },
});
globalStyle(`${factRow} > i`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontSize: '11px',
            letterSpacing: '.04em',
            color: 'var(--ink3)',
            paddingTop: '2px',
        },
    },
});
globalStyle(`${factRow} > span`, {
    '@layer': {
        [componentsLayer]: {
            color: 'var(--ink)',
            display: 'block',
            maxWidth: '74ch',
            minWidth: '0',
            wordBreak: 'break-word',
        },
    },
});

/** 新术语那一排胶囊（旧 `.sbk2-terms`）。 */
export const terms = style({
    '@layer': { [componentsLayer]: { display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '9px' } },
});
globalStyle(`${terms} > span`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: '11px',
            color: 'var(--ink2)',
            border: '1px dashed var(--line2)',
            borderRadius: '99px',
            padding: '0 7px',
        },
    },
});

/** 张力条一行（旧 `.sbk2-tens`）。 */
export const tension = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'flex-end',
            gap: '10px',
            marginTop: '12px',
            paddingTop: '9px',
            borderTop: '1px dashed var(--line)',
        },
    },
});
globalStyle(`${tension} > i`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontSize: '11px',
            letterSpacing: '.12em',
            color: 'var(--ink3)',
            flex: 'none',
        },
    },
});
globalStyle(`${tension} > em`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            color: 'var(--ink3)',
            marginLeft: 'auto',
            whiteSpace: 'nowrap',
        },
    },
});
// 张力行里那枚小图（旧 `.sbk2-tens>.spark`）：跟着文字缩，不给它无限宽。
globalStyle(`${tension} .${sparkBars}`, { '@layer': { [componentsLayer]: { minWidth: '0', flex: '1 1 auto' } } });

// ── 第三批：候选切换页签、候选未落件的「两条路」、贴文本那一块、对比表、拍行张力。
// 同样按生效值：`.tq>i.on` 在 `legacy-skel-table` 里写的是 `--amber`，但 `legacy-skel-fine-print` 在后面
// 压成 `--seal`（逐拍张力改用同一条朱红）→ 屏件取 `--seal`。

/** 候选切换页签一行（旧 `.sbk2-tabs`）。 */
export const tabBar = style({
    '@layer': { [componentsLayer]: { display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '14px 0 16px' } },
});

/** 一枚候选页签（旧 `.sbk2-t`）。`on`／`picked` 是共用状态短名，保持字面量。 */
export const tab = style({
    '@layer': {
        [componentsLayer]: {
            minWidth: '46px',
            height: '30px',
            padding: '0 12px',
            border: '1px solid var(--line)',
            borderRadius: '8px',
            background: 'var(--on)',
            color: 'var(--ink2)',
            fontSize: '12.5px',
            fontWeight: '600',
            cursor: 'pointer',
        },
    },
    selectors: {
        '&:hover': { borderColor: 'var(--seal)', color: 'var(--ink)' },
        '&.on': { background: 'var(--seal)', borderColor: 'var(--seal)', color: '#fff' },
        '&.picked': { borderColor: 'var(--seal)', color: 'var(--seal)' },
        '&.on.picked': { color: '#fff' },
    },
});

/** 候选未落件那一块（旧 `.sbk2-none`／`.sbk2-nw`）。 */
export const emptyWrap = style({ '@layer': { [componentsLayer]: { marginTop: '13px' } } });
export const emptyNote = style({
    '@layer': {
        [componentsLayer]: {
            padding: '11px 13px',
            border: '1px dashed var(--line2)',
            borderRadius: '9px',
            background: 'var(--layer)',
        },
    },
});
globalStyle(`${emptyNote} > b`, {
    '@layer': {
        [componentsLayer]: { display: 'block', fontFamily: 'var(--serif)', fontSize: '14px', color: 'var(--ink)' },
    },
});
globalStyle(`${emptyNote} > span`, {
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            marginTop: '4px',
            fontSize: '12.5px',
            lineHeight: '1.85',
            color: 'var(--ink2)',
        },
    },
});
globalStyle(`${emptyNote} code`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: '10.5px',
            background: 'var(--layer2)',
            padding: '1px 4px',
            borderRadius: '4px',
        },
    },
});

/** 「两条路」那一栅（旧 `.sbk2-two`）：窄栅单列。 */
export const twoCol = style({
    '@layer': {
        [componentsLayer]: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' },
    },
    '@media': { '(max-width: 840px)': { gridTemplateColumns: 'minmax(0,1fr)' } },
    '@container': { '(max-width: 660px)': { gridTemplateColumns: 'minmax(0,1fr)' } },
});

/** 一条路一张卡（旧 `.sbk2-card`）。 */
export const pathCard = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderRadius: '9px',
            padding: '11px 12px',
            background: 'var(--layer)',
        },
    },
});
globalStyle(`${pathCard} > b`, {
    '@layer': {
        [componentsLayer]: { display: 'block', fontSize: '13.5px', color: 'var(--ink)', letterSpacing: '.02em' },
    },
});
globalStyle(`${pathCard} > p`, {
    '@layer': {
        [componentsLayer]: { margin: '5px 0 9px', fontSize: '12.5px', lineHeight: '1.85', color: 'var(--ink2)' },
    },
});

/** 贴文本落件那一块（旧 `.sbk2-paste`／`.sbk2-pacts`／`.sbk2-prev`）。这一条通道本版未接·控件只禁点。 */
export const paste = style({
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            boxSizing: 'border-box',
            resize: 'vertical',
            minHeight: '104px',
            fontSize: '12.5px',
            fontFamily: 'var(--mono)',
            lineHeight: '1.7',
        },
    },
});
export const pasteActs = style({
    '@layer': { [componentsLayer]: { display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' } },
});
export const pastePrev = style({
    '@layer': { [componentsLayer]: { marginTop: '10px', borderTop: '1px dashed var(--line)', paddingTop: '9px' } },
});

/** 「对这一份骨架提意见」那一行（旧 `.sbk2-fb`）。 */
export const feedback = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '13px',
            borderTop: '1px solid var(--line)',
            paddingTop: '11px',
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
        },
    },
});
globalStyle(`${feedback} .inl`, {
    '@layer': {
        [componentsLayer]: { flex: '1', minWidth: '0', resize: 'vertical', minHeight: '40px', fontSize: '13px' },
    },
});

/** 对比表（旧 `.sbk2-cmp`：表格本体已随旧版死规则退出，只剩这段间距与窄容器下可横向滚）。 */
export const cmp = style({
    '@layer': { [componentsLayer]: { marginTop: '13px' } },
    '@container': { '(max-width: 460px)': { overflowX: 'auto' } },
});

/* ── 骨架面顶部那一栏与逐拍那一栅（旧 `.skbar`／`.skfill`／`.dfill-h` 一族·9 条一次搬完）──
 *  旧侧九条全在 `legacy-mini-dialogs.css.ts` 一份里（不会跳件叠）；产出者全在 `desk/`：
 *  `deskSkelView.skBarHtml`（那一栏）、`deskSkel.ts` 的 `<div class="skfill">`（包裹层）、
 *  `deskSkelView.fillFaceHtml`（「按选定骨架…」那一行）。
 *  注一：`.skfill` 还被两处当查询锚（`deskNoteJump.ts` 的定位选择器、`deskSkel.ts` 的 `closest`）·
 *  换符号时锁点要跟着换·不然锁点默默失效。
 *  注二：`.dfill-h .act` 压的是共用类 `.act`（不换）·屏件里用「符号＋共用类字面量」接着写。
 *  注三：`b`／`span` 的字号本来被 `fontScale` 压成 `--fs-body`／`--fs-meta`（与本体同值）·
 *  屏件里直接引标尺·表里那两条同步摘掉。 */

/** 顶部那一栏（旧 `.skbar`：骨架选择｜逐拍剧情两栅的开关行）。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            margin: '0 0 12px',
            padding: '0 2px',
        },
    },
});

/** 栏里那句话（旧 `.skbar>span`）。 */
globalStyle(`${bar}>span`, {
    '@layer': {
        [componentsLayer]: { flex: '1 1 auto', minWidth: '0', fontSize: 'var(--fs2)', color: 'var(--ink2)' },
    },
});

/** 逐拍那一栅的包裹层（旧 `.skfill`）。 */
export const fillWrap = style({ '@layer': { [componentsLayer]: { marginTop: '2px' } } });

/** 「按选定骨架 · 共 N 拍 · 还缺 N 拍」那一行（旧 `.dfill-h`）。 */
export const fillHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            gap: '10px',
            margin: '16px 2px 8px',
        },
    },
});

/** 那一行的主句（旧 `.dfill-h b`）。 */
globalStyle(`${fillHead} b`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--serif)',
            fontSize: 'var(--fs-body)',
            fontWeight: '400',
            color: 'var(--ink)',
        },
    },
});

/** 那一行的说明（旧 `.dfill-h span`）。 */
globalStyle(`${fillHead} span`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 240px',
            fontSize: 'var(--fs-meta)',
            lineHeight: '1.65',
            color: 'var(--ink3)',
        },
    },
});

/** 那一行右侧的「整章交给会话补齐」（旧 `.dfill-h .act`·共用类不换）。 */
globalStyle(`${fillHead} .act`, { '@layer': { [componentsLayer]: { flex: '0 0 auto' } } });

/** 「已落成 N 拍」那一行里跳到剧情面那一拍的链接钮（旧 `.sbk2-jl` 及 `:hover`·2 条）。
 *  产出者只有 `desk/deskSkelView.ts`（逐拍那一栅里那一钮）·挂在 `data-jb` 上·点击接口不换。
 *  旧侧两条在 `styles/desk.css.ts` 里连着写、没有别的层压·原样搬。 */
export const jumpToBeat = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'none',
            color: 'var(--ink3)',
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            lineHeight: '1.5',
            padding: '0',
            borderRadius: '0',
            cursor: 'pointer',
            letterSpacing: '0.02em',
            borderBottom: '1px dashed var(--line2)',
            whiteSpace: 'nowrap',
        },
    },
    selectors: { '&:hover': { color: 'var(--seal)', borderBottomColor: 'var(--seal)' } },
});

/* ==================== 选定骨架详情页（作者 2026-12-03 定：选型之后骨架面就这一页） ====================
   选型之后只剩选定那一份（其余候选已在选定那一笔从件里删掉），于是这一面拆掉「骨架选择／骨架详情」两枚
   切换钮、只剩这一页：详情头部（讲法·胜负／断法／代价）＋按它逐拍的剧情＋页底动作。
   这一页只有一列——评审台那两条为「候选列表｜详情」并排准备的分隔线与左内边距在这里多余，摘掉。 */

/** 选定页外框（旧 `.sbk2`·与评审页同一个面容器：页头形状不变）。 */
export const chosen = style({
    '@layer': { [componentsLayer]: { containerType: 'inline-size' } },
});

/** 选定页的页头读数行（旧 `.sbk2-h` 同一排法）。 */
export const chosenHead = style({
    '@layer': { [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
});

/** 「已选定 · 时刻 · 其余候选已删」那一行与它下面那排动作。 */
export const chosenActs = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '13px',
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            flexWrap: 'wrap',
            borderTop: '1px solid var(--line)',
            paddingTop: '11px',
        },
    },
});

/** 选定页页底的「提意见」那一行（与评审页同一形状）。 */
export const chosenFb = style({
    '@layer': {
        [componentsLayer]: { marginTop: '10px', display: 'flex', gap: '8px', alignItems: 'flex-start' },
    },
});
globalStyle(`${chosenFb} .inl`, {
    '@layer': {
        [componentsLayer]: { flex: '1', minWidth: '0', resize: 'vertical', minHeight: '40px', fontSize: '13px' },
    },
});

/** 选定页的单列内容区（旧 `.sbk2-body.sbk2-one`）：选型之后骨架面就这一页，评审台那两条为
 *  「候选列表｜详情」并排准备的分隔线与左内边距在这里多余，按自家符号摘掉。 */
export const chosenOne = style({
    '@layer': { [componentsLayer]: { marginTop: '13px', display: 'block' } },
});
globalStyle(`${chosenOne} > .${detail}`, {
    '@layer': { [componentsLayer]: { borderLeft: '0', paddingLeft: '0' } },
});

/** 选了但候选记录没落件：把缺口与出路写在页上（不留一片空白）。 */
export const chosenNone = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '13px',
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
            flexWrap: 'wrap',
        },
    },
});
