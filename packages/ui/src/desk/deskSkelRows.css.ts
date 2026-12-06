/** 骨架评审台的「详情容器与逐拍列表」（`components` 层）——从 `desk/deskSkel.css.ts` 按界面族拆出
 *  （M5-4 换符号·第四批：一件一屏族，别把行数堆过软上限 400）。
 *
 *  按生效值写：`legacy-skel-fine-print` 在 `legacy-unmigrated` 层里排在 `legacy-skel-review` 后面，它改过的那几个
 *  字号才是最终值——详情标题 19px（不是 15px）、统计 11.5px、「你选的」11px、逐拍序号 11px、拍字面 14px、
 *  梗概 12.5px／1.85、无逐拍提示 12.5px、「已落成 N 拍」12px。
 *
 *  什么没换：共用类 `.act`／`.met`／`.pk`（面板与列表通用的动作与读数类）、状态短名 `none`／`on`；
 *  `[data-sbbeat]`／`[data-fillid]`／`[data-jb]` 这类属性选择器不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 候选号那一枚小销（旧 `.oid`）。 */
export const idChip = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-block',
            minWidth: '22px',
            textAlign: 'center',
            padding: '0 5px',
            borderRadius: '4px',
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            fontStyle: 'normal',
            letterSpacing: '.04em',
            background: 'var(--ink3)',
            color: 'var(--on)',
        },
    },
});

/** 详情里的小张力图（旧 `.spark`）。 */
export const sparkBars = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'flex-end',
            gap: '2px',
            height: '16px',
            minWidth: '0',
            overflow: 'hidden',
            width: '100%',
        },
    },
    selectors: { '&.none': { height: '16px' } },
});
globalStyle(`${sparkBars} > i`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 0',
            maxWidth: '7px',
            height: 'var(--h,20%)',
            minHeight: '2px',
            background: 'var(--ink3)',
            opacity: '.45',
            borderRadius: '1px',
        },
    },
});

/** 详情那一栏（旧 `.sbk2-d`）：宽屏靠左栏一条竖线分隔，≤840px 改成上方一条横线。 */
export const detail = style({
    '@layer': {
        [componentsLayer]: { minWidth: '0', borderLeft: '1px solid var(--line)', paddingLeft: '18px' },
    },
    '@media': {
        '(max-width: 840px)': {
            borderLeft: '0',
            paddingLeft: '0',
            borderTop: '1px solid var(--line)',
            paddingTop: '13px',
        },
    },
});

/** 详情抬头（旧 `.sbk2-dh`：候选号＋标题＋统计＋「你选的」）。 */
export const detailHead = style({
    '@layer': { [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
});
globalStyle(`${detailHead} > h4`, {
    '@layer': {
        [componentsLayer]: {
            margin: '0',
            fontFamily: 'var(--serif)',
            fontSize: '19px',
            fontWeight: '600',
            letterSpacing: '.02em',
            color: 'var(--ink)',
        },
    },
});
globalStyle(`${detailHead} .met`, {
    '@layer': { [componentsLayer]: { fontSize: '11.5px', color: 'var(--ink3)', fontFamily: 'var(--mono)' } },
});
globalStyle(`${detailHead} .pk`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontSize: '11px',
            color: 'var(--ok)',
            border: '1px solid var(--ok)',
            borderRadius: '99px',
            padding: '0 7px',
        },
    },
});
globalStyle(`${detailHead} .${idChip}`, { '@layer': { [componentsLayer]: { background: 'var(--seal)' } } });

/** 逐拍列表（旧 `.sbk2-beats`）。 */
export const beats = style({
    '@layer': {
        [componentsLayer]: { listStyle: 'none', margin: '11px 0 0', padding: '0', borderTop: '1px solid var(--line)' },
    },
});
globalStyle(`${beats} > li`, {
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: '46px minmax(0,1fr) auto',
            gap: '10px',
            padding: '8px 0',
            borderBottom: '1px solid var(--line)',
            alignItems: 'start',
            cursor: 'pointer',
        },
    },
});
globalStyle(`${beats} > li > b`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            color: 'var(--ink3)',
            fontWeight: '400',
            paddingTop: '3px',
        },
    },
});
globalStyle(`${beats} .bt`, {
    '@layer': { [componentsLayer]: { display: 'block', fontSize: '14px', color: 'var(--ink)', lineHeight: '1.6' } },
});
globalStyle(`${beats} .bs`, {
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            fontSize: '12.5px',
            color: 'var(--ink2)',
            lineHeight: '1.85',
            marginTop: '2px',
        },
    },
});

