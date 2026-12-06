/** 就地编辑抽屉的正文预览区（`components` 层）——M5-4 换符号：旧 `#body,.nav,.pv` 里的 `.pv` 成员（1 条·在 `styles/shell-vlist.css.ts`）。
 *
 *  ## 只摘一个成员
 *  旧侧这一条是「所有可滚盒关掉滚动锚定」的组合（虚拟列表补高时顶部行会回跳·上滞一行位置闪动）。
 *  `#body`／`.nav` 是外壳宿主·按口径本轮不换（在字面量账的 shellHost 里）·仍留在旧层那一条；
 *  `.pv` 是这一屏的预览容器·摘出来单独写在这里（同一个声明·对拆出来的这一半结果不变）。
 *  同一条里的 `.md` 成员早已随 M5-4 迁进 `design-system/docSheet.css.ts`。
 *
 *  ## 产出者
 *  `desk/deskEditSheet.ts` 的 `const preview = el('div', { class: 'pv' })`（就地改正文时右半那块渲染）。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 预览区（旧 `.pv`）：关掉滚动锚定·避免补高时顶部行回跳。 */
export const preview = style({
    '@layer': { [componentsLayer]: { overflowAnchor: 'none' } },
});
