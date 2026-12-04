/** M5 从 `styles/base.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 创作平台壳的样式（顶栏、导航、内容区、状态条）。
   口径：令牌与纸面在 styles/tokens.css（改主题只改那一件）·这里只用声明过的变量；
   不用框架；桌面 1440×900 为主，窄屏按列堆。 */
/* 右侧抽屉（`.sheet`＝文档／资产卡／偏好三张）从顶栏下面起：旧基线写死 `top:0`，
   而顶栏在 `legacy-1.css:40` 抬到 `z-index:70`（抽屉只有 45）——`.sh` 那一行标题与页签就被顶栏盖住按不到。
   顶栏高走令牌 `--topbar-h`（默认 66px·壳起来后由 `shell/topBarHeight.ts` 量真高写回·顶栏换行也不会再压）。 */
atLegacy('.sheet', {
    top: 'var(--topbar-h)',
});

/* 阅读屏那一层：旧阅读页没有 `.panel` 卡片（`tools/web/99b-layer.js:5147` 直接把 `.rd-bar`/`.rd-panel`/`.rd-scroll` 摆进窗口），
   所以这一层只做高度传递，不带内边距与边框。 */
atLegacy('.panel-read', {
    display: 'flex',
    flexDirection: 'column',
    flex: '1',
    minHeight: '0',
    overflow: 'hidden',
});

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

atLegacy('.desk', {
    display: 'grid',
    gridTemplateColumns: '200px 1fr',
    gridTemplateRows: 'auto 1fr auto',
    gridTemplateAreas: "'header header' 'nav main' 'status status'",
    minHeight: '100vh',
});

atLegacy('.desk-header', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '12px',
    padding: '14px 20px',
    background: 'var(--surface)',
    borderBottom: '1px solid var(--line)',
});

atLegacy('.desk-header h1', {
    margin: '0',
    fontSize: '17px',
    fontWeight: '600',
});

atLegacy('.desk-header .meta', {
    color: 'var(--ink-soft)',
    fontSize: '12px',
});

atLegacy('.desk-nav', {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '12px',
    borderRight: '1px solid var(--line)',
});

atLegacy('.desk-nav button', {
    appearance: 'none',
    border: '1px solid transparent',
    background: 'transparent',
    color: 'var(--ink)',
    textAlign: 'left',
    padding: '8px 10px',
    borderRadius: 'var(--radius)',
    font: 'inherit',
    cursor: 'pointer',
});

atLegacy('.desk-nav button:hover', {
    background: 'var(--layer2)',
});

atLegacy('.desk-nav button.active', {
    background: 'var(--surface)',
    borderColor: 'var(--line)',
    color: 'var(--accent)',
    fontWeight: '600',
});

atLegacy('.desk-main', {
    padding: '20px',
    overflow: 'auto',
});

atLegacy('.desk-status', {
    padding: '8px 20px',
    borderTop: '1px solid var(--line)',
    background: 'var(--surface)',
    color: 'var(--ink-soft)',
    fontFamily: 'var(--mono)',
    fontSize: '12px',
});

atLegacy(".desk-status[data-level='warn']", {
    color: 'var(--warn)',
});

atLegacy(".desk-status[data-level='error']", {
    color: 'var(--error)',
});

atLegacy('.panel-self-check', {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--gap)',
});

atLegacy('.check-grid', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: 'var(--gap)',
});

atLegacy('.check-wide-column', {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--gap)',
});

atLegacy('.table-scroll', {
    overflowX: 'auto',
});

atLegacy('table.grid.table-contract', {
    minWidth: '1120px',
});

/* 端点列不得在 `GET /api/…` 中间换行（路由键是一个整体·窄了就走横向滚动） */
atLegacy('table.grid.table-contract th:nth-child(1),\ntable.grid.table-contract td:nth-child(1)', {
    whiteSpace: 'nowrap',
    width: '150px',
});

atLegacy('table.grid.table-contract td:nth-child(5)', {
    wordBreak: 'normal',
    overflowWrap: 'normal',
    minWidth: '250px',
});

atLegacy('table.grid.table-files', {
    minWidth: '860px',
});

atLegacy('.cell-mono', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
});

atLegacy('table.grid td.cell-wrap', {
    fontFamily: 'var(--font)',
    fontSize: '12px',
    color: 'var(--ink-soft)',
    minWidth: '280px',
});

atLegacy('.block', {
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    padding: '16px',
});

atLegacy('.block h3', {
    margin: '0 0 12px',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--ink-soft)',
    letterSpacing: '0.02em',
});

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

