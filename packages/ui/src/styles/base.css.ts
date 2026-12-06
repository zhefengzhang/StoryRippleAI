/** M5 从 `styles/base.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 创作平台壳的样式（顶栏、导航、内容区、状态条）。
   口径：令牌与纸面在 styles/tokens.css（改主题只改那一件）·这里只用声明过的变量；
   不用框架；桌面 1440×900 为主，窄屏按列堆。 */
/* 右侧抽屉（`.sheet`＝文档／资产卡／偏好三张）从顶栏下面起：旧基线写死 `top:0`，
   而顶栏在 `legacy-1.css:40` 抬到 `z-index:70`（抽屉只有 45）——`.sh` 那一行标题与页签就被顶栏盖住按不到。
   顶栏高走令牌 `--topbar-h`（默认 66px·壳起来后由 `shell/topBarHeight.ts` 量真高写回·顶栏换行也不会再压）。
   这一条已随 M5-4 换符号迁进 `design-system/sheet.css.ts`（写在抽屉本体里·`top: var(--topbar-h)`）。 */

/* 阅读屏那一层：`.panel-read` 已换符号迁进 `read/read.css.ts`（M5-4）——旧字面量在这里没用了。 */
atLegacy('*', {
    boxSizing: 'border-box',
    /* 不显示滚动条（旧平台同口径：`layer.css:22-23`）·滑动照常·不给屏上占一条； 位置提示由页签、章轨与底栏读数给。 */
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
});

atLegacy('*::-webkit-scrollbar', {
    width: '0',
    height: '0',
    display: 'none',
});

atLegacy('body', {
    margin: '0',
    background: 'var(--bg)',
    color: 'var(--ink)',
    fontFamily: 'var(--font)',
    fontSize: '15px',
    lineHeight: '1.75',
    WebkitFontSmoothing: 'antialiased',
    textRendering: 'optimizeLegibility',
});

/* `.desk` 已删（零挂点的死规则）：旧平台台面那一套「header/nav/main/status 四格」版面·新平台用
   `.wrap`＋`body[data-win]` 属性态排（见本件上方的 `.wrap` 与 `legacy-airail-rail` 里那几条）。
   双重证据：按挂法搜全仓无产 `.desk` 类的地方（`'desk'` 只出现在面板 id 与路由参数里）·
   六屏页面实测均 0。 */

/* 旧平台的「工作台壳」与「自检面板」两族（`.desk-header`／`.desk-nav`／`.desk-main`／`.desk-status`／
   `.panel-self-check`／`.check-grid`／`.check-wide-column`／`.table-scroll`）已删：八个类名在全仓**零产出者**
   （新平台的壳与自检面用另一套结构），而且引用着不存在的令牌（`--surface`／`--radius`／`--ink-soft`／`--gap`）。
   与 `styles/library.css.ts` 里那 27 条同类（口径见 `docs/ui-rebuild-m5-plan.md` §5）。 */

/* 旧自检面的表宽限定（`table.grid.table-contract` 三条、含「端点列不换行」那条·`table.grid.table-files`）
   与 `.cell-mono` 已删：全仓零产出者——新平台的自检面不用这一套表类名。 */

/* 旧自检面表里的换行列（`table.grid td.cell-wrap`）也已删：零产出者、页面实测 0。 */

/* 旧自检面的 `.block`（含 `h3`）已删：全仓零产出者。 */

atLegacy('.kv', {
    display: 'flex',
    /* 行号列与标题列的间距照逐字节基线（`shell-legacy-1.css:101` 的 `gap:var(--s2)`＝8px）： 这一件排在拼接表后面，写死 12px 会把基线那一条顶掉（标题列窄 4px＝一行字多折一行）。 */
    gap: 'var(--s2)',
    padding: '4px 0',
    borderBottom: '1px dashed var(--line)',
});

atLegacy('.kv:last-child', {
    borderBottom: 'none',
});

