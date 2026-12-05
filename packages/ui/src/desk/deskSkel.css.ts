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
