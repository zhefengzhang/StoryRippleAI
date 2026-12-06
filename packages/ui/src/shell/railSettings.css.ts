/** 右栏设置钮与「交给哪条会话」面板（`components` 层）——M5-4 换符号：旧 `.ar-set*` 一族 30 条。
 *
 *  ## 这一族为什么可以整体搬
 *  它出自 `styles/railSettings.css.ts`，而那件的头注写明「新规则·不进逐字节移植件」——这些规则本来就是
 *  新平台自己写的，只是 M5 机械搬迁时统一挂到了 `legacy-unmigrated` 层。所以**没有别的层在压它们**·
 *  整族进 `components` 层不改变任何胜负（与 `.bi-acts`／`.bi-ai` 那种靠特异性互压的闭环不同）。
 *  原件里剩下的 `#ar-chat .ch-empty`、`.ar-quotes`、`#airail` 属别的族·仍留原处。
 *
 *  ## 产出者与查询点
 *  产出者只有 `shell/railSettings.ts` 一处。代码里对这块的定位与「点外面收」全走 **id**
 *  （`#ar-set`／`#ar-setpop`·见 `toggle()` 里的 `closest`）·id 按口径不换·所以换 class 不会让监听断掉。
 *
 *  ## 什么没换
 *  状态短名 `on`／`cur`／`bound`／`arch`／`pick`／`bad`／`sessions` 按口径保持字面量（它们是状态或分区标记）。
 *  元素尾段 `b`／`svg`／`span` 跟在符号后走 `globalStyle`。`::-webkit-scrollbar` 那三条按伪元素写。
 *  面板封顶 `392×560` 的尺寸口径见 `railSettings.ts` 头注。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 栏头那枚设置钮（旧 `.ar-set`·DOM 上是 `#ar-set`）。 */
export const setBtn = style({
    '@layer': {
        [componentsLayer]: {
            flex: '0 0 auto',
            width: '26px',
            height: '24px',
            display: 'grid',
            placeItems: 'center',
            padding: '0',
            cursor: 'pointer',
            border: '1px solid transparent',
            borderRadius: '6px',
            background: 'transparent',
            color: 'var(--ink3)',
            selectors: {
                '&:hover': { color: 'var(--ink)', borderColor: 'var(--line2)', background: 'var(--layer3)' },
                '&.on': { color: 'var(--accent)', borderColor: 'var(--accent)', background: 'var(--accent-soft)' },
            },
        },
    },
});
globalStyle(`${setBtn} svg`, {
    '@layer': { [componentsLayer]: { width: '14px', height: '14px', display: 'block' } },
});

/** 弹出面板（旧 `.ar-setpop`·DOM 上是 `#ar-setpop`）。 */
export const setPop = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            top: 'calc(var(--topbar-h) + 46px)',
            right: '12px',
            zIndex: '40',
            width: 'min(392px, calc(100vw - 220px))',
            maxHeight: 'min(560px, calc(100vh - var(--topbar-h) - 56px))',
            overflow: 'auto',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r3)',
            background: 'var(--layer2)',
            boxShadow: '0 12px 30px var(--shade)',
            padding: '12px 12px 10px',
        },
    },
});

/** 顶部一行：标题居左、两枚钮贴着右缘。 */
export const setTop = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            paddingBottom: '10px',
            borderBottom: '1px solid var(--line)',
        },
    },
});
export const setHead = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 auto',
            minWidth: '0',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '0.1em',
        },
    },
});

/** 上一次上报的说词：成则淡、没成则上颜色与左标。 */
export const setNote = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            lineHeight: '1.5',
            color: 'var(--ink3)',
            padding: '7px 0 0',
            selectors: {
                '&.bad': { color: 'var(--warn)', borderLeft: '2px solid var(--warn)', paddingLeft: '8px' },
            },
        },
    },
});

/** 一个分区（工作区选择器／会话列表各一块·`sessions` 那一块单独内滚）。 */
export const setGroup = style({ '@layer': { [componentsLayer]: { marginTop: '10px' } } });
export const setGroupHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'var(--sans)',
            fontSize: '10px',
            color: 'var(--ink3)',
            fontWeight: '600',
            letterSpacing: '0.12em',
            padding: '0 2px 4px',
            borderBottom: '1px solid var(--line)',
        },
    },
});
export const setGroupBody = style({ '@layer': { [componentsLayer]: { padding: '3px 0 0' } } });

// 会话那一串单独滚动：工作区选择器不能被顶出窗口（换区要点得到）。
// 底下留一道发丝线＋一点内边，半行被切时看着像「还能往下滚」，不像断在那儿。
// 滞条三条先例：Chrome 158 实测要把全局那条 `*{scrollbar-width:none}` 摸回来（`scrollbar-width: auto`）·
// 写 `thin` 会被换成自家细条（占 10px、圆角不生效）。
globalStyle(`${setGroup}.sessions ${setGroupBody}`, {
    '@layer': {
        [componentsLayer]: {
            maxHeight: '252px',
            overflow: 'auto',
            padding: '0 3px 6px 0',
            borderBottom: '1px solid var(--line)',
        },
    },
});
globalStyle(`${setGroup}.sessions ${setGroupBody}::-webkit-scrollbar`, {
    '@layer': { [componentsLayer]: { width: '8px' } },
});
globalStyle(`${setGroup}.sessions ${setGroupBody}::-webkit-scrollbar-thumb`, {
    '@layer': { [componentsLayer]: { background: 'var(--line2)', borderRadius: '99px' } },
});