/* `.kv .k` 与 `.kv .v` 已删：两条零挂点的死规则（页面上实测 `.k`／`.v` 均为 0·`kvNode()` 与
   改动史那几行挂的是 `b`／`span`·没有 `.k`／`.v`）。由 `ci:arch` 的失效引用闸门拓出（`e47c31d` 之后）。 */

atLegacy('table.grid', {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
});

atLegacy('table.grid th,\ntable.grid td', {
    textAlign: 'left',
    padding: '6px 8px',
    borderBottom: '1px solid var(--line)',
    fontFamily: 'var(--mono)',
    fontSize: '12px',
});

atLegacy('table.grid th', {
    color: 'var(--ink-soft)',
    fontWeight: '500',
});

atLegacy('.act-btn', {
    border: '1px solid var(--line)',
    borderRadius: '6px',
    background: 'var(--surface)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: '12px',
    padding: '4px 10px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});

atLegacy('.act-btn:hover', {
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
});

atLegacy('.act-reject', {
    color: 'var(--warn)',
});

atLegacy('.act-clear', {
    color: 'var(--ink-soft)',
});

/* `.bar-label` 与 `.chapter-picker` 已删：全仓零产出者（旧平台的章选择器在顶栏 HTML 骨架里·新壳用的是另一套）。 */

/* 表格单元那一组配色（`.cell-ok`／`.cell-warn`／`.cell-note`）已随 M5-4 换符号迁进
   `design-system/reviewCell.css.ts`：产出者只有 `common/cells.ts` 的两个共用单元
   （`reviewStateCell` 与 `noteCountCell`）·又被正文面与剧情面共用·按跳屏共用微件口径进设计系统。 */

/* 台面「创作流程」面＝十二歩窗并进工作台后照旧窗的排法：列按容器宽自动换行（旧平台只有非台面窗走这条
   auto-fill·`legacy-2.css:54`），不是台面那九列定宽横滚（`shell-legacy-1.css:163`）——不然右边几列被右栏挤到
   要横向滚动才能看到。滚动归台面自己的 `.dscroll`·旧窗那层底部渐隐不复制。 */
/* 流程面那一列（旧 `body[data-win='desk'][data-mode='flow'] .flowcols`）已随 M5-4 换符号迁进
   `desk/deskFlow.css.ts`：这一条是活的（实测 `data-win="desk"` 与 `data-mode="flow"` 都成立）·
   它的四个值就胜在 `shell-feedback` 的本体上·屏件里按这一份生效值写·不再需要属性前缀。 */

/* 流程事务的状态下拉＝原来那枚翻状态钮（负责人 2026-12 定：改成下拉选状态）。
   配色与字体沿用现成的 `.stbtn.<状态>` 那几张规则（`ink.css:62-65`、`shell-legacy-1.css:125-131`），
   这里只管下拉自身：去掉原生外框、右侧补一个三角、选中态给一道细框。 */
atLegacy('select.stbtn', {
    appearance: 'none',
    WebkitAppearance: 'none',
    paddingRight: '20px',
    backgroundImage:
        "url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='6'%3E%3Cpath d='M0 0h9L4.5 6z' fill='%238a8577'/%3E%3C/svg%3E\")",
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 6px center',
    cursor: 'pointer',
});

atLegacy('select.stbtn:focus-visible', {
    outline: '2px solid var(--line2)',
    outlineOffset: '1px',
});

atLegacy('select.stbtn option', {
    fontFamily: 'var(--sans)',
});

/* 内容文字的字号档与覆盖表不在这一件里——单开 `fontScale.css`（排在拼接表末尾·才能压住逐字节件与各家功能件）。 */
/* 书库菜单那一族（行尾删书钮与它的三态）已迁进 `shell/bookPop.css.ts`（M5-4 换符号）：
   菜单行、状态圆点、标记徽标与删钮的生效值都在那份屏件里，按「实际生效值」合成一份。 */
