/** M5 从 `styles/assetsCard.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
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
/* 卡头读数那一族（旧 `#acmeta .am-lib`／`.am-slash`／`.am-area`／`.am-tag`／`.am-kv` 及 `> i`／`> b`
   及 `> b.clip`／`> b.none`／`.am-state` 及 `> b` 及三档 `[data-area=…]`·共 16 条）已随 M5-4
   换符号迁进 `assets/assetsView.css.ts`（同一功能域·不另开件）。`#acmeta` 是 id、`data-area` 的中文值与
   短名 `clip`／`none` 都是不换的宿主·屏件里只换类名段。 */

/* 卡面正文顶上那 12px（`#acbody > .md`）已随 M5-4 换符号迁进 `assets/assetsDocSheet.css.ts`：
   它要连层一起搬（旧层那条赢不过 `components` 层里的容器·层序高于特异性）。 */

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
