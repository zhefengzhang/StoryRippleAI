/** 世界观屏（`components` 层）——M5-4 换符号的第四屏。
 *
 *  ## 迁的是什么
 *  前身是 `styles/graph.css.ts` 尾部那 18 条（那一件是「故事图谱屏」的过渡件，世界观两族当年顺手寄在它里面）：
 *  屏顶工具条（`.lf-bar`）、结构化档就地铺开的容器（`.panel-fact`／`.lf-fact-host`／`.lf-fact` 与它的
 *  档头／小节／正文）、新建世界观弹窗（`.ne-*`）。
 *
 *  ## 三处口径
 *  1. **去掉 `body:not([data-win='desk']):not([data-win='read'])` 前缀**：原注释解释过，加前缀是为了压过
 *     `legacy-2` 的 `body:not([data-win="desk"]) .panel{padding:0}`（特异性比单纯一个类高）。本件在
 *     `components` 层，按 CSS 规则天然压过任何具名层里的 `legacy-unmigrated` → 前缀不再需要（与偏好屏同一处理）。
 *  2. **拆开与图谱屏共用的那条**：原文是 `.lf-fact-host .md p:has(.ops), .gv-detail .md p:has(.ops)` 一条两屏，
 *     这里只接走世界观这一半，图谱那一半（`.gv-detail`）留在过渡件里，等图谱屏那一刀再迁。
 *  3. **`.md` 与 `.ops`／`.act`／`.panel`／`.cols`／`.empty` 保持字面量**：档面排版族留在原位（M5-4 的 markdown
 *     裁定），动作与布局短名全平台共用。
 *
 *  限制：取值仍写 `var(--x)`，换成 `tokens.*` 符号是 M5-5 的事。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 结构化档那一格的面板（旧 `.panel.panel-fact`）：跨满整行，内边距自己定。 */
export const factPanel = style({
    '@layer': {
        [componentsLayer]: { gridColumn: '1 / -1', padding: 'var(--s4) var(--s5) var(--s5)' },
    },
});

/** 档面宿主（旧 `.lf-fact-host`）：`min-width:0` 让它能收缩到比内容窄，不把右栏挤成一条竖字。 */
export const factHost = style({
    '@layer': { [componentsLayer]: { minWidth: '0' } },
});

/** 档面本体（旧 `.md.lf-fact`）：排版仍走 `.md` 那一族，这里只去掉它自己的内边距与滚动。 */
export const factDoc = style({});

/** 屏顶工具条（旧 `.lf-bar`）：右侧一枚「新建世界观」。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 'var(--s2)',
            padding: '0 0 var(--s3)',
            borderBottom: '1px solid var(--line)',
            marginBottom: 'var(--s3)',
        },
    },
});

// ── 档面内部（`.md` 保持字面量·带后代的耦合走 globalStyle＋符号插值）──

globalStyle(`${factHost} .md`, {
    '@layer': { [componentsLayer]: { padding: '0', overflow: 'visible', fontSize: 'var(--fs2)' } },
});

/** 档头：名字大一号 + 一行别名（与下面的条目拉开层次）。 */
globalStyle(`${factHost} .md > h2`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs4)',
            fontWeight: '600',
            letterSpacing: '0.01em',
            margin: '0 0 var(--s2)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--s2)',
            flexWrap: 'wrap',
        },
    },
});

/** 小节标题（事实／未定／语言腔调…）。
 *  ⚠ 只保留旧版里**真正生效**的三个属性。旧产物里这条是 `.lf-fact-host .md > h3`（0,2,0），
 *  被壳的 `body:not([data-win=desk]):not([data-win=read]) .panel h3`（0,3,1）压住，
 *  所以它的 `margin`／`font-size`／`font-weight`／`letter-spacing`／`color` 从来没落到档面上
 *  （小节标题实际用的是壳那一套：小字、间距展开、带下边框）。本件在 `components` 层会天然压过那条，
 *  照搬旧声明会让每个标题多出 16px 上边距（实测每个 h3 多 8px、整屏累出 +32px 位移）→ 按生效值只留三个。 */
globalStyle(`${factHost} .md > h3`, {
    '@layer': { [componentsLayer]: { display: 'flex', alignItems: 'center', gap: 'var(--s2)' } },
});
globalStyle(`${factHost} .md > h3 .ops`, { '@layer': { [componentsLayer]: { marginLeft: 'auto' } } });
globalStyle(`${factHost} .md > p`, { '@layer': { [componentsLayer]: { maxWidth: '92ch', lineHeight: '1.8' } } });

/** 未定那一行：斜体问句（带一条左侧虚线，跟事实条区分开）。 */
globalStyle(`${factHost} .md p:has(.ops)`, {
    '@layer': { [componentsLayer]: { padding: '5px 0 5px 10px', borderLeft: '2px dashed var(--line2)' } },
});

// ── 新建世界观弹窗 ──

export const dialogMask = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            inset: '0',
            zIndex: '70',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--shade)',
        },
    },
});

export const dialogBox = style({
    '@layer': {
        [componentsLayer]: {
            width: 'min(560px, 92vw)',
            maxHeight: '86vh',
            overflow: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--s3)',
            padding: 'var(--s4) var(--s5)',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r3)',
            background: 'var(--layer)',
            boxShadow: '0 18px 48px var(--shade)',
        },
    },
});

export const dialogHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--s2)',
            fontSize: 'var(--fs4)',
            fontWeight: '600',
            color: 'var(--ink)',
        },
    },
});

export const dialogRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
        },
    },
});

export const dialogError = style({
    '@layer': {
        [componentsLayer]: {
            padding: '6px 10px',
            borderLeft: '3px solid var(--seal)',
            background: 'var(--accent-soft)',
            borderRadius: 'var(--r1)',
            fontSize: 'var(--fs2)',
            color: 'var(--ink)',
        },
    },
});

export const dialogFoot = style({
    '@layer': { [componentsLayer]: { display: 'flex', justifyContent: 'flex-end', gap: 'var(--s2)' } },
});

globalStyle(`${dialogHead} .act`, { '@layer': { [componentsLayer]: { marginLeft: 'auto' } } });
globalStyle(`${dialogRow} input,${dialogRow} textarea,${dialogRow} select`, {
    '@layer': {
        [componentsLayer]: {
            background: 'var(--layer3)',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r1)',
            color: 'var(--ink)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            lineHeight: '1.7',
            padding: '7px 10px',
            resize: 'vertical',
        },
    },
});
globalStyle(`${dialogRow} input:focus,${dialogRow} textarea:focus,${dialogRow} select:focus`, {
    '@layer': { [componentsLayer]: { borderColor: 'var(--accent)', outline: 'none' } },
});
