/** 资产窗的卡面与列表（`components` 层）——M5-4 换符号的第二屏。
 *
 *  ## 迁的是什么
 *  `.acard` 一族（卡面）与 `.vgrid`／`.vrow`／`.vwrap`（虚拟画布的网格与行）：规则原本散在两份过渡件里
 *  ——`shell-vlist.css.ts`（旧外壳的虚拟列表段）给基础值，`legacy-panels.css.ts` 用
 *  `body:not([data-win="desk"]):not([data-win="read"]) .acard`（特异性 0,3,1）把卡面改成「去框线、去圆角、
 *  一层很淡的纸渍」，再用 `body[data-win="assets"] .acard` 把 `min-height` 收回 0、把卡底路径行 `.m` 隐藏。
 *  这里按**实际生效值**合成一份（照 M4 那几屏的口径：不照抄文件里写的字）。
 *
 *  ## 什么没换
 *  - `.ops`／`.act`／`.chip`／`.dan`：全平台共用的动作与状态类，换成本屏哈希会拆散共用口径（v3 §3.11）。
 *  - `.scroll`：列表视图的滚动容器是多屏共用的（`prose`／`plot` 也用），留在过渡件里。
 *  - `#acard`／`#acmeta`／`#acbody` 这些 id：JS 按 id 找节点，不换。
 *  - `.spacer`：只用来占高度，没有样式规则（保留类名当标记）。
 *
 *  限制：这一屏的取值仍写 `var(--x)`（跟过渡件同一套令牌），不在这一轮改成 `tokens.*` 符号——
 *  换类名与换令牌不混在一批。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 卡片网格的容器（旧 `.vwrap`）。 */
export const wrap = style({
    '@layer': {
        [componentsLayer]: {
            overflow: 'auto',
            flex: '1',
            minHeight: '0',
            padding: 'var(--s3) var(--s4)',
            overflowAnchor: 'none',
        },
    },
});

/** 网格本体（旧 `.vgrid`）：列数由 `auto-fill` 定，面板只量一次定住排距。 */
export const grid = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill,minmax(268px,1fr))',
            gap: 'var(--s3)',
            alignItems: 'start',
        },
    },
});

/** 一张卡（旧 `.acard`＋`body:not(desk):not(read) .acard`＋`body[data-win=assets] .acard` 的生效值）：
 *  留着块状，但没有框线与圆角，靠一层很淡的纸渍站住。 */
export const card = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            borderRadius: '0',
            background: 'var(--wash)',
            padding: '14px 16px',
            cursor: 'pointer',
            position: 'relative',
            minHeight: '0',
            overflow: 'hidden',
        },
    },
    selectors: { '&:hover': { background: 'var(--wash2)' } },
});

// 带后代的耦合走 `globalStyle`＋符号插值：`style()` 的 `selectors` 不收 `& .x`／`&:hover .x`
// 这类写法（出码器报 `Invalid selector`·与阅读屏同一处坑）。
// `.ops`／`.t`／`.s`／`.m` 保持字面类名：`.ops` 是全平台共用的动作类（见文件头「什么没换」）。
globalStyle(`${card} .ops`, {
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            right: '8px',
            top: '8px',
            display: 'flex',
            gap: '4px',
            opacity: '0',
        },
    },
});
globalStyle(`${card}:hover .ops`, { '@layer': { [componentsLayer]: { opacity: '1' } } });
globalStyle(`${card} .t`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs3)',
            color: 'var(--ink)',
            fontWeight: '600',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
        },
    },
});
globalStyle(`${card} .s`, {
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs-syn-sm)', color: 'var(--ink3)', marginTop: '4px' } },
});
// 卡底那行 md 路径不显示（负责人 2026-11-18：界面上不露文件路径），DOM 仍产这一行。
globalStyle(`${card} .m`, { '@layer': { [componentsLayer]: { display: 'none' } } });

/** 列表里一行（旧 `.vrow`）。 */
export const row = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1fr) auto',
            gap: 'var(--s3)',
            height: '34px',
            alignItems: 'center',
            borderBottom: '1px dashed var(--line)',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
            padding: '0 4px',
        },
    },
});

globalStyle(`${row} .nm`, { '@layer': { [componentsLayer]: { color: 'var(--ink)' } } });
globalStyle(`${row} .ops`, { '@layer': { [componentsLayer]: { opacity: '0' } } });
globalStyle(`${row}:hover .ops`, { '@layer': { [componentsLayer]: { opacity: '1' } } });

