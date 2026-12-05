/** 骨架评审台（`components` 层）——M5-4 desk 换符号的第一批：面容器、面标题、切换钮、左右两栏。
 *
 *  ## 按生效值写，不照抄旧声明
 *  这一族原本散在三份过渡件里，靠 `legacy-old` 层内先后叠出最终效果：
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
});

/** 候选列与详情列的容器（旧 `.sbk2-main`／`.sbk2-list` 里活下来的那一个）。 */
export const main = style({
    '@layer': { [componentsLayer]: { minWidth: '0' } },
});

// ── 第二批：详情族（立论／事实行／新术语／张力）。
// 同样按生效值写：`legacy-skel-fine-print` 在 `legacy-old` 层里排在 `legacy-skel-review` 后面，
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

/** 对比表（旧 `.sbk2-cmp`：表格本体已随旧版死规则退出，只剩这一段间距）。 */
export const cmp = style({ '@layer': { [componentsLayer]: { marginTop: '13px' } } });

/** 拍行上的张力读数（旧 `.tq`）：旧版生效的就是「一条 34px 墨轨」那一组，**没有 `gap`、也没有
 *  `padding-top`**（旧版实测 `padding-top:0`）。带上 `padding-top:8px` 后轨道变 34×8、`>i` 的
 *  `height:100%` 在 `overflow:hidden` 下算出内容高 0 → 只剩灰轨、朱红填充画不出来（负责人指出）。 */
export const tensionDots = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-block',
            width: '34px',
            height: '4px',
            borderRadius: '2px',
            background: 'var(--line2)',
            overflow: 'hidden',
            marginTop: '9px',
        },
    },
});
globalStyle(`${tensionDots} > i`, {
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            height: '100%',
            width: 'var(--w,0)',
            borderRadius: '2px',
            background: 'var(--amber)',
        },
    },
});
globalStyle(`${tensionDots} > i.on`, { '@layer': { [componentsLayer]: { background: 'var(--seal)' } } });
