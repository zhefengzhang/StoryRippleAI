/** 台面张力曲线（`components` 层）——M5-4 换符号：旧 `.cv-*` 一族（26 条·散在 3 份过渡件）。
 *
 *  ## 这一族是「同名两版叠加」的典型·必须按生效值合成
 *  `legacy-fine-print.css.ts`（先）与 `ink-desk.css.ts`（后·赢）几乎给每个 `.cv-*` 都写了一遍·
 *  装配序在 `styles/legacy.ts`：44 行 fine-print → 61 行 ink-desk。所以生效值是**两版逐属性叠出来**的：
 *  `cv-grid` 的 `stroke` 来自 `ink-desk`、`strokeWidth:1` 来自 `fine-print`（后者没被重写）；
 *  `cv-lab` 的 `fill`／`fontSize` 取 `ink-desk`，`fontFamily: var(--sans)` 也只有 `ink-desk` 写了。
 *  下面每一条都按 `tmp/m5/cv-effective.json`（现场 computed）对过·不是照搬哪一版。
 *
 *  ## `ink-paper` 那条组合怎么拆
 *  `.winhead .stat,.chip,.stbtn,.act,.dcurve-h,.cv-lab{font-family:var(--sans)}` 里本轮只换 `.cv-lab`·
 *  所以把 `font-family` 直接并进 `lab` 这一条·其余成员留旧层那一条（同一个声明·对拆出的这一半结果不变）。
 *
 *  ## 什么没换
 *  `#cv-wash` 是 SVG 渐变的 id（`.cv-area{fill:url(#cv-wash)}` 指着它）·按口径 id 不换·
 *  所以 `area` 这一条的 `fill` 仍写 `url(#cv-wash)`；`ok`／`cur` 是状态短名不换；
 *  查询点 `deskCurve.ts` 里 `.closest('.cv-pt')` 要跟着换成符号·否则点了不落拍（静默失效）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 曲线本体（旧 `.cv-line`：`fine-print` 的 accent／2 被 `ink-desk` 的 amber／1.6 压过）。 */
export const line = style({
    '@layer': { [componentsLayer]: { fill: 'none', stroke: 'var(--amber)', strokeWidth: '1.6' } },
});

/** 曲线下方那层往下渐隐的暖墨面（旧 `.cv-area`·`fill` 指 SVG 渐变 id·不换）。 */
export const area = style({ '@layer': { [componentsLayer]: { fill: 'url(#cv-wash)' } } });

/** 渐变两端（旧 `.cv-wash-a`／`.cv-wash-b`：`ink-desk` 的 amber 与 .26／.07 赢）。 */
export const washA = style({
    '@layer': { [componentsLayer]: { stopColor: 'var(--amber)', stopOpacity: '.26' } },
});
export const washB = style({
    '@layer': { [componentsLayer]: { stopColor: 'var(--amber)', stopOpacity: '.07' } },
});

/** 每一拍的点（旧 `.cv-pt`：`fill` 取 `ink-desk` 的 amber·`cursor:pointer` 是 `fine-print` 留下的）。 */
export const pt = style({
    '@layer': { [componentsLayer]: { fill: 'var(--amber)', cursor: 'pointer' } },
});
/** 已验收那一拍（旧 `.cv-pt.ok`·两版都给 `--ok`·同值）。 */
globalStyle(`${pt}.ok`, { '@layer': { [componentsLayer]: { fill: 'var(--ok)' } } });
/** 当前选中那一拍（旧 `.cv-pt.cur`·只在 `ink-desk` 有：夕阳色＋琥珀描边＋一点光晕）。 */
globalStyle(`${pt}.cur`, {
    '@layer': {
        [componentsLayer]: {
            fill: 'var(--dusk)',
            stroke: 'var(--amber)',
            strokeWidth: '1.4',
            filter: 'drop-shadow(0 0 5px rgba(224,163,90,.7))',
        },
    },
});
/** 已验收又被选中（旧 `.cv-pt.ok.cur`·描边换成绿）。 */
globalStyle(`${pt}.ok.cur`, {
    '@layer': { [componentsLayer]: { fill: 'var(--dusk)', stroke: 'var(--ok)', strokeWidth: '1.6' } },
});

/** 点右侧那枚未收口批注数（旧 `.cv-badge`／`.cv-blab`·两版同值）。 */
export const badge = style({ '@layer': { [componentsLayer]: { fill: 'var(--warn)' } } });
export const blab = style({ '@layer': { [componentsLayer]: { fill: 'var(--bg)', fontSize: '9px' } } });