/* 资产面读数胶囊（`#agridinfo`）的字号：旧层里它与 `.keys` 写在同一条·而 `.pill` 已换符号进了
   `components` 层——**层序高于特异性**·旧层里那条 `#agridinfo {font-size:12px}`（id·特异性最高）
   反而比不过新层的 `.pill {font-size:var(--fs1)}`·胶囊从 12px 变成 11px、srcbar 矮 2px、
   资产三屏整块上移（实测差 1.287%～1.504%）。所以这一条得跟 `.pill` 同层重写一遍。
   `.keys` 那三条不在资产面·仍留在 `legacy-skel-fine-print.css.ts`。 */
globalStyle('#agridinfo', { '@layer': { [componentsLayer]: { fontSize: '12px' } } });

/* ===================== 卡头读数那一族（旧 `#acmeta .am-*`）=====================
   M5-4 换符号：16 条全在 `styles/assetsCard.css.ts` 一处、挂点只在 `assets/assetCardMeta.ts`·
   闭环干净·所以直接并入本件（同一功能域·不另开件）。
   `#acmeta` 是 id·按口径不换·只换 `.am-*` 段；`data-area='已入文'／'待入文'／'候选'` 是属性宿主·
   那六条只换类名段、属性部分原样保留。状态短名 `clip`／`none` 不换。 */

/** 库名（旧 `.am-lib`）。 */
/** 列表视图下 `#alist` 那一栏（旧 `.scroll`）：卡片视图用上面的 `wrap`·列表视图用这一条·
 *  产出者只有 `assets/assetsPanel.ts`（两处按视图切）。
 *  旧侧在 `styles/shell-sess-mgr.css.ts` 里、没有别的层压它·原样搬。 */
export const listScroll = style({
    '@layer': { [componentsLayer]: { overflow: 'auto', flex: '1', minHeight: '0' } },
});

export const amLib = style({ '@layer': { [componentsLayer]: { color: 'var(--ink)' } } });
/** 库／区之间那道斜杠（旧 `.am-slash`）。 */
export const amSlash = style({ '@layer': { [componentsLayer]: { color: 'var(--line2)', margin: '0 -2px' } } });
/** 区名／来源（旧 `.am-area`）。 */
export const amArea = style({ '@layer': { [componentsLayer]: { color: 'var(--ink2)' } } });
/** 类别那一枚细标签（旧 `.am-tag`）。 */
export const amTag = style({
    '@layer': {
        [componentsLayer]: {
            padding: '0 7px',
            border: '1px solid var(--line2)',
            borderRadius: '3px',
            fontSize: 'var(--fs1)',
            lineHeight: '17px',
            color: 'var(--ink2)',
            whiteSpace: 'nowrap',
        },
    },
});
/** 「标签：值」那一格（旧 `.am-kv` 及其中 `i`／`b`）。 */
export const amKv = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: '5px',
            whiteSpace: 'nowrap',
        },
    },
});
globalStyle(`${amKv} > i`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '0.04em',
        },
    },
});
globalStyle(`${amKv} > b`, { '@layer': { [componentsLayer]: { fontWeight: '400', color: 'var(--ink)' } } });
// 值太长（别名一多）在这一格内省略，整句进悬停提示（旧 `> b.clip`·短名不换）。
globalStyle(`${amKv} > b.clip`, {
    '@layer': { [componentsLayer]: { maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis' } },
});
// 空值：只摆一枚淡色的「未记」（旧 `> b.none`·短名不换）。
globalStyle(`${amKv} > b.none`, { '@layer': { [componentsLayer]: { color: 'var(--ink3)' } } });

/** 准入状态胶囊（旧 `.am-state` 及其中 `b`·与三档属性态）。 */
export const amState = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '1px 9px',
            border: '1px solid var(--line2)',
            borderRadius: '99px',
            fontSize: 'var(--fs1)',
            lineHeight: '17px',
            whiteSpace: 'nowrap',
        },
    },
});
globalStyle(`${amState} > b`, {
    '@layer': { [componentsLayer]: { width: '6px', height: '6px', borderRadius: '50%', background: 'var(--ink3)' } },
});
// 三档属性态只换类名段·`[data-area=…]` 原样留（中文值是不换的宿主）。
for (const [attr, lineVar, wash, dot] of [
    ['已入文', '--line-ok', 'rgba(55, 112, 76, 0.1)', 'var(--ok)'],
    ['待入文', '--line-warn', 'rgba(150, 101, 28, 0.1)', 'var(--warn)'],
    ['候选', '--line-todo', 'rgba(168, 67, 58, 0.09)', 'var(--todo)'],
] as const) {
    globalStyle(`#acmeta ${amState}[data-area='${attr}']`, {
        '@layer': { [componentsLayer]: { borderColor: `var(${lineVar})`, background: wash, color: dot } },
    });
    globalStyle(`#acmeta ${amState}[data-area='${attr}'] > b`, {
        '@layer': { [componentsLayer]: { background: dot } },
    });
}
