/** M5 从 `styles/graph.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 故事图谱屏本屏的规则已全部迁进 `graph/graphView.css.ts`（M5-4 换符号）：工具条、画布与画布里的
   SVG 元素（标签／边／节点／分组）、悬停浮签、链路逐跳明细、详情、伏笔台账、章滑块。
   本件剩下的是**寄居在这里的共用族**（`.fv-*` 就地编辑面、`.fentry*` 事实条、`.md …  .ops` 档面动作钮），
   它们不属本屏，归「共用件」那一刀。 */

/* 按条改的就地面（`assets/factEdits.ts` 造·资产卡与图详情共用）：
   一条事实／一条未定就在地改，输入控件走纸面令牌。 */
/* 事实就地编辑面那一族（旧 `.fv-holder`／`.fv-edit`／`.fv-row` 及 `> span`／`.fv-acts`／`.fv-area`）
   已随 M5-4 换符号迁进 `common/factEdits.css.ts`：产出者只有 `common/factEdits.ts`
   （连那两处按 `.fv-holder` 清的查询点一起换）。下面只留两条带输入框／下拉的·原因见那两条的注。 */

/* 本族剩下的五条（含两条带输入框／下拉的组合选择器）都已迁进 `common/factEdits.css.ts`：
   组合选择器在屏件里拆成 `${row} input, ${row} select` 两条尾段、同层同先后·胜负不变。 */

/* `.fv-area` 与 `.fv-area:focus` 也已迁进 `common/factEdits.css.ts`（本族到此清完）。 */

/* 一条事实右侧的「改／删」：常显但收敛（淡到不抢正文），悬停／聚焦到满；
   不能只做悬停才显——不给提示的话没人知道可以改。 */
atLegacy('.md .panel .ops,\n.md p .ops', {
    display: 'inline-flex',
    gap: '2px',
    marginLeft: 'var(--s2)',
    opacity: '0.45',
    transition: 'opacity 120ms ease-out',
});

atLegacy('.md .panel:hover .ops,\n.md .panel:focus-within .ops,\n.md p:hover .ops,\n.md p:focus-within .ops', {
    opacity: '1',
});

atLegacy('.md .panel .ops,\n    .md p .ops', {
    '@media': {
        '(hover: none)': {
            opacity: '1',
        },
    },
});

/* ── 事实条（资产卡与世界观测屏共用·`docView.ts` 的 `appendFactEntry` 产出）──
   一条事实＝一张矮卡：左边缘一条可见档色条、字段名粗一号、徽标与改／删靠右、正文下一行。
   这里只管排版；颜色由 JS 用令牌写到 `border-left-color` / 徽标上（`written` 不上色）。 */
/* 事实条那一族（旧 `.fentry`／三条 `[data-visibility=…]`／`.fentry-head`／`-key`／`-tag`／`-value`／`-cite`·
   共 8 条）已随 M5-4 换符号迁进 `design-system/factEntry.css.ts`：产出者是共用件 `common/docView.ts`·
   资产卡抽屉／世界観观测屏／图谱详情三处共用·按已裁定归属进设计系统。引用行的字号一条同步搬进屏件
   （从 `fontScale.css.ts` 的清单里摘出这一成员）。本件至此不再寄居共用族。 */

/* ── 世界观屏（工具条、结构化档的档面、新建弹窗）已迁进 `library/libraryView.css.ts`（M5-4 换符号）。
   原本这 17 条寄在本件里（本件是「故事图谱屏」的过渡件）：现在按屏归屏，其中
   `body:not([data-win='desk']):not([data-win='read']) .cols > .panel.panel-fact` 那条的
   `body…` 前缀去掉了——屏件在 `components` 层，天然压得住 `legacy-2` 的 `.panel{padding:0}`。 */
