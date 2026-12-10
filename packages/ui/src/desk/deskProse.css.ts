/** 正文面的读数条（`components` 层）——M5-4 换符号第二刀的第一片：旧 `.pv-layer` 一族。
 *
 *  ## 这一片为什么先切出来
 *  `.pv-*` 整族有 57 条、代码侧 86 处引用，其中六条与 `.bitem` 混在同一组组合选择器里（要一起换才能拆组）。
 *  `.pv-layer` 这条读数条不一样：产出者只有 `desk/deskProse.ts` 的 `layerStripHtml()`（一处 innerHTML）、
 *  没有跨族组合、也没有别处按它做查询——所以它可以单独一刀换完、风险最低。
 *
 *  ## 按生效值写，不照抄旧声明
 *  这一族原本散在三份过渡件里（`legacy-review-faces` 给全套、`shell-prose-view` 在后头补、`desk.css` 最后压），
 *  最终生效值由 `tmp/m5/effective.mts` 按装配产物核出：
 *  - `.pv-layer`：`gap:8px`／`padding:5px 18px`／`background:var(--wash)`／`font-size:var(--fs1)`（后件压过前件）。
 *  - `.pv-layer-k`：`legacy-review-faces` 给 10px／`.06em`／描边胶囊（`1px solid var(--line)`、`border-radius:99px`、
 *    `padding:2px 7px`）——这一组是它自己的形态，不是被压掉的旧值。
 *  - `.pv-layer-v`：11px／`.02em`；`stale` 态换成 `--warn`。
 *
 *  ## 什么没换
 *  `.act`（全平台共用的动作钮类·属「共用件」那一刀）：旧 `.pv-layer .act` 挂在 `.pv-layer` 前缀下，
 *  换符号后命不到，所以本件用「符号前缀＋共用类字面量」的 `globalStyle` 接着写（见第一刀的教训）。
 *  状态短名 `stale` 按口径保持字面量。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 读数条本体（旧 `.pv-layer`）。 */
export const layerStrip = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 18px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--wash)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            selectors: {
                // 有段落被改动待复核：整条换一层暖底（状态短名 `stale` 不换）。
                '&.stale': { background: 'rgba(217,155,54,.10)' },
            },
        },
    },
});

/** 「正文」那一枚小标签（旧 `.pv-layer-k`）。 */
export const layerKey = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '10px',
            letterSpacing: '.06em',
            color: 'var(--ink3)',
            border: '1px solid var(--line)',
            borderRadius: '99px',
            padding: '2px 7px',
            whiteSpace: 'nowrap',
        },
    },
});

/** 「字 N」那一段（旧 `.pv-layer-m`）。 */ export const layerMeta = style({
    '@layer': { [componentsLayer]: { color: 'var(--ink3)' } },
});

/** 「验收 x/y」那一段（旧 `.pv-layer-v`）：`stale` 态转警示色。 */
export const layerVerdict = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '11px',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
            letterSpacing: '.02em',
            selectors: { '&.stale': { color: 'var(--warn)' } },
        },
    },
});

// 旧 `.pv-layer b` 与 `.pv-layer.stale b`：`vanilla-extract` 不接受 `'& b'`／`'&.stale b'` 这类
// 「复合后接元素」的 selectors 键·改用 `globalStyle` 插值符号类名（符号仍是编译期绑定）。
globalStyle(`${layerStrip} b`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink2)', fontWeight: '600' } },
});
globalStyle(`${layerStrip}.stale b`, {
    '@layer': { [componentsLayer]: { color: 'var(--warn)' } },
});

// 旧 `.pv-layer.stale .pv-layer-k`：警示态下标签也跟着换色与描边（符号前缀＋符号尾段，都在本件里）。
globalStyle(`${layerStrip}.stale ${layerKey}`, {
    '@layer': {
        [componentsLayer]: { color: 'var(--warn)', borderColor: 'rgba(217,155,54,.45)' },
    },
});

// 旧 `.pv-layer .act`（导出钮）：`.act` 是共用类不换，但前缀要跟着换成符号。
// 正文条右缘现在两枚导钮（「导出本书」＋「导出本章」·作者 2026-12-03 提）：旧 `.pv-layer .act` 把
// `margin-left:auto` 给了**每一枚**——只有一枚时没问题，两枚就变成一枚被推到中间、一枚靠右，中间空一大块。
// 这里把 auto 只给第一枚，两枚贴在一起靠右（实测 1440：右缘 917／991·1000px 窄幅下并排不重叠）。
globalStyle(`${layerStrip} .act`, {
    '@layer': {
        [componentsLayer]: { height: '24px', padding: '0 9px', fontSize: 'var(--fs1)' },
    },
});
globalStyle(`${layerStrip} .act[data-pexport-book]`, {
    '@layer': { [componentsLayer]: { marginLeft: 'auto' } },
});
globalStyle(`${layerStrip} .act[data-pexport-book] + .act[data-pexport]`, {
    '@layer': { [componentsLayer]: { marginLeft: '0' } },
});

