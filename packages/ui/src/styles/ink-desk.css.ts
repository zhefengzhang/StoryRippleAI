/** 旧平台「纸墨」层（手写件·令牌与纸面·逐字节搬进来）——这一段装的是**工作台留白、台本段的斜体与主题色淡底、曲线下方暖墨面与选中拍**。
 *  由 `ink.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 工作台：留白是结构 ---------- */
/* 卡内结构那一族（旧 `.bi-h`／`.bi-id`／`.bi-ti`／`.bi-syn`／`.bi-time`／`.bi-fold` 及 `b`／`span`／`:hover`／
   `span[data-fold="dlg"]`、`.bi-dl`／`.bi-who` 及 `.did`／`.dv.spk`／`.dv.to`／`.man`／`.bi-say`）已随 M5-4
   换符号迁进 `desk/deskBeats.css.ts`：屏件按四份过渡件叠完的最末生效值写（不是某一份的原样）。 */
/* `.bi-prose .para .tx` 已删（`bi-prose` 零产出者）。 */
atLegacy('.dcurve', {
    vars: {
        '--cvpad': '22px',
    },
    background: 'transparent',
    padding: '10px var(--cvpad) 6px',
    flex: '0 0 auto',
    overflow: 'hidden',
});
atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});
/* 张力曲线那一族（旧 `.cv-line`／`.cv-area`／`.cv-wash-a`／`.cv-wash-b`／`.cv-pt` 及 `.ok`／`.cur`／
   `.ok.cur`／`.cv-badge`／`.cv-blab`／`.cv-grid`／`.cv-batch`／`.cv-lab`／`.cv-key`）已随 M5-4 换符号
   迁进 `desk/deskCurve.css.ts`：产出者在 `desk/deskCurve.ts`（innerHTML）与 `desk/deskPanel.ts`（图例），
   查询点 `.closest('.cv-pt')` 也跟着换符号。本件只留 `.dcurve::after`（图窗下边缘·不属 `.cv-*` 族）。 */
/* 曲线图窗口的下边缘：与曲线图区域同宽的一条琥珀边缘色（两头不渐隐）*/
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad)',
    right: 'var(--cvpad)',
    bottom: '0',
    height: '2px',
    background: 'var(--amber)',
    opacity: '.85',
});
/* 曲线族剩下的几条（`.cv-pt` 及三档状态、`.cv-badge`／`.cv-blab`／`.cv-grid`／`.cv-batch`／`.cv-lab`／
   `.cv-key`）同上、已迁进 `desk/deskCurve.css.ts`。 */
/* `.dtbar` 的 `padding:10px 26px` 已删：换符号后旧字面量不再命中（屏件 `desk/deskBar.css.ts` 按生效值写
   `5px 14px`——本件那一条在层内被后面的 `desk.css` 压过、从来没落到过台面上）。 */
/* 选章条胶囊一族（旧 `.cchip` 及 `:hover`／`.cdot`／四个章态小点／`.on`）已随 M5-4 换符号迁进
   `desk/deskChaps.css.ts`：屏件按叠完的最终生效值写（小点尺寸取 `desk.css` 在后头压过的 5px／marginRight 6px·
   不是本件的 6px／7px）。 */
/* `.cchip .ccnt` 已删（`ccnt` 零产出者、页面实测 0）。 */
