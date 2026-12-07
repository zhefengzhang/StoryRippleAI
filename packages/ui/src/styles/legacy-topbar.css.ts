/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**顶栏：窗口钮三组按级让位、中间流式列表、同步新鲜度**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass, hostId } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* ---------- A 顶栏：窗口钮归三组·宽度不够时按级让位 ----------
   让位顺序：tabs 先缩（内部横向滚·下限 220px）→ 「已同步」胶囊按宽度隐掉 → 实在放不下整块换行。
   .tools 不参与压缩（flex:0 0 auto）：它被压到比内容窄就会溢出到视口外，而滚动条全局隐藏＝看不见也滚不到（显示 Aa 就是这么没的）。 */
atLegacy(`.${hostClass.top}`, {
    padding: '8px 16px',
    gap: '12px',
    minWidth: '0',
    flexWrap: 'wrap',
    rowGap: '6px',
    position: 'relative',
});
atLegacy(`html .${hostClass.top}`, {
    zIndex: '70',
});
atLegacy(`.${hostClass.brand}`, {
    whiteSpace: 'nowrap',
    flex: '0 0 auto',
});
atLegacy(`.${hostClass.brand}>div:last-child`, {
    display: 'block',
});
atLegacy(`.${hostClass.tabs}`, {
    flexWrap: 'nowrap',
    gap: '0',
    alignItems: 'center',
    flex: '1 1 0',
    minWidth: '220px',
    overflowX: 'auto',
});
/* flex-basis 必须给 0：flex 能不能同行是拿假想尺寸（auto＝内容宽）算的，
   给 auto 的话 tab 行内容宽（~800）一加进去，tools 就被判成“放不下”而整块换行。 */
/* 顶栏分组与展开层那一族（旧 `.tgroup` 及 `:first-child`／`:last-child`／窄窗口那一档、`.tgroup-drop`、
   `.tdrop em`、`.tdrop .car`、`.tdrop.open .car`、`.nav-pop` 及 `[hidden]`、`.nav-pop-in`、`.nav-i` 及
   `b`／`span`／`:hover`／`.on`／`.on b`）已随 M5-4 换符号迁进 `shell/topBarNav.css.ts`。
   本件只留写在静态骶架里的壳类（`.top`／`.brand`／`.tabs`／`.tools`／`#tabs`）与共用页签类 `.tab`：
   那些写在 `骨架声明件 `packages/ui/src/shell/scaffold.ts`（出码生成 HTML·M6-1）` 里·换不成编译期符号（`.top` 还被 `shell/topBarHeight.ts` 按类名查）。
   旧 `.tgroup-lab`（窄窗口隐藏那一档）已删：全仓无产出者、页面实测命中 0。 */
atLegacy('.tab', {
    padding: '5px 10px',
    fontSize: 'var(--fs2)',
    whiteSpace: 'nowrap',
});
atLegacy('.tab.new', {
    color: 'var(--accent)',
});
/* 顶栏中间那一组＝点一下向下展开的流式列表（不管宽度够不够都用这一模式） */
atLegacy(`#${hostId.tabs}`, {
    position: 'relative',
    overflow: 'visible',
});

atLegacy(`.${hostClass.tools}`, {
    gap: '6px',
    flexWrap: 'nowrap',
    alignItems: 'center',
    flex: '0 0 auto',
});

/* 顶栏不显示同步新鲜度（「已同步 Xs前」）·R 键立即重取照旧 */
atLegacy('#livepill', {
    display: 'none',
});
/* 字号控件的显隐两条（旧 `#tools .uictl{display:none}` 与 `#tools.showctl .uictl{inline-flex}`）
   已随 M5-4 迁进 `design-system/displayCtl.css.ts`：它们靠 `#tools` 的 id 特异性赢过 `.uictl` 本体·
   而屏件已进 `components` 层——留在旧层会被层序打废（字号控件会始终显出来）。 */
atLegacy('#ctlbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
