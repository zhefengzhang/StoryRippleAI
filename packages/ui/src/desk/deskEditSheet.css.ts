/** 就地编辑抽屉的正文预览区（`components` 层）——M5-4 换符号：旧 `#body,.nav,.pv` 里的 `.pv` 成员（1 条·在 `styles/shell-vlist.css.ts`）。
 *
 *  ## 只摘一个成员
 *  旧侧这一条是「所有可滚盒关掉滚动锚定」的组合（虚拟列表补高时顶部行会回跳·上滞一行位置闪动）。
 *  `#body`／`.nav` 是外壳宿主·按口径本轮不换（在字面量账的 shellHost 里）·仍留在旧层那一条；
 *  `.pv` 是这一屏的预览容器·摘出来单独写在这里（同一个声明·对拆出来的这一半结果不变）。
 *  同一条里的 `.md` 成员早已随 M5-4 迁进 `design-system/docSheet.css.ts`。
 *
 *  ## 词级 diff 的 `del`／`ins`（2026-12-10 补）
 *  `design-system/editGrid.css.ts` 里那两条写的是 `.editgrid .pv del`／`ins`——`.pv` 是**字面量**，
 *  而这一屏的预览容器已经换了符号（`es.preview` → 哈希类），字面量 `.pv` 命不中：
 *  表现为删除段与新增段都是正文色（只剩浏览器默认的删除线／下划线），
 *  与旧版「删＝红、增＝绿底」那一眼对不上。这里按**符号前缀**重写同一份声明（值照旧 `shell-legacy-2.css:39`），
 *  并把旧那条 `.pv` 规则一并删掉——不两处各说一套。
 *
 *  ## 产出者
 *  `desk/deskEditSheet.ts` 的 `const preview = el('div', { class: es.preview })`（就地改正文时右半那块渲染）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 预览区（旧 `.pv`）：关掉滚动锚定·避免补高时顶部行回跳。 */
export const preview = style({
    '@layer': { [componentsLayer]: { overflowAnchor: 'none' } },
});

/** diff 里的删除段（旧 `.editgrid .pv del{color:#e05a4e}`）。 */
globalStyle(`${preview} del`, {
    '@layer': { [componentsLayer]: { color: '#e05a4e' } },
});

/** diff 里的新增段（旧 `.editgrid .pv ins{color:#8fe3b4;text-decoration:none;background:#274434}`）。 */
globalStyle(`${preview} ins`, {
    '@layer': {
        [componentsLayer]: { color: '#8fe3b4', textDecoration: 'none', background: '#274434' },
    },
});