/** 「只给了立论、没给逐拍」的提示（旧 `.sbk2-nobeat`）。 */
export const noBeat = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '11px',
            padding: '9px 11px',
            border: '1px dashed var(--line2)',
            borderRadius: '8px',
            fontSize: '12.5px',
            lineHeight: '1.7',
            color: 'var(--ink3)',
        },
    },
});

/** 动作行（旧 `.sbk2-acts`）与「已落成 N 拍」那句（旧 `.sbk2-done`）。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '8px',
            justifyContent: 'flex-end',
            marginTop: '14px',
            flexWrap: 'wrap',
        },
    },
});
export const doneNote = style({
    '@layer': { [componentsLayer]: { fontSize: '12px', color: 'var(--ok)', alignSelf: 'center', marginRight: 'auto' } },
});

/** 选型确认那一块（旧 `.sbk2-confirm`）。 */
export const confirm = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '14px',
            padding: '11px 13px',
            border: '1px solid var(--seal)',
            borderRadius: '9px',
            background: 'rgba(184,64,44,.06)',
        },
    },
});
globalStyle(`${confirm} > b`, {
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            fontFamily: 'var(--serif)',
            fontSize: '14px',
            color: 'var(--ink)',
            letterSpacing: '.02em',
        },
    },
});
globalStyle(`${confirm} > span`, {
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
globalStyle(`${confirm} > div`, {
    '@layer': { [componentsLayer]: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '10px' } },
});

// 「去剧情面」那一钮（旧 `.sbk2-jl`）不搬：过渡件里搜不到它的任何规则（全靠继承）·没样式可换→
// 类名保持字面量（见 `desk/deskSkelView.ts`）。

/** 拍行上的张力读数（旧 `.tq`）：旧版生效的是「一条 34px 墨轨」那一组·**没有 `gap`、也没有
 *  `padding-top`**（真源是下面 `${beats} .${tensionDots}` 那条把内边距清掉的规则·旧版实测
 *  `padding-top:0`）。带上 `padding-top:8px` 后轨道变 34×8、`>i` 的 `height:100%` 在 `overflow:hidden`
 *  下算出内容高 0 → 只剩灰轨、朱红填充画不出来（负责人 2026-12-05 指出）。 */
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
// 逐拍行里的张力墨轨（旧 `.sbk2-beats .tq`）与「这一拍没给张力」那一档（旧 `.sbk2-beats .tq.none`：
// 画成一条短横而不是空轨）。
globalStyle(`${beats} .${tensionDots}`, { '@layer': { [componentsLayer]: { padding: '0', marginTop: '9px' } } });
globalStyle(`${beats} .${tensionDots}.none`, {
    '@layer': {
        [componentsLayer]: {
            width: 'auto',
            height: 'auto',
            background: 'none',
            color: 'var(--ink3)',
            fontSize: '10px',
            letterSpacing: '.06em',
        },
    },
});
// 评审台自己的宽度自适应（旧版那一整段 `@container`·断点不看视口而看评审台有多宽：右边常驻 420px
// 的批注栏·1440 窗口里正文区只剩 ~960）：详情栏在 ≤660px 时把左竖线改成上横线。
globalStyle(detail, {
    '@container': {
        '(max-width: 660px)': {
            borderLeft: '0',
            paddingLeft: '0',
            borderTop: '1px solid var(--line)',
            paddingTop: '13px',
        },
    },
});

/** 面头那一枚状态徽标（旧 `.sbk2-badge`：已落成／待形成／没候选）。`warn`／`ok` 是状态短名·保持字面量。
 *  按生效值写：`legacy-skel-table` 给 10.5px／`1px 9px`·`legacy-skel-fine-print` 在后头压成 11.5px／`2px 10px`。 */
export const badge = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontSize: '11.5px',
            lineHeight: '1.7',
            padding: '2px 10px',
            borderRadius: '999px',
            letterSpacing: '.04em',
            whiteSpace: 'nowrap',
            color: '#fff',
        },
    },
});
globalStyle(`${badge}.warn`, { '@layer': { [componentsLayer]: { background: 'var(--warn)' } } });
globalStyle(`${badge}.ok`, { '@layer': { [componentsLayer]: { background: 'var(--ok)' } } });

/** 「这一章已按选定骨架落成逐拍」那条说明（旧 `.sbk2-ro`·生效字号 12.5px·不是早期的 11px）。 */
export const readOut = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '10px',
            padding: '8px 11px',
            borderLeft: '3px solid var(--ok)',
            borderRadius: '0 6px 6px 0',
            background: 'rgba(63,122,85,.07)',
            fontSize: '12.5px',
            lineHeight: '1.75',
            color: 'var(--ink2)',
        },
    },
});
