/** 表格单元的状态配色（`components` 层）——M5-4 换符号：旧 `.cell-ok`／`.cell-warn`／`.cell-note`（3 条·都在 `styles/base.css.ts`）。
 *
 *  ## 为什么进设计系统
 *  这一族由 `common/cells.ts` 的 `reviewStateCell`（验收态·来源那一格）与 `noteCountCell`（批注计数那一格）产出，
 *  两个共用单元又被正文面（`body/prosePanel.ts`）与剧情面（`plot/beatsPanel.ts`）共用——三个屏、两个产出者、
 *  一份配色。按 M5-4 已定口径，跨屏共用的微件进 `design-system/`（同 `.pill`／`.kbd`／`.addrow`）。
 *
 *  ## 按生效值合成
 *  旧侧只有这三条、没有别的层压它们（`base.css` 在拼接表里靠后，但同族只此一份）；三条各只有一个 `color`·
 *  原样搬·不做二次加工。
 *
 *  ## 什么没换
 *  挂法在 `common/cells.ts` 里按 `reviewState`／`reviewStale`／`reviewVoidState` 选类名（不是状态短名·
 *  是三个独立类）·这一刀把三处选名与两处建节点一起换成符号。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 已验收／都已收口（旧 `.cell-ok`）。 */
export const cellOk = style({ '@layer': { [componentsLayer]: { color: 'var(--ok)' } } });

/** 待复核／已作废／驳回／未收口（旧 `.cell-warn`）。 */
export const cellWarn = style({ '@layer': { [componentsLayer]: { color: 'var(--warn)' } } });

/** 中性那一档（旧 `.cell-note`·也是「没有批注」那个破折号）。 */
export const cellNote = style({ '@layer': { [componentsLayer]: { color: 'var(--ink-soft)' } } });