atLegacy('.kv .k', {
    flex: '0 0 110px',
    color: 'var(--ink-soft)',
});

atLegacy('.kv .v', {
    flex: '1',
    wordBreak: 'break-all',
});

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

atLegacy('.panel-bar', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '14px',
});

atLegacy('.bar-label', {
    color: 'var(--ink-soft)',
    fontSize: '13px',
    whiteSpace: 'nowrap',
});

atLegacy('.chapter-picker', {
    border: '1px solid var(--line)',
    borderRadius: '6px',
    background: 'var(--surface)',
    color: 'var(--ink)',
    font: 'inherit',
    padding: '6px 10px',
});

atLegacy('.panel-summary', {
    marginLeft: 'auto',
    color: 'var(--ink-soft)',
    fontSize: '13px',
    fontVariantNumeric: 'tabular-nums',
});

atLegacy('.cell-ok', {
    color: 'var(--ok)',
});

atLegacy('.cell-warn', {
    color: 'var(--warn)',
});

atLegacy('.cell-note', {
    color: 'var(--ink-soft)',
});

atLegacy('.cell-text', {
    maxWidth: '300px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});

/* 台面「创作流程」面＝十二歩窗并进工作台后照旧窗的排法：列按容器宽自动换行（旧平台只有非台面窗走这条
   auto-fill·`legacy-2.css:54`），不是台面那九列定宽横滚（`shell-legacy-1.css:163`）——不然右边几列被右栏挤到
   要横向滚动才能看到。滚动归台面自己的 `.dscroll`·旧窗那层底部渐隐不复制。 */
atLegacy("body[data-win='desk'][data-mode='flow'] .flowcols", {
    padding: '0 18px',
    columnGap: '30px',
    rowGap: '18px',
    gridTemplateColumns: 'repeat(auto-fill, minmax(232px, 1fr))',
});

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
/* 书库菜单行尾的删书钮（新规则·旧基线那一屏没这一枚）：默认不显形、绝对定位不占行内排布——
   逐字节件 `legacy-2.css:99-106` 的 `.bkrow` 本身带 `position:relative`，所以这一枚挂在哪都不动原来的排布。
   只有带删钮的那几行（`.bkrow-del`）会动：悬停或键盘聚焦到那一行时行尾让出 38px、🗑 才现身；
   按下第一下变成「确认删?」并收起行内读数与标记，第二下才落盘。主书那一行不给删钮·排布一字不动。 */
atLegacy('.bkdel', {
    position: 'absolute',
    right: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'grid',
    placeItems: 'center',
    width: '22px',
    height: '22px',
    padding: '0',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r1)',
    background: 'var(--on)',
    color: 'var(--ink3)',
    font: 'inherit',
    fontSize: 'var(--fs1)',
    lineHeight: '1',
    cursor: 'pointer',
    opacity: '0',
    pointerEvents: 'none',
    transition: 'opacity 0.18s, color 0.18s, border-color 0.18s, background 0.18s',
});

atLegacy('.bkrow-del:hover,\n.bkrow-del:focus-within', {
    paddingRight: '38px',
});

atLegacy('.bkrow-del:hover .bkdel,\n.bkrow-del:focus-within .bkdel', {
    opacity: '1',
    pointerEvents: 'auto',
});

/* 悬停时行内的章数读数收起：名字不被挤成「切书…」，🗑 落在它腾出来的那一块上（标记留在原位）。 */
atLegacy('.bkrow-del:hover span,\n.bkrow-del:focus-within span', {
    display: 'none',
});

atLegacy('.bkdel:hover', {
    color: 'var(--error)',
    borderColor: 'var(--line-todo)',
    background: 'var(--tint-todo)',
});

atLegacy('.bkrow:focus-visible', {
    outline: '1px solid var(--focus-ring)',
    outlineOffset: '1px',
});

/* 已点过第一下的那一行：钮摊开成「确认删?」，行尾让出更宽的一块、「在写／新」标记也收起，
   免得被摊开的钮压在底下（这一态只在二次确认的当口在·落盘与否看得清比读数在不在重要）。 */
atLegacy('.bkdel.armed', {
    width: 'auto',
    padding: '0 8px',
    color: 'var(--error)',
    borderColor: 'var(--line-todo)',
    background: 'var(--tint-todo)',
});

atLegacy('.bkrow.armed', {
    paddingRight: '104px',
});

atLegacy('.bkrow.armed .bkflag', {
    display: 'none',
});
