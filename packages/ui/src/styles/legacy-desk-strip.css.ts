/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**工作台：横向选章条、张力曲线带、本章待批小注**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* ---------- D 工作台：横向选章条＋曲线可展开＋一个合并大列表 ---------- */
atLegacy('.desk-head', {
    gap: '10px',
    padding: '8px 14px',
});
atLegacy('.chapstrip', {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
    overflowY: 'hidden',
    flex: '1',
    minWidth: '0',
    padding: '2px 0',
});
/* 选章条上的章胶囊一族（旧 `.cchip` 及 `:hover`／`.none`／`.newchap`／`.newchap:hover`）已随 M5-4 换符号
   迁进 `desk/deskChaps.css.ts`：屏件按三份过渡件叠完的最终生效值写（本件那套胶囊形 5px 11px／99px／
   `--layer2` 已被后面的 `ink-desk` 压成方角 2px 9px／2px／transparent）。 */
/* `.cchip .ccnt` 已删（`ccnt` 零产出者·页面上实测 0）。 */
/* 工作台：曲线是一条自己的带·不盖列表·列表在带下面自己滚 */
atLegacy('body[data-win="desk"] #body', {
    overflow: 'hidden',
});
/* 旧台面页签条那一族（`.dtbar` 及其中 `.act.on`／`.act.ic` 及 `:hover`／`.on`／`svg`）已删：六条零挂点
   的死规则（页面上实测 `.dtbar`=0·四面页签条现在在 `desk/deskBar.css.ts` 里按符号产出·那件当时就是
   按「旧层互压完的生效值」写的·不在这里补第二遍）。值可在 git 历史里找（由 `ci:arch` 的失效引用闸门拓出）。 */
/* 台面面板栏那一族（旧 `.dtbar .dnote` 及 `b`／`:hover`）已随 M5-4 换符号迁进
   `desk/deskBar.css.ts`（`note`）：按生效值写——`gap`／`min-height`／`font-size` 取 `desk.css`
   在后头压过的那一组（5px／22px／`--fs1`），不是本件原先的 6px／26px／`--fs2`。 */
