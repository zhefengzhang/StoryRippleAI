/** 共用读数胶囊（`components` 层）——M5-4 换符号：旧 `.pill` 一族闭环（8 条·散在 4 份过渡件）。
 *
 *  ## 这一族为什么要按「闭环整体搬」而不是「整层换层」
 *  `.pill` 是跨屏共用的读数胶囊（顶栏、屏头、各面的计数都用它），它的规则散在
 *  `shell-base.css.ts`（排版本体）、`ink-paper.css.ts`（纸墨主题压它）、`legacy-skel-fine-print.css.ts`
 *  与 `legacy-panels.css.ts`（屏头那一版的压法）。按产物先后：`shell-base`（先）→ `ink-paper`（后·赢），
 *  `.winhead .pill` 那两条再按**特异性**压字号。所以本件把叠加结果合成一份写出来（不是把四层原样搬进来）：
 *  本体取纸墨压过之后的值（圆角 2px、`--wash` 底·不是 `shell-base` 的 99px），屏头那一版按 `body:not(...)`
 *  的条件写回。**这正是 `docs/ui-rebuild-m5-plan.md` §2 那条「不拆子层、按生效值重写」的口径。**
 *
 *  ## 为什么这一族该换、不该留在「遗留」层
 *  `ink-paper` 那份不是旧屏遗留·它是纸墨主题对共用微件的定义·本来就该属于设计系统。把它留在
 *  `legacy-unmigrated` 只会让「归零」变成假的（见 2026-12-06 负责人质疑后的重新判断）。
 *
 *  ## 什么没换
 *  `.winhead`（屏头外壳·由 `ui.ts` 静态建）与 `body[data-win=…]` 属性选择器本轮不换·只把 `.pill` 那段
 *  换成符号。状态短名 `warn` 不换。`b` 是元素尾段。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 读数胶囊本体（旧 `.pill`：`shell-base` 的排版被 `ink-paper` 的纸墨压过·这里写叠加结果）。 */
export const pill = style({
    '@layer': {
        [componentsLayer]: {
            // 来自 `shell-base`：形状与排版。
            padding: '3px 10px',
            fontSize: 'var(--fs1)',
            whiteSpace: 'nowrap',
            // 来自 `ink-paper`（在层内排在后·赢）：边框与圆角与底色。
            border: '1px solid var(--line)',
            borderRadius: '2px',
            background: 'var(--wash)',
            color: 'var(--ink2)',
        },
    },
});
// 胶囊里的数字：等宽、提亮（旧 `.pill b`）。
globalStyle(`${pill} b`, {
    '@layer': { [componentsLayer]: { fontFamily: 'var(--mono)', color: 'var(--ink)' } },
});
/** 警示档（旧 `.pill.warn`：`shell-base` 给 `var(--warn)`·`ink-paper` 在后压成半透明墨框·取后者）。 */
export const pillWarn = style({
    '@layer': {
        [componentsLayer]: { borderColor: 'rgba(150,101,28,.5)', color: 'var(--warn)' },
    },
});

/* ---------- 屏头那一版（旧 `.winhead .pill` 与 `body:not(…):not(…) .winhead .pill`）----------
   非工作台／阅读面时·屏头的读数不显框·只当文字用。`.winhead` 与 `body[data-win=…]` 本轮不换。 */
globalStyle(`.winhead ${pill}`, { '@layer': { [componentsLayer]: { fontSize: '12px' } } });
globalStyle(`body:not([data-win="desk"]):not([data-win="read"]) .winhead ${pill}`, {
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'none',
            padding: '0',
            // 字号是 12px 不是 `var(--fs1)`：旧层里有两条同选择器·`legacy-panels` 给全套（含 `--fs1`）、
            // `legacy-skel-fine-print` 在后只把 font-size 改回 12px·同特异性后者赢。
            // 我一开始只照前者写·导致 prose／notes 这些面差 0.013%～0.021%（胶囊里的数字小一号）。
            fontSize: '12px',
            color: 'var(--ink3)',
            letterSpacing: '.02em',
        },
    },
});
globalStyle(`body:not([data-win="desk"]):not([data-win="read"]) .winhead ${pill} b`, {
    '@layer': { [componentsLayer]: { fontWeight: '600', color: 'var(--ink)' } },
});
