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
