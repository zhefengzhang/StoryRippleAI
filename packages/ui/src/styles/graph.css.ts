/** M5 从 `styles/graph.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 故事图谱屏（C 段新增的唯一一份样式·拼在 staticRows 最后＝层叠顺序最上）。
   限制：只用 tokens.css 声明过的变量（不写十六进制·`ci:arch-css` 判）；逐字节件一个字节不动；
   这里只补「屏内骨架」（工具条／画布／详情／章滑块）与 SVG 里的字与描边，节点配色由 JS 用令牌写。 */
atLegacy('.gv-bar', {
    alignItems: 'center',
    gap: 'var(--s2)',
});

atLegacy('.gv-search,\n.gv-path', {
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r1)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '3px 8px',
});

atLegacy('.gv-search', {
    width: '150px',
});

atLegacy('.gv-path', {
    width: '64px',
});

atLegacy('.gv-search:focus,\n.gv-path:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});

/* 画布：纸面底（不抢节点的色）。高度跟着图的 viewBox 走（不 flex 撑满），下面的详情占剩下的高度。 */
atLegacy('.gv-stage', {
    position: 'relative',
    flex: '0 0 auto',
    maxHeight: '62vh',
    overflow: 'auto',
    background: 'var(--layer)',
    borderBottom: '1px solid var(--line)',
});

atLegacy('.gv-svg', {
    display: 'block',
    width: '100%',
    height: 'auto',
    minHeight: '260px',
});

atLegacy('.gv-svg .gv-label', {
    fontFamily: 'var(--sans)',
    fontSize: '11px',
    fill: 'var(--ink2)',
    pointerEvents: 'none',
});

atLegacy('.gv-svg .gv-edge', {
    strokeLinecap: 'round',
});

atLegacy('.gv-svg .gv-edge.on', {
    stroke: 'var(--accent)',
});

atLegacy('.gv-svg .gv-node circle', {
    cursor: 'pointer',
    transition: 'r 120ms ease-out',
});

atLegacy('.gv-svg .gv-node:hover circle', {
    stroke: 'var(--ink)',
});

/* 选中的那个节点：描边加粗一档（其余降到 18% 透明·高亮的另一半）。 */
atLegacy('.gv-svg .gv-node.sel circle', {
    stroke: 'var(--ink)',
    strokeWidth: '2.5',
});

/* 搜索命中：脉动一次（`animation` 只跑一遍·不做持续动画）。 */
atLegacy('.gv-svg .gv-node circle.hit', {
    animation: 'gv-pulse 900ms ease-out 1',
});

globalKeyframes('gv-pulse', {
    '0%': {
        stroke: 'var(--accent)',
        strokeWidth: '4',
    },
    '100%': {
        stroke: 'var(--on)',
        strokeWidth: '1',
    },
});

atLegacy('.gv-svg .gv-group-name', {
    fontFamily: 'var(--sans)',
    fontSize: '13px',
    fontWeight: '600',
});

atLegacy('.gv-svg .gv-group-count', {
    fontFamily: 'var(--mono)',
    fontSize: '11px',
});

/* 悬停边的浮签（`hidden` 收掉·只在悬停时出现）。 */
atLegacy('.gv-tip', {
    position: 'absolute',
    zIndex: '3',
    maxWidth: '320px',
    padding: '4px 8px',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r1)',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontSize: 'var(--fs1)',
    lineHeight: '1.5',
    pointerEvents: 'none',
    transform: 'translate(-50%, 6px)',
});

/* 链路逐跳明细（`path` 模式才显示）。 */
atLegacy('.gv-route', {
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    color: 'var(--ink2)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.8',
});

/* 详情：复用 `.md` 那一套渲染（剩下的高度全给它，内部自己滚）。 */
atLegacy('.gv-detail', {
    flex: '1 1 auto',
    minHeight: '0',
    overflow: 'auto',
    borderTop: '1px solid var(--line)',
});

atLegacy('.gv-detail .md', {
    padding: 'var(--s3) var(--s4)',
});

/* 伏笔台账（详情面板里那一屏）：不是事实档，按行摆键值与拍清单。 */
atLegacy('.gv-foreshadow', {
    padding: 'var(--s3) var(--s4)',
});

atLegacy('.gv-foreshadow h2', {
    margin: '0 0 var(--s2)',
    fontFamily: 'var(--serif)',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});