/** 一行（一个区／一条会话）。 */
export const setRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            padding: '6px 8px 6px 6px',
            borderRadius: 'var(--r2)',
            borderLeft: '2px solid transparent',
            cursor: 'pointer',
            selectors: {
                '&:hover': { background: 'var(--layer3)' },
                // 选中那一区：左侧一道朱印竖标＋朱印淡底（不靠「已选」两个字讲话）。
                '&.cur': { background: 'var(--accent-soft)', borderLeftColor: 'var(--seal)' },
                // 已经绑上的那一条不抢朱印：走墨底＋绿竖标。
                '&.bound': { background: 'var(--wash2)', borderLeftColor: 'var(--ok)' },
            },
        },
    },
});
globalStyle(`${setRow} b`, {
    '@layer': {
        [componentsLayer]: {
            flex: '0 1 auto',
            fontWeight: '400',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
            minWidth: '0',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
        },
    },
});
globalStyle(`${setRow}.bound b`, { '@layer': { [componentsLayer]: { color: 'var(--ink)' } } });
globalStyle(`${setRow}.cur b`, { '@layer': { [componentsLayer]: { color: 'var(--ink)' } } });
globalStyle(`${setRow}.arch b`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink3)', textDecoration: 'line-through' } },
});

/** 分工标签（剧情总监／作家这一类）走小牌，不与会话标题同重量。 */
export const roleTag = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontStyle: 'normal',
            fontFamily: 'var(--sans)',
            fontSize: '10px',
            lineHeight: '16px',
            padding: '0 6px',
            borderRadius: '4px',
            border: '1px solid var(--line2)',
            color: 'var(--ink3)',
        },
    },
});

/** 条数胶囊：选择器与会话表头都用它·数字上齐线。 */
export const countPill = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontFamily: 'var(--sans)',
            fontSize: '10px',
            lineHeight: '15px',
            padding: '0 6px',
            borderRadius: '99px',
            background: 'var(--layer3)',
            color: 'var(--ink3)',
            fontVariantNumeric: 'tabular-nums',
        },
    },
});

/** 会话 id 那一格与「当前」标记（旧 `.ar-set-sid`／`.ar-set-cur`）。 */
export const sidTag = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            marginLeft: 'auto',
            fontFamily: 'var(--sans)',
            fontSize: '10px',
            padding: '1px 7px',
            borderRadius: '99px',
            border: '1px dashed var(--line2)',
            color: 'var(--ink3)',
        },
    },
});
export const curTag = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            marginLeft: 'auto',
            fontFamily: 'var(--sans)',
            fontSize: '10px',
            padding: '1px 7px',
            borderRadius: '99px',
            border: '1px solid var(--ok)',
            color: 'var(--ok)',
            selectors: {
                '&.pick': { borderColor: 'var(--seal)', color: 'var(--seal)', background: 'var(--accent-soft)' },
            },
        },
    },
});

/** 空态那一格。 */
export const emptyBox = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            lineHeight: '1.6',
            padding: '8px 9px',
            marginTop: '4px',
            border: '1px dashed var(--line2)',
            borderRadius: 'var(--r2)',
        },
    },
});

/** 两枚钮一套轻重：「刷新工作区会话」是朱印胶囊（选中那一区的主动作），
 *  「获取工作区」是发丝描边的次动作（只换区名单·不动会话）。等的时候只换颜与虚线边，不动尺寸。 */
export const ghostBtn = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            lineHeight: '1',
            letterSpacing: '0.03em',
            padding: '6px 10px',
            borderRadius: '99px',
            border: '1px solid var(--line2)',
            background: 'transparent',
            color: 'var(--ink3)',
            cursor: 'pointer',
            selectors: {
                '&:hover': { borderColor: 'var(--ink3)', color: 'var(--ink)', background: 'var(--layer3)' },
                '&:disabled': {
                    borderColor: 'var(--line)',
                    borderStyle: 'dashed',
                    color: 'var(--ink3)',
                    cursor: 'progress',
                },
            },
        },
    },
});
export const scanBtn = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            lineHeight: '1',
            letterSpacing: '0.03em',
            padding: '6px 12px',
            borderRadius: '99px',
            border: '1px solid var(--seal)',
            background: 'var(--accent-soft)',
            color: 'var(--seal)',
            cursor: 'pointer',
            selectors: {
                '&:hover': { background: 'var(--seal)', color: 'var(--on)' },
                '&:disabled': {
                    borderColor: 'var(--line)',
                    borderStyle: 'dashed',
                    background: 'transparent',
                    color: 'var(--ink3)',
                    cursor: 'progress',
                },
            },
        },
    },
});