/** 五档刻度横线（旧 `.cv-grid`：`stroke` 取 `ink-desk` 的 `--line`·`strokeWidth:1` 是 `fine-print` 留下的）。 */
export const grid = style({ '@layer': { [componentsLayer]: { stroke: 'var(--line)', strokeWidth: '1' } } });

/** 分拍组的竖虚线（旧 `.cv-batch`：`stroke`／`dash` 取 `ink-desk`·`strokeWidth:1` 来自 `fine-print`）。 */
export const batch = style({
    '@layer': { [componentsLayer]: { stroke: 'var(--line2)', strokeWidth: '1', strokeDasharray: '2 4' } },
});

/** 刻度与拍号那些文字（旧 `.cv-lab`·并上 `ink-paper` 组合里那一条的 `font-family:var(--sans)`）。 */
export const lab = style({
    '@layer': {
        [componentsLayer]: { fill: 'var(--ink3)', fontSize: '10px', fontFamily: 'var(--sans)' },
    },
});

/** 曲线带顶上那排图例（旧 `.cv-key`·`deskPanel` 挂 4 枚）。 */
export const key = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            gap: '5px',
            alignItems: 'center',
            marginRight: '14px',
            fontSize: '10px',
            color: 'var(--ink3)',
            letterSpacing: '.08em',
        },
    },
});
/** 图例前那一枚小圆点（旧 `.cv-key i`·只在 `ink-paper` 有）。 */
globalStyle(`${key} i`, {
    '@layer': {
        [componentsLayer]: {
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            display: 'inline-block',
            marginRight: '5px',
        },
    },
});

/* ---------- 曲线带的外壳（M5-4 换符号·旧 `.dcurve`／`.dcurve-h`／`.dcurve::after`）----------
   这一族散在 5 份过渡件（desk／ink-desk／fine-print／ink-paper／review-faces）·同名三条互压·
   屏件按现场 computed 合成一份（`tmp/m5/dcurve-probe.json`）：
   · `--cvpad` 生效 26px（`desk.css` 在后压过 `ink-desk` 的 22px）·内边距与伪底线的 left/right 都读它；
   · 底线颜色生效 amber、`opacity:.85`（`ink-desk` 版赢·不是 `fine-print` 的 accent／.6）；
   · 带子的 `border-bottom` 与 `background` 都透（ink-paper 去框线那一组压过 fine-print 的 layer2）·
     那一组的 `background-image` 渐变实测未生效·所以不写；
   · 列头 `letter-spacing` 生效 .08em（ink-paper 版赢·不是 fine-print 的 .1em）。
   显隐两条不是死规则：实测 `data-curve="off"` 与 `data-mode="prose"` 两种情式下带子确实 `display:none`·
   它们跟 `deskPanel` 的 DOM 层收放（`hidden`）是两道各自生效的控制·换符号时必须同层搬过来·
   否则层序一换就丢（见 AGENTS.md「层序高于特异性」）。`#d-curve` 与 `body` 上的属性态不换。 */
/** 曲线带本体（旧 `.dcurve`·挂在 `#d-curvebox`）。 */
export const band = style({
    '@layer': {
        [componentsLayer]: {
            vars: { '--cvpad': '26px' },
            flex: '0 0 auto',
            position: 'relative',
            zIndex: '1',
            borderBottom: '1px solid transparent',
            background: 'transparent',
            padding: '10px var(--cvpad) 6px',
            overflow: 'hidden',
        },
    },
});
// 两道显隐：开关收起时、以及正文面里（都读 body 上的属性态）。
globalStyle(`body[data-curve="off"] ${band}`, { '@layer': { [componentsLayer]: { display: 'none' } } });
globalStyle(`body[data-mode="prose"] ${band}`, { '@layer': { [componentsLayer]: { display: 'none' } } });
// 带子下边缘那一条（与图区域同宽·两头不渐隐）。
globalStyle(`${band}::after`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            left: 'var(--cvpad)',
            right: 'var(--cvpad)',
            bottom: '0',
            height: '2px',
            background: 'var(--amber)',
            opacity: '.85',
        },
    },
});

/** 带子上那一行图例（旧 `.dcurve-h`）。 */
export const bandHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            fontSize: 'var(--fs1)',
            letterSpacing: '.08em',
            color: 'var(--ink3)',
            marginBottom: '4px',
        },
    },
});
