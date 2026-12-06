/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小对话框（新章／新拍／新段）与骨架面的视图切换、待创建拍行**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 小对话框：新章／新拍／新段共用 */
/* 小对话框那一族（旧 `.mkmask`／`.mkdlg` 及 `h3`／`.mk-sub`／`.mk-in` 及 `:focus`／`.mk-acts`·共 7 条）
   已随 M5-4 换符号迁进 `design-system/mkDialog.css.ts`（共用微件·按已裁定归属进设计系统）：
   产出者只有 `common/mkDialog.ts`。字号两条（`h3`／`.mk-in`）在屏件里引同一个标尺·
   `fontScale.css.ts` 里相应条目同步摘掉。下面两条零挂点（`.mkdlg.wide` 与 `.mkdlg textarea.mk-in`·
   `mkDialog.ts` 只建 `input`、不带 `wide`）按口径不搬死样式、留在本件等接上产出者时一起换。 */
/* `.mk-in:focus` 与 `.mk-acts` 同上、已迁进 `design-system/mkDialog.css.ts`。 */
/* 待创建拍（选定骨架自带拍号与标题） */
atLegacy('.dfill-h', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: '10px',
    margin: '16px 2px 8px',
});
atLegacy('.dfill-h b', {
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '400',
    color: 'var(--ink)',
});
atLegacy('.dfill-h span', {
    flex: '1 1 240px',
    fontSize: '12px',
    lineHeight: '1.65',
    color: 'var(--ink3)',
});
atLegacy('.dfill-h .act', {
    flex: '0 0 auto',
});
/* 卡的排版与状态（旧 `.bitem.fill` 及 `:hover`／`.done`／`.done:hover`）已随 M5-4 换符号迁进
   `desk/deskBeats.css.ts`（`beatCard`＋`fillCard`）。本件剩下的 `.bitem.fill .bi-*` 那组（卡内结构）
   归下一刀。 */
/* 骨架面顶部那条视图切换带（骨架选择 ↔ 待生成剧情） */
atLegacy('.skbar', {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    margin: '0 0 12px',
    padding: '0 2px',
});
atLegacy('.skbar>span', {
    flex: '1 1 auto',
    minWidth: '0',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});
atLegacy('.skfill', {
    marginTop: '2px',
});
/* 待创建拍行上那几条（旧 `.bitem.fill .bi-acts .bi-ai` 及 `svg`、`.bitem.fill .bi-ti`、
   `.bitem.fill .bi-h .bi-acts`）已补回 `desk/deskBeats.css.ts`：`.bitem` 换符号后本件这几条
   按字面量写、在页面上命不中（实测旧 `.bitem.fill`=0）·属于换符号时漏改的引用。 */
/* 卡内动作排与引用钮那一闭环（旧 `.bitem.fill .bi-h .bi-acts`、其中 `.act`、`.bitem .bi-acts .bi-ai`
   及 `svg`、`.bitem.fill .bi-syn` 及 `.synv`、`.bitem.fill.done .bi-ti`、`.bi-land`）已随 M5-4 换符号
   整体迁进 `desk/deskBeats.css.ts`：必须一起搬·因为 `.bi-acts .act`（2 个类）与 `.bi-ai`（3 个类）
   靠特异性互相压·只搬其中一层到 `components` 层就会改变胜负（实测：AI 钮被压成 28px）。
   旧注释也说明这一点：「AI 钮要装得下图标＋两个字·上游 .bi-acts .act 是 28px 方钮口径·会把 AI 顶到框外」。 */
/* `.bi-wait`（等待项中性态）已删：零产出者、页面实测 0。 */
/* `.mkdlg.wide` 与 `.mkdlg textarea.mk-in` 也已删：两条零挂点的死规则（`common/mkDialog.ts` 只建
   单行 `input`、不带 `wide`·全仓零产出者、页面实测 0）。`mkDialog` 本体已迁进
   `design-system/mkDialog.css.ts`·将来真要宽版／多行草稿位时在屏件里重写（值在 git 历史里）。
   由 `ci:arch` 的失效引用闸门证实并拓出。 */
/* 旧「补位修正」块（`.fill-fix` 及 `b`／`span`）与 `.fill-lb` 已删：零产出者、页面实测 0。 */
