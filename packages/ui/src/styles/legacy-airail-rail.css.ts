/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**右侧 AI 栏的栏体：开／收、栏宽可拖、清空记录、三组计数开关**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass, hostId } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* ---------- C 右侧常驻：AI 批注栏（整栏可收起·收起后右边缘只留一枚竖标签） ---------- */
atLegacy(`.${hostClass.wrap}`, {
    transition: 'grid-template-columns .2s cubic-bezier(.4,0,.2,1)',
});
/* `body.rail-anim` 已删（`rail-anim` 零产出者：开／收栏的过渡现在不加这个类）。 */
atLegacy(`body[data-rail="on"] .${hostClass.wrap}`, {
    gridTemplateColumns: '186px minmax(0,1fr) var(--railw)',
});
atLegacy(`body[data-rail="off"] .${hostClass.wrap}`, {
    gridTemplateColumns: '186px minmax(0,1fr) var(--railtab)',
});
atLegacy(`body[data-win="desk"][data-rail="on"] .${hostClass.wrap}`, {
    gridTemplateColumns: 'minmax(0,1fr) var(--railw)',
});
atLegacy(`body[data-win="desk"][data-rail="off"] .${hostClass.wrap}`, {
    gridTemplateColumns: 'minmax(0,1fr) var(--railtab)',
});
atLegacy(`body[data-win="desk"] .${hostClass.nav}`, {
    display: 'none',
});
atLegacy(`#${hostId.rail}`, {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '0',
    minWidth: '0',
    borderLeft: '1px solid var(--line)',
    background: 'var(--layer)',
});
/* 收起：整栏从版面上退掉（入口在顶栏 #ai-btn·不再贴一枚竖标签） */
atLegacy(`body[data-rail="off"] #${hostId.rail}`, {
    background: 'transparent',
    borderLeft: 'none',
});
atLegacy(`body[data-rail="off"] #${hostId.rail}>*`, {
    display: 'none',
});
globalKeyframes('aipop', {
    '0%': {
        boxShadow: '0 0 0 0 rgba(150,101,28,.45)',
    },
    '100%': {
        boxShadow: '0 0 0 12px rgba(150,101,28,0)',
    },
});
/* 顶栏的 AI 会话钮：图标＋两枚计数（朱＝待处理批注·蓝＝在等 AI 回件）·两种状态各有动画 */
atLegacy(`#${hostId.tools} #ai-btn`, {
    position: 'relative',
    width: '31px',
    height: '27px',
    padding: '0',
    flex: 'none',
    marginRight: '7px',
});
atLegacy('#ai-btn svg', {
    width: '17px',
    height: '17px',
    display: 'block',
    margin: '0 auto',
});
/* `#ai-btn .ai-dot` 与 `#ai-btn .ai-b` 已随 M6-2·B 段迁进 `shell/topBar.css.ts`（`aiDot`／`aiBadge`）：
   单一归属（只在 本 件、挂点只在 `shell/topBar.ts`）·`#ai-btn` 是 id 不换。 */
/* 「待处理批注」那一态（旧 `#ai-btn.st-todo` 一组：徒章显形、svg 的 `aitodo` 呼吸动画、
   以及 reduced-motion 下关掉）已随 M5-4 换符号迁进 `shell/topBar.css.ts`：只换 `st-todo` 这一段·
   `#ai-btn` 是 id 不换·关键帧 `aitodo` 也跟着迁进那件。
   〔修一条不实注释〕旧 注释 说「`.ai-b` 已是 `aiRail.css.ts` 的符号」不对：那里没有 个 导出·
   当时 `.ai-b` 仍是字面量（就是下面那两条）·现在真源在 `shell/topBar.css.ts`。 */
atLegacy('#ai-btn.on', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
});
/* `#ai-btn.pulse` 已删（`pulse` 零产出者）；下面那条 `prefers-reduced-motion` 里去掉 pulse 成员、
   保留活着的 `#ai-btn.st-todo svg`。 */
/* 关键帧 `aitodo` 与下面那条 reduced-motion 同上·已迁进 `shell/topBar.css.ts`。 */
/* 栏宽可拖那一族（旧 `.ar-rz`、`::after`、`:hover::after`／`body.ar-resizing .ar-rz::after`）已随 M5-4
   换符号迁进 `shell/aiRail.css.ts`（`grip`）。
   拖这一栏的左边缘（railw 一处算·曲线跟着重画）。
   `body.ar-resizing` 已随 M6-2·B 段迁进 `shell/railDrag.css.ts`（单一归属：挂点只在 `railResize.ts`
   的 `draggingClass:` 配置字段）·值照旧：游标 `ew-resize`、拖动期禁选中。 */
/* 右栏那一行头（旧 `.ar-h` 及 `>b`／` b`）已删：三条零挂点的死规则（页面上实测 `.ar-h`=0·
   新平台的右栏头在 `shell/aiRail.css.ts` 里按符号产出）。值可在 git 历史里找（`e47c31d` 之后、
   由 `ci:arch` 的失效引用闸门拓出）。 */
/* 旧 AI 栏头部那一族（`.ar-scope`、`.ar-metaline` 及 `.ar-metaline .ar-meta`、`.ar-scope .sbtn` 及 `:disabled`）
   已删：`ar-scope`／`ar-metaline`／`ar-meta` 零产出者、页面实测 0（栏头现在在 `shell/aiRail.ts` 里另画）。 */
/* 收起整栏那一枚（旧 `.ar-fold` 三条）已删：它早已换符号进 `shell/aiRail.css.ts`（`fold`）·
   产出者现在是 `railIcon(cssFold, 'ar-fold', …)`——第一个实参是类（已符号）、第二个才是 id·
   所以旧层这三条按字面量写已经命不中（六屏页面实测 `.ar-fold`=0）。
   失效引用闸门当时没报这一族·因为 `'ar-fold'` 作为 id 实参被当成了挂法·已修那条判据。 */
/* 清空对话记录那一枚（旧 `.ar-clr` 五条：本体、`.sh` 态、`svg`、`:hover`、`.armed`）已随 M5-4 换符号
   迁进 `shell/aiRail.css.ts`（`clr`）：产出者 `aiRail.ts` 现在挂符号类·`id="ar-clr"` 不换。
   屏件里同时把旧侧半符号化的那条（`.ar-clr.sh + 符号 fold`）改成两侧都符号。 */
/* 旧栏底的「已清空」行（`.ch-cleared` 及 `.lnk`）与三组计数开关（`.ar-meta`、`.ar-cnt` 及 `::before`／
   `.todo::before`）已删：零产出者、页面实测 0——新平台的栏底在 `shell/railSettings.ts`·计数开关这一形态没接。 */