/* ===================== 正文条上的章节名（作者 2026-12-03 提） =====================
   这一面原本没地方看与改章节名称：章号走小字标签、章节名是这一行的主角（比读数重一档·下面一道虚线下划
   表示可点）；没名字显「未命名」走淡色。旁边那枚「命名」平时淡着（看得见、不抢导钮的位置）·悬到这一条才提足。
   点了就地换输入框（共用 `.inl`）。 */

/** 章号小标签（`第1章`）。 */
export const titleKey = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs-meta-sm)',
            letterSpacing: '.06em',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
        },
    },
});

/** 章节名本体（没名字时加 `empty` 走淡色·仍是原文那一枚节点：就地框要原地换、收框要换回来）。 */
export const titleText = style({
    '@layer': {
        [componentsLayer]: {
            color: 'var(--ink)',
            fontWeight: '600',
            fontSize: 'var(--fs-syn-sm)',
            maxWidth: '340px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            borderBottom: '1px dashed var(--line2)',
            selectors: {
                '&.empty': { color: 'var(--ink3)', fontWeight: '400', fontStyle: 'normal' },
            },
        },
    },
});

/** 那枚「命名」：平时 0.55 淡·悬到读数条或它自己拿焦点时提足。 */
export const titleBtn = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'none',
            color: 'var(--ink3)',
            font: 'inherit',
            fontSize: 'var(--fs-meta-sm)',
            padding: '1px 5px',
            borderRadius: '4px',
            cursor: 'pointer',
            opacity: '0.55',
            whiteSpace: 'nowrap',
            selectors: {
                '&:hover': { color: 'var(--accent)', background: 'var(--wash)' },
                '&:focus-visible': { opacity: '1' },
            },
        },
    },
});
globalStyle(`${layerStrip}:hover ${titleBtn}`, { '@layer': { [componentsLayer]: { opacity: '1' } } });

/** 分隔竖线（左侧读数与右侧动作之间）。 */
export const titleSep = style({
    '@layer': {
        [componentsLayer]: { width: '1px', height: '14px', background: 'var(--line)', margin: '0 2px' },
    },
});

/** 就地框在正文条里：宽度给足（章节名可以长一点），别把整条抻高。 */
globalStyle(`${layerStrip} .inl`, {
    '@layer': { [componentsLayer]: { height: '24px', width: '260px', fontSize: 'var(--fs-syn-sm)' } },
});

/* ===================== 正文屏的段落行（旧 `.pv-row` 那一族） =====================
   这一族本来散在 `legacy-review-faces`／`desk`／`ink-desk` 三份过渡件里·还跟 `.bitem` 混在同一组
   组合选择器里（`.bitem, .pv-row` 那六条）·本刀只换 `.pv-*`·那六条里的 `.bitem` 侧仍写字面量·
   等 `.bitem` 那一刀再收成两个符号。
   简写顺序照旧保留（`border:0` 在前、`border-bottom` 在后）——上一刀实测过：effective 不认简写展开·
   写反了观感会变。 */

/** 一段＝一行（旧 `.pv-row`）。 */
export const paraRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: '76px minmax(0,1fr) 90px',
            gap: '8px',
            alignItems: 'start',
            padding: '12px 16px',
            borderBottom: '1px solid var(--line)',
            cursor: 'pointer',
            selectors: {
                // 旧版这一条是**无条件**悬停底色（不是 `:hover:not(.sel)`）：写成带条件的会漏掉
                // 「选中行悬停」那一档·与旧版观感不一致。
                '&:hover': { backgroundColor: 'var(--wash)' },
                '&.jump': { animation: 'jumpmark 1.5s ease-out 1' },
            },
            '@media': {
                // 旧版把时长压到 0.01s 是在 `prefers-reduced-motion: reduce` 里（只在系统要求减少动态时）。
                // 我一开始照 effective 的读数把它当成无条件声明搬进来·导致跳转高亮动画**永远不播放**
                //（负责人 2026-12-05 真机指出：从剧情面点正文段跳过来·高亮动画没动）。
                '(prefers-reduced-motion: reduce)': { animationDuration: '0.01s' },
            },
        },
    },
});
// 选中行：纸墨层最后把底色改成透明＋一条渐变（叠完的生效值·不是 `var(--accent-soft)`）。
globalStyle(`${paraRow}.sel`, {
    '@layer': {
        [componentsLayer]: {
            boxShadow: 'inset 4px 0 0 var(--seal)',
            backgroundColor: 'transparent',
            backgroundImage: 'linear-gradient(90deg,var(--seal-mark) 0%,rgba(184,64,44,.05) 38%,transparent 62%)',
        },
    },
});
// 待复核行：换一层暖底。
globalStyle(`${paraRow}.stale`, { '@layer': { [componentsLayer]: { background: 'rgba(176,134,52,.055)' } } });

/** 左侧栏位（旧 `.pv-gut`）。 */
export const gutter = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            gap: '2px',
            paddingTop: '2px',
        },
    },
});

