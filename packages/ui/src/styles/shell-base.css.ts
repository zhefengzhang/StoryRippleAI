/** 旧外壳基础 CSS（旧平台 `tools/platform_page.py` 里的样式串）拆成的两件之一——逐字节移植。
 *  这一段＝外壳（顶栏／左栏／抽屉／状态条）与动画。全仓唯一的一条 `!

/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**外壳基础：根元素令牌与底色、盒模型、html/body、滞动条隐藏、body 网格骶架**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 旧 `:root` 那一大块已删：它是一套深色主题的值（`--bg:#0c1015`／`--ink:#e6edf3`…）·在新形态下
   被 `tokens` 层的浅色主题整个压住·页面上从没生效过（实测生效值就是契约那一套 oklch 浅色）。
   本件余下的是结构规则（`*`／`html,body`／滚动条…）·照旧。 */
/* `*` 的 `boxSizing` 与滚动条隐藏在本件重复了三遗（`base.css.ts` 里已经有一条同层同名的）·
   M6-4b 去重：同一层里逐字相同的副本删掉不改变生效值（留 `base.css.ts` 那一份）。
   下面只留 `html,body` 与 `::-webkit-scrollbar`（两条各自唯一·且与 `*::-webkit-scrollbar` 不是同一条）。 */
atLegacy('html,body', {
    margin: '0',
    height: '100%',
    scrollbarWidth: 'none',
});
atLegacy('::-webkit-scrollbar', {
    width: '0',
    height: '0',
    display: 'none',
});
atLegacy('body', {
    background: 'var(--bg)',
    color: 'var(--ink)',
    font: '15px/1.7 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
    display: 'grid',
    gridTemplateRows: 'auto auto 1fr auto',
});
atLegacy('a', {
    color: 'inherit',
});
atLegacy(`.${hostClass.top}`, {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s4)',
    padding: '10px var(--s5)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy(`.${hostClass.brand}`, {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: 'var(--fs3)',
});
atLegacy(`.${hostClass.brand} .${hostClass.mark}`, {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    background: 'linear-gradient(135deg,var(--accent),#8c3a22)',
    display: 'grid',
    placeItems: 'center',
    fontWeight: '700',
    color: '#fff',
});
atLegacy(`.${hostClass.brand} b`, {
    fontSize: 'var(--fs4)',
    letterSpacing: '.02em',
});
atLegacy(`.${hostClass.brand} span`, {
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    display: 'block',
});
atLegacy(`.${hostClass.tabs}`, {
    display: 'flex',
    gap: '2px',
    flexWrap: 'wrap',
});
atLegacy('.tab', {
    background: 'none',
    border: '1px solid transparent',
    color: 'var(--ink2)',
    padding: '6px 12px',
    borderRadius: '99px',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    cursor: 'pointer',
});
atLegacy('.tab:hover', {
    color: 'var(--ink)',
    background: 'var(--layer3)',
});
atLegacy('.tab.on', {
    color: '#fff',
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
});
atLegacy(`.${hostClass.tools}`, {
    marginLeft: 'auto',
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    flexWrap: 'wrap',
});
/* 读数胶囊那一族（旧 `.pill`／`.pill b`／`.pill.warn`）已随 M5-4 换符号迁进 `design-system/pill.css.ts`：
   本件那份排版被纸墨层（`ink-paper`·在层内排在后）压过·屏件按叠加后的生效值写（圆角 2px 而非 99px）。 */
