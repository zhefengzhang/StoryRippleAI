/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**两个审查面：剧情（按拍）／正文（按段）的列表、审批态与验收钮**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* ---------- 工作台两个审查面：剧情（按拍）／正文（按段） ---------- */
/* 工作台两个审查面的页签族（旧 `.dtbar .dseg`／`.dseg-b` 及 `+`／`.on`／`:hover`）已随 M5-4 换符号
   迁进 `desk/deskBar.css.ts`（`seg`／`segBtn`）：按生效值写——`border-radius` 取 `desk.css` 在后头压过的 7px
   （不是本件的 8px），页签内边距与宽度取 `legacy-skel-table`、`desk.css` 逐层压完的最终 3px 12px／46px。 */
/* 正文面收起曲线带那一条（旧 `body[data-mode="prose"] #d-curve,.dcurve{display:none}`）已随 M5-4 迁进
   `desk/deskCurve.css.ts`：现场实测它确实生效（不是死规则）·跟 `deskPanel` 的 DOM 层收放是两道各自生效的
   控制·必须跟已换符号的带子同层。`#d-curve` 是页签钮的 id·不换。 */
/* 正文屏段落行那一族（旧 `.pv-row` 及 `:hover`／`.sel`／`.stale`、`.pv-gut`、`.pv-no`、`.pv-st` 及四个状态、
   `.pv-acc` 及 `:hover`／`.on`／`.on:hover`／`.no`／`opacity`、`.pv-acts`、`.pv-bt` 及 `:hover`、`.pv-tx`）
   已随 M5-4 换符号迁进 `desk/deskProse.css.ts`：屏件按三份过渡件叠完的最终生效值写
   （`.pv-row` 的 `grid-template-columns`／`gap`／`padding` 取 `desk.css` 在后头压过的值·不是本件的
   136px／12px／13px 18px；`.pv-acts` 取 4px／flex-end·不是本件的 10px／center；`.pv-tx` 字号取 `--fs-body`·
   不是本件的 15px）。读数条那一族的 `.pv-layer-v` 两条也已迁（上一刀就迁了·这里是残留）。 */
/* 正文面读数条那一族（旧 `.pv-layer` 及其 `-k`／`-m`／`b`／`.act`／`.stale` 变体）已随 M5-4 换符号
   迁进 `desk/deskProse.css.ts`：屏件按三份过渡件叠完的最终生效值写（`gap` 与 `padding` 取 `desk.css`
   在后头压过的 8px／5px 18px·不是本件的 10px／9px 18px）。 */

/* 段落审批态：只显示状态，不在这里点（改态走右侧 ✓／✗） */
/* 段落审批态（负责人 2026-11-18）：不包围框、不占位——只当一行小字注在段号后面，
   靠颜色分态（待验收=琥珀·处理中=蓝·已验收=绿·驳回=红）；写成胶囊会把左栏撑宽、和正文抢眼 */

/* 段上验收钮（正文面·主行动）：不盒不底、与状态小字和同一调子——虚线代可点；已验收时换成「↺ 撤销」 */

atLegacy('.stbtn.stale', {
    opacity: '.62',
    textDecoration: 'line-through dotted var(--warn) 1px',
    textUnderlineOffset: '3px',
});
/* 锚拍小标（1.1→去剧情面）：与状态小字同一调子——无底无框，虚线示可点，别在这一行里抢眼 */

/* 旧预览行的读数列（`.pv-nt`）与悬停才显现的动作组（`.pv-act` 及 `.act`、`.pv-row:hover/:focus-within .pv-act`）
   已删：页面实测 0（`.pv-row` 本身本轮不删）。 */
