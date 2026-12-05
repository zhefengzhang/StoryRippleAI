/** M5 从 `styles/graph.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 故事图谱屏本屏的规则已全部迁进 `graph/graphView.css.ts`（M5-4 换符号）：工具条、画布与画布里的
   SVG 元素（标签／边／节点／分组）、悬停浮签、链路逐跳明细、详情、伏笔台账、章滑块。
   本件剩下的是**寄居在这里的共用族**（`.fv-*` 就地编辑面、`.fentry*` 事实条、`.md …  .ops` 档面动作钮），
   它们不属本屏，归「共用件」那一刀。 */

/* 按条改的就地面（`assets/factEdits.ts` 造·资产卡与图详情共用）：
   一条事实／一条未定就在地改，输入控件走纸面令牌。 */
atLegacy('.fv-holder', {
    marginBottom: 'var(--s3)',
});

atLegacy('.fv-edit', {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--s2)',
    padding: 'var(--s3)',
    border: '1px solid var(--accent)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer3)',
});

atLegacy('.fv-row', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink3)',
});

atLegacy('.fv-row > span', {
    minWidth: '44px',
});

atLegacy('.fv-row input,\n.fv-row select', {
    flex: '1',
    minWidth: '0',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r1)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '3px 8px',
});

atLegacy('.fv-row input:focus,\n.fv-row select:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});

atLegacy('.fv-acts', {
    display: 'flex',
    gap: 'var(--s2)',
});

atLegacy('.fv-area', {
    width: '100%',
    minHeight: '96px',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r1)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    lineHeight: '1.7',
    padding: '8px 10px',
    resize: 'vertical',
});

atLegacy('.fv-area:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});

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
atLegacy('.fentry', {
    border: '1px solid var(--line)',
    borderLeft: '3px solid var(--line2)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer2)',
    padding: '9px 12px 10px',
    margin: '0 0 7px',
    boxShadow: 'none',
});

atLegacy(".fentry[data-visibility='author-only']", {
    background: 'var(--accent-soft)',
});

atLegacy('.fentry-head', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    minWidth: '0',
});

atLegacy('.fentry-key', {
    fontFamily: 'var(--mono)',
    fontSize: 'var(--fs1)',
    fontWeight: '600',
    letterSpacing: '0.02em',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});

atLegacy('.fentry-tag', {
    marginLeft: 'auto',
    flex: '0 0 auto',
});

atLegacy('.fentry-value', {
    marginTop: '5px',
    fontSize: 'var(--fs2)',
    lineHeight: '1.72',
    color: 'var(--ink2)',
    overflowWrap: 'anywhere',
});

atLegacy(
    ".fentry[data-visibility='author-only'] .fentry-value,\n.fentry[data-visibility='to-reveal'] .fentry-value,\n.fentry[data-visibility='undecided'] .fentry-value",
    {
        color: 'var(--ink)',
    }
);

atLegacy('.fentry-cite', {
    marginTop: '4px',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    opacity: '0.85',
});

/* ── 世界观屏（工具条、结构化档的档面、新建弹窗）已迁进 `library/libraryView.css.ts`（M5-4 换符号）。
   原本这 17 条寄在本件里（本件是「故事图谱屏」的过渡件）：现在按屏归屏，其中
   `body:not([data-win='desk']):not([data-win='read']) .cols > .panel.panel-fact` 那条的
   `body…` 前缀去掉了——屏件在 `components` 层，天然压得住 `legacy-2` 的 `.panel{padding:0}`。 */
