/** 台面那条面板栏（`components` 层）——M5-4 换符号：旧 `.dtbar` > `.dseg` > `.dseg-b`、`.dnote`。
 *
 *  ## 按生效值写，不照抄旧声明
 *  这一族原本散在**五份**过渡件里，靠 `legacy-unmigrated` 层内先后叠出最终效果（工具 `tmp/m5/effective.mts`
 *  按装配产物核过）：
 *  - `.dtbar`：`legacy-desk-strip` 给全套（`flex:0 0 auto`、`display:flex`、`border-bottom:1px solid var(--line)`、
 *    `background:var(--layer)`），`desk.css` 在后头补 `row-gap:4px`／`gap:8px`／`padding:5px 14px`，
 *    `ink-paper` 最后把边框改成渐隐墨痕（`border-color:transparent` ＋ `background-image` 那一组）
 *    → 这里取叠完之后的最终值（`border-bottom` 的宽度与线型仍来自前者、颜色被后者改成 transparent）。
 *  - `.dseg-b`：`legacy-review-faces` 给全套（含 `border:0`、`background:transparent`、`font-size:var(--fs2)`），
 *    `desk.css` 在后头补 `padding:3px 12px`／`min-width:46px`，`legacy-skel-table` 又改过一次 → 取最终。
 *  - `.dnote`：`legacy-desk-strip` 给全套，`desk.css` 在后头补 `min-height:22px`／`gap:5px`／`font-size:var(--fs1)`，
 *    再往后的字号覆盖那一段又把它压成 `var(--fs-ui-sm)` → 取**最末生效的那一个**（先错写成 `--fs1`·
 *    实测 desk 三屏差 0.045%～0.074%·差异热图只亮在右上那枚胶囊上）。
 *  跨件同名同属性的先后覆盖都已合入，所以搬进 `components` 层不再依赖层内排后。
 *
 *  ## 什么没换
 *  `.act`／`.ic`（全平台共用的动作钮类·属「共用件」那一刀）——所以旧 `.dtbar .act.ic` 与
 *  `.dtbar .act.ic svg` 这两条**留在过渡件里**，本件不写；状态短名 `on` 与 `[aria-pressed="true"]`
 *  按口径保持字面量（用 `selectors` 引它们）；`#d-curve`／`#d-toread`／`#d-note` 这类 id 不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 这一条 bar 本体（旧 `.dtbar`）。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: {
            flex: '0 0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            rowGap: '4px',
            gap: '8px',
            padding: '5px 14px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--layer)',
            borderColor: 'transparent',
            backgroundImage:
                'linear-gradient(90deg,transparent 0,var(--line) 12%,var(--line2) 50%,var(--line) 88%,transparent 100%)',
            backgroundSize: '100% 1px',
            backgroundPosition: 'bottom',
            backgroundRepeat: 'no-repeat',
        },
    },
});

/** 页签组外壳（旧 `.dseg`）。 */
export const seg = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            border: '1px solid var(--line2)',
            borderRadius: '7px',
            overflow: 'hidden',
            flex: '0 0 auto',
        },
    },
});

/** 单个页签（旧 `.dseg-b`）：选中态按状态短名 `on` 与 `[aria-pressed=true]` 引（不换）。 */
export const segBtn = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: 'var(--fs2)',
            padding: '3px 12px',
            minWidth: '46px',
            cursor: 'pointer',
            selectors: {
                // 相邻页签之间的分隔线（旧 `.dtbar .dseg-b + .dseg-b`）。
                '& + &': { borderLeft: '1px solid var(--line)' },
                '&:hover': { color: 'var(--ink)' },
                '&.on, &[aria-pressed=true]': {
                    background: 'var(--layer3)',
                    color: 'var(--ink)',
                    fontWeight: '600',
                },
            },
        },
    },
});
/** 「本章正文待处理批注」那一枚胶囊（旧 `.dnote`）。 */
export const note = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            flex: '0 0 auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            minHeight: '22px',
            padding: '0 2px',
            border: '0',
            background: 'none',
            color: 'var(--ink3)',
            fontSize: 'var(--fs-ui-sm)',
            letterSpacing: '.02em',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            selectors: {
                '&:hover': { color: 'var(--ink2)' },
            },
        },
    },
});

// 胶囊里的数字（旧 `.dtbar .dnote b`）：`vanilla-extract` 不接受 `'& b'` 这种 selectors 键，
// 改用 `globalStyle` 插值符号类名——符号仍是编译期绑定、改名一起走。
globalStyle(`${note} b`, {
    '@layer': { [componentsLayer]: { fontFamily: 'var(--mono)', fontWeight: '600', color: 'var(--warn)' } },
});

// 曲线钮与去阅读钮（旧 `.dtbar .act.ic` 及 `svg`）：`.act`／`.ic` 是全平台共用类·**不换**，
// 但旧规则以 `.dtbar` 为前缀——面板栏换成符号后那两条再也命不到（实测：钮里的 svg 没了尺寸、塔成空框）。
// 所以前缀换成屏件符号、尾段保留共用类字面量（这一对从过渡件里搬到本件）。
globalStyle(`${bar} .act.ic`, {
    '@layer': {
        [componentsLayer]: {
            width: '28px',
            height: '24px',
            padding: '0',
            borderColor: 'transparent',
            background: 'transparent',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
        },
    },
});
globalStyle(`${bar} .act.ic svg`, {
    '@layer': { [componentsLayer]: { width: '15px', height: '15px', display: 'block' } },
});

// 正文页隐藏曲线钮（旧 `body[data-mode="prose"] #d-curve`）：这一半**必须跟着搬进本件**。
// 旧规则在 `legacy-unmigrated` 层·而我上面那组 `.act.ic{display:inline-flex}` 在 `components` 层——
// 不搬就会被层序压住（实测：切到正文页曲线钮不再消失·负责人 2026-12-05 指出）。
// `#d-curve` 是 id·按口径不换；同一旧规则的另一半（`body[data-mode="prose"] .dcurve`）不属本件·留在过渡件。
globalStyle(`body[data-mode="prose"] ${bar} #d-curve`, {
    '@layer': { [componentsLayer]: { display: 'none' } },
});