atLegacy('.gv-foreshadow h3', {
    margin: 'var(--s3) 0 var(--s1)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});

atLegacy('.gv-fsrow', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'baseline',
    padding: '3px 0',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    lineHeight: '1.7',
});

atLegacy('.gv-fsrow b', {
    flex: '0 0 auto',
    minWidth: '4em',
    color: 'var(--ink3)',
    fontWeight: '600',
});

atLegacy('.gv-foreshadow ul', {
    margin: '0',
    paddingLeft: '1.2em',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    lineHeight: '1.7',
});

/* 章滑块：底部常驻（拖一下＝`asOf` 重取）。 */
atLegacy('.gv-slider', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s3)',
    padding: 'var(--s2) var(--s4)',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer2)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});

atLegacy('.gv-chapter', {
    minWidth: '56px',
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
});

atLegacy('.gv-range', {
    flex: '1',
    accentColor: 'var(--seal)',
});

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

/* 未定那一行：斜体问句（带一条左侧虚线，跟事实条区分开）。 */
atLegacy('.lf-fact-host .md p:has(.ops),\n.gv-detail .md p:has(.ops)', {
    padding: '5px 0 5px 10px',
    borderLeft: '2px dashed var(--line2)',
});

/* ── 世界观测屏：一封 JSON 档铺在整行 ──
   注意：`legacy-2.css` 有一条 `body:not([data-win="desk"]) .panel{padding:0}`，
   特异度比单纯一个类高，所以这里必须同样带上 `body…` 前缀才压得住（否则内容顶到左右边缘）。 */
atLegacy("body:not([data-win='desk']):not([data-win='read']) .cols > .panel.panel-fact", {
    gridColumn: '1 / -1',
    padding: 'var(--s4) var(--s5) var(--s5)',
});

atLegacy('.lf-fact-host', {
    minWidth: '0',
});

atLegacy('.lf-fact-host .md', {
    padding: '0',
    overflow: 'visible',
    fontSize: 'var(--fs2)',
});

/* 档头：名字大一号 + 一行别名（与下面的条目拉开层次）。 */
atLegacy('.lf-fact-host .md > h2', {
    fontSize: 'var(--fs4)',
    fontWeight: '600',
    letterSpacing: '0.01em',
    margin: '0 0 var(--s2)',
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    flexWrap: 'wrap',
});

/* 小节标题（事实／未定／语言腔调…）：小字间距展开，不当大标题用。 */
atLegacy('.lf-fact-host .md > h3', {
    margin: 'var(--s4) 0 var(--s2)',
    fontSize: 'var(--fs2)',
    fontWeight: '600',
    color: 'var(--ink3)',
    letterSpacing: '0.06em',
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
});

atLegacy('.lf-fact-host .md > h3 .ops', {
    marginLeft: 'auto',
});

atLegacy('.lf-fact-host .md > p', {
    maxWidth: '92ch',
    lineHeight: '1.8',
});

/* ── 世界观屏顶工具条（右侧一枚「新建世界观」）与新建弹窗 ── */
atLegacy('.lf-bar', {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 'var(--s2)',
    padding: '0 0 var(--s3)',
    borderBottom: '1px solid var(--line)',
    marginBottom: 'var(--s3)',
});

atLegacy('.ne-mask', {
    position: 'fixed',
    inset: '0',
    zIndex: '70',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--shade)',
});

atLegacy('.ne-box', {
    width: 'min(560px, 92vw)',
    maxHeight: '86vh',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--s3)',
    padding: 'var(--s4) var(--s5)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer)',
    boxShadow: '0 18px 48px var(--shade)',
});

atLegacy('.ne-head', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    fontSize: 'var(--fs4)',
    fontWeight: '600',
    color: 'var(--ink)',
});

atLegacy('.ne-head .act', {
    marginLeft: 'auto',
});

atLegacy('.ne-row', {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});

atLegacy('.ne-row input,\n.ne-row textarea,\n.ne-row select', {
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r1)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    lineHeight: '1.7',
    padding: '7px 10px',
    resize: 'vertical',
});

atLegacy('.ne-row input:focus,\n.ne-row textarea:focus,\n.ne-row select:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});

atLegacy('.ne-error', {
    padding: '6px 10px',
    borderLeft: '3px solid var(--seal)',
    background: 'var(--accent-soft)',
    borderRadius: 'var(--r1)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
});

atLegacy('.ne-foot', {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 'var(--s2)',
});
