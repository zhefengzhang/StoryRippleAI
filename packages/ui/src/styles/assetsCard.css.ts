/** M5 从 `styles/assetsCard.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 资产卡抽屉（`#acard`）自己这一层。
   卡头一行（`.sh`）里同时摆：卡名 → 种类下拉 → 归属与检索轴（`#acmeta`）→ 准入状态 → ✕。
   这一段在 `.sh` 内部，所以不再自带底色与分隔线（那两条由逐字节件的 `.sh` 给），只做排版与颜色。
   颜色只吃已声明的令牌（`--ok`／`--warn`／`--todo` 与它们的 `--line-*` 描边）。 */
/* 卡头里的这一段：跟在卡名与种类下拉后面，与它们同一基线。 */
atLegacy('#acmeta', {
    display: 'inline-flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '4px var(--s3)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.5',
    color: 'var(--ink2)',
    minWidth: '0',
});

atLegacy('#acmeta[hidden]', {
    display: 'none',
});

/* 归属：库 / 区，读成一枚面包屑（库重一档、区与斜线退一档）。 */
atLegacy('#acmeta .am-lib', {
    color: 'var(--ink)',
});

atLegacy('#acmeta .am-slash', {
    color: 'var(--line2)',
    margin: '0 -2px',
});

atLegacy('#acmeta .am-area', {
    color: 'var(--ink2)',
});

/* 类别：一枚细标签（有值才出）。 */
atLegacy('#acmeta .am-tag', {
    padding: '0 7px',
    border: '1px solid var(--line2)',
    borderRadius: '3px',
    fontSize: 'var(--fs1)',
    lineHeight: '17px',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});

/* 弱键值：标签小一号退一档，值与正文同色。 */
atLegacy('#acmeta .am-kv', {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: '5px',
    whiteSpace: 'nowrap',
});

atLegacy('#acmeta .am-kv > i', {
    fontStyle: 'normal',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '0.04em',
});

atLegacy('#acmeta .am-kv > b', {
    fontWeight: '400',
    color: 'var(--ink)',
});

/* 值太长（别名一多）在这一格内省略，整句进悬停提示。 */
atLegacy('#acmeta .am-kv > b.clip', {
    maxWidth: '180px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});

/* 空值：只摆一枚淡色的「未记」，不抢眼。 */
atLegacy('#acmeta .am-kv > b.none', {
    color: 'var(--ink3)',
});

/* 准入状态：一枚有色胶囊（圆点＋短词，整句口径在悬停提示上）。 */
atLegacy('#acmeta .am-state', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '1px 9px',
    border: '1px solid var(--line2)',
    borderRadius: '99px',
    fontSize: 'var(--fs1)',
    lineHeight: '17px',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});

atLegacy('#acmeta .am-state > b', {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--ink3)',
});

atLegacy("#acmeta .am-state[data-area='已入文']", {
    borderColor: 'var(--line-ok)',
    background: 'rgba(55, 112, 76, 0.1)',
    color: 'var(--ok)',
});

atLegacy("#acmeta .am-state[data-area='已入文'] > b", {
    background: 'var(--ok)',
});

atLegacy("#acmeta .am-state[data-area='待入文']", {
    borderColor: 'var(--line-warn)',
    background: 'rgba(150, 101, 28, 0.1)',
    color: 'var(--warn)',
});

atLegacy("#acmeta .am-state[data-area='待入文'] > b", {
    background: 'var(--warn)',
});

atLegacy("#acmeta .am-state[data-area='候选']", {
    borderColor: 'var(--line-todo)',
    background: 'rgba(168, 67, 58, 0.09)',
    color: 'var(--todo)',
});

atLegacy("#acmeta .am-state[data-area='候选'] > b", {
    background: 'var(--todo)',
});

/* 卡面正文顶上留一口气：第一张 `.fentry` 不贴着卡头那条线。 */
atLegacy('#acbody > .md', {
    paddingTop: '12px',
});

/* 卡头里的种类下拉：宽度跟着最长那一项，不撑满一行。 */
atLegacy('#ac-type', {
    width: 'auto',
    minWidth: '76px',
    maxWidth: '120px',
    padding: '2px 4px',
    fontSize: 'var(--fs2)',
});

atLegacy('#ac-type:disabled', {
    color: 'var(--ink3)',
});