/** 段号（旧 `.pv-no`）。 */
export const paraNo = style({
    '@layer': { [componentsLayer]: { fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--ink3)' } },
});

/** 处理状态小字（旧 `.pv-st`）。 */
export const status = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'none',
            color: 'var(--warn)',
            fontSize: '11px',
            padding: '0',
            borderRadius: '0',
            whiteSpace: 'nowrap',
            display: 'inline-block',
            lineHeight: '1.5',
            letterSpacing: '.03em',
            selectors: {
                '&.ok': { color: 'var(--ok)' },
                '&.proc': { color: 'var(--info)' },
                '&.no': { color: 'var(--todo)' },
                '&.stale': {
                    color: 'var(--ink3)',
                    textDecoration: 'line-through dotted var(--warn) 1px',
                    textUnderlineOffset: '3px',
                },
            },
        },
    },
});

/** 「接受」钮（旧 `.pv-acc`）。 */
export const accept = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'none',
            color: 'var(--ink3)',
            fontSize: '11px',
            padding: '0',
            borderRadius: '0',
            cursor: 'pointer',
            letterSpacing: '.03em',
            borderBottom: '1px dashed var(--line2)',
            lineHeight: '1.5',
            whiteSpace: 'nowrap',
            opacity: '.66',
            selectors: {
                '&:hover': { color: 'var(--accent)', borderBottomColor: 'var(--accent)' },
                '&.on': { color: 'var(--ink3)' },
                '&.on:hover': { color: 'var(--warn)', borderBottomColor: 'var(--warn)' },
                '&.no': { color: 'var(--todo)' },
            },
        },
    },
});

/** 段号旁那个小标记钮（旧 `.pv-bt`）。 */
export const tagBtn = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'none',
            color: 'var(--ink3)',
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            padding: '0',
            borderRadius: '0',
            cursor: 'pointer',
            letterSpacing: '.02em',
            borderBottom: '1px dashed var(--line2)',
            lineHeight: '1.5',
            selectors: { '&:hover': { color: 'var(--accent)', borderBottomColor: 'var(--accent)' } },
        },
    },
});

/** 正文文字（旧 `.pv-tx`）。第二个参数 `debugId` 写旧族名不是装饰：出码成 `deskProse_pv-tx__<hash>`·
 *  字号闸门按 `contentSymbols` 里登记的 `pv-tx` 才能重新管到这一条（M5-4 换符号后按字面选择器
 *  已命不到·见 `scripts/ci-arch-font.mts`）。改了 `debugId` 不改清单＝闸门失明。 */
export const text = style(
    {
        '@layer': {
            [componentsLayer]: {
                margin: '0',
                fontSize: 'var(--fs-body)',
                lineHeight: '1.85',
                color: 'var(--ink)',
                whiteSpace: 'pre-wrap',
                textWrap: 'pretty',
            },
        },
    },
    'pv-tx'
);

/** 第一行与第二行（旧 `.pv-l1`／`.pv-l2`）。 */
export const line1 = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: '6px',
            width: '100%',
            lineHeight: '1.45',
        },
    },
});
export const line2 = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: '6px',
            width: '100%',
            lineHeight: '1.45',
        },
    },
});

/** 右侧动作排（旧 `.pv-acts`）。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'flex-end',
            gap: '4px',
            flexDirection: 'column',
        },
    },
});

/** 「批注」钮（旧 `.pv-nt-btn`）。 */
export const noteBtn = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            border: '0',
            background: 'none',
            color: 'var(--warn)',
            fontSize: '11px',
            padding: '0',
            borderRadius: '0',
            cursor: 'pointer',
            letterSpacing: '.03em',
            borderBottom: '1px dashed var(--line-warn)',
            lineHeight: '1.5',
            whiteSpace: 'nowrap',
            selectors: { '&:hover': { color: 'var(--seal)', borderBottomColor: 'var(--seal-line)' } },
        },
    },
});

/** 编辑钮（旧 `.pv-edit`）。注：它在旧版里**没有**「悬停才浮现」这条直接规则·
 *  产物里只有 `.pv-acts .pv-edit{opacity:1}`·所以默认就是可见的（我一开始按直觉写成 opacity:0·错的）。 */
export const editBtn = style({
    '@layer': { [componentsLayer]: { opacity: '1' } },
});
globalStyle(`${paraRow}:hover ${editBtn}, ${paraRow}.sel ${editBtn}`, {
    '@layer': { [componentsLayer]: { color: 'var(--accent)', borderBottomColor: 'var(--accent)' } },
});
// 旧 `.pv-acts .pv-acc{flex:none}`：右侧动作排里的接受钮不跟着挤。
globalStyle(`${acts} ${accept}`, { '@layer': { [componentsLayer]: { flex: 'none' } } });
globalStyle(`${paraRow}:hover ${accept}, ${paraRow}.sel ${accept}`, {
    '@layer': { [componentsLayer]: { opacity: '1' } },
});
