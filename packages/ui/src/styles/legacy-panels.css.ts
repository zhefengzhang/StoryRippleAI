/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**管理页版式与面板：去卡片化、多列留空、状态小标、资产卡、创作流程、偏好卡、伏笔行**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 会话管理窗已删（负责人 2026-11-18）：内容并入右侧「AI 批注」栏，这一块样式不再需要。 */
/* ---------- 管理页：窗头与主体照工作台的版式（负责人 2026-11-18） ----------
   工作台那一套＝一条 44px 的墨线工具条（左面名·右读数），下面直接是内容，没有大标题、
   没有白卡边框。这里把世界观／规则库／标准库／资产／伏笔／偏好／创作流程一起拉齐：
   .winhead 收成工具条、.srcbar 同底同高、.panel 去框去圆角、行靠墨痕分隔。 */
/* 这些页不看章（负责人 2026-11-18）：左侧选章条整列收起，内容吃满（右侧批注栏照旧） */
atLegacy(`body:not([data-win="desk"]):not([data-win="read"]) .${hostClass.nav}`, {
    display: 'none',
});
atLegacy(`body:not([data-win="desk"]):not([data-win="read"])[data-rail="on"] .${hostClass.wrap}`, {
    gridTemplateColumns: 'minmax(0,1fr) var(--railw)',
});
atLegacy(`body:not([data-win="desk"]):not([data-win="read"])[data-rail="off"] .${hostClass.wrap}`, {
    gridTemplateColumns: 'minmax(0,1fr) var(--railtab)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead', {
    flex: '0 0 auto',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'nowrap',
    minHeight: '44px',
    padding: '8px 14px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead h2', {
    display: 'none',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead .stat', {
    marginLeft: '0',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
});
/* 屏头那一版读数胶囊的两条（旧 `body:not([data-win="desk"]):not([data-win="read"]) .winhead .pill`
   及 `… .pill b`）已随 M5-4 换符号迁进 `design-system/pill.css.ts`：`body[data-win=…]` 与 `.winhead`
   本轮不换·只把 `.pill` 换成符号。 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .srcbar', {
    padding: '6px 14px',
    gap: '4px',
    alignItems: 'center',
});
/* 面板：不再是一张张白卡——去掉框线与圆角，改用一条组标题墨痕起头 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .cols', {
    padding: '0',
    gap: '0',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .panel', {
    border: '0',
    borderRadius: '0',
    background: 'transparent',
    padding: '0 0 4px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .panel h3', {
    margin: '0',
    padding: '10px 18px 8px',
    borderBottom: '1px solid var(--line)',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    fontWeight: '600',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .kv', {
    padding: '7px 18px',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs2)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .kv:hover', {
    background: 'var(--wash)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .kv b', {
    minWidth: '62px',
    paddingTop: '1px',
});
/* 多列面板：列之间留一条空气，别让两列的字贴到一起；只有一个面板时铺满整行 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .cols', {
    columnGap: '32px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .cols > .panel:only-child', {
    gridColumn: '1 / -1',
});
/* 状态／路径这一类小标：与工作台同口径——无框无底，靠颜色说话 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .chip', {
    border: '0',
    background: 'none',
    padding: '0',
    borderRadius: '0',
    fontSize: '11px',
    letterSpacing: '.02em',
});
/* 资产卡的块状口径（去框线去圆角、一层很淡的纸渍、卡底路径行隐藏）已并进 `assets/assetsView.css.ts`
   的生效值里（M5-4 换符号）——这四条靠 `body:not(…)`／`body[data-win=…]` 前缀压过旧外壳的基础值，
   现在基础值与压制值合成一份写在屏件里，不再需要前缀。 */
/* 创作流程：九列比任何一档版面都宽（可用 ~1100px）——换行排，编号①…⑨ 自己在序里；
   单行＋横向滚在滚动条全局隐藏的口径下等于一半事务看不见也没有线索。 */
/* 旧 `body:not([data-win="desk"]):not([data-win="read"]) .flowcols` 已删：死规则。
   `.flowcols` 只由 `desk/deskFlow.ts` 产出、流程面只在工作台里（实测 `data-win="desk"`），
   这一条排除了 desk·永远命不到。它的四条声明与 `base.css` 里那条活的（`body[data-win=desk][data-mode=flow]`）
   完全同值·后者已按生效值搬进 `desk/deskFlow.css.ts`。 */
/* 旧 `body:not([data-win="desk"]):not([data-win="read"]) .fcol`（及 `h4`）两条已删：死规则。
   `.fcol` 只由 `desk/deskFlow.ts` 产出、流程面只在工作台里（现场实测 `data-win="desk"`）·
   那两条的选择器排除了 desk·永远命不到。活着的三条迁进 `desk/deskFlow.css.ts`。 */
/* 旧 `body:not([data-win="desk"]):not([data-win="read"]) .trow .tk`（及 `em`）已删：同样是死规则
   （事务行只在工作台的流程面产出·实测 `data-win="desk"`）·它那一条 `overflowWrap:anywhere`
   从来没落到屏上·不搬。 */
/* 「☑ 已做」这一类状态钮：同样去掉框，用颜色与一条虚线下划线表示可点 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .stbtn', {
    border: '0',
    background: 'none',
    padding: '4px 0',
    borderRadius: '0',
    fontSize: '12px',
    borderBottom: '1px dashed var(--line2)',
    lineHeight: '1.6',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .stbtn:hover', {
    borderBottomColor: 'var(--ink3)',
});
/* 「待验收」（原待判）：platform 的 unknown 是给深色界面配的浅灰，纸底上几乎看不见——换信息蓝 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .stbtn.unknown', {
    color: 'var(--info)',
    borderBottomColor: 'rgba(63,98,133,.55)',
});
/* 旧 `body:not([data-win="desk"]) .ar-scope{display:none}` 已删：死规则（`ar-scope` 零产出者·
   批注栏的范围切换现在在 `shell/aiRail.css.ts` 里按符号产出·那一侧自己管非工作台页的收起）。
   由 `ci:arch` 的失效引用闸门拓出。 */
/* 偏好卡那一族（`body:not(…) .pcard` 五条）已随 M5-4 换符号退出：卡墙现在在
   `prefs/prefsView.css.ts`（`components` 层）里按生效值写，旧外壳那套「固定高一节、靠上下墨痕站住」的
   补阀规则再也命不到（界面代码里没有别的产出者·已核对）。 */
/* 伏笔行那一族（`.lrow .acts` 及 `:hover`／`:focus-within`、`.acts .act`）已删：「伏笔」屏已迁进屏件
   （`foreshadow/` 用另一套符号），`lrow` 在全仓零产出者·页面上实测命中 0——这三条带
   `body:not([data-win=…])` 前缀也永远命不到（闸门当时只给 warn·现按实测删）。 */
