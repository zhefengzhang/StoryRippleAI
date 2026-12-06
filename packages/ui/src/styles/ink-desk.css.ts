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
atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--amber)',
    strokeWidth: '1.6',
});
/* 曲线下方：一层往下渐隐的暖墨面 */
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});
atLegacy('.cv-wash-a', {
    stopColor: 'var(--amber)',
    stopOpacity: '.26',
});
atLegacy('.cv-wash-b', {
    stopColor: 'var(--amber)',
    stopOpacity: '.07',
});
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
atLegacy('.cv-pt', {
    fill: 'var(--amber)',
});
atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});
/* 当前被选中的拍：柔和的夕阳黄昏色（与已验收的绿、未验收的赭墨区分开）*/
atLegacy('.cv-pt.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--amber)',
    strokeWidth: '1.4',
    filter: 'drop-shadow(0 0 5px rgba(224,163,90,.7))',
});
atLegacy('.cv-pt.ok.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--ok)',
    strokeWidth: '1.6',
});
atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});
atLegacy('.cv-blab', {
    fill: 'var(--bg)',
    fontSize: '9px',
});
atLegacy('.cv-grid', {
    stroke: 'var(--line)',
});
atLegacy('.cv-batch', {
    stroke: 'var(--line2)',
    strokeDasharray: '2 4',
});
atLegacy('.cv-lab', {
    fill: 'var(--ink3)',
    fontSize: '10px',
    fontFamily: 'var(--sans)',
});
atLegacy('.cv-key', {
    display: 'inline-flex',
    gap: '5px',
    alignItems: 'center',
    marginRight: '14px',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
/* `.dtbar` 的 `padding:10px 26px` 已删：换符号后旧字面量不再命中（屏件 `desk/deskBar.css.ts` 按生效值写
   `5px 14px`——本件那一条在层内被后面的 `desk.css` 压过、从来没落到过台面上）。 */
/* 选章条胶囊一族（旧 `.cchip` 及 `:hover`／`.cdot`／四个章态小点／`.on`）已随 M5-4 换符号迁进
   `desk/deskChaps.css.ts`：屏件按叠完的最终生效值写（小点尺寸取 `desk.css` 在后头压过的 5px／marginRight 6px·
   不是本件的 6px／7px）。 */
/* `.cchip .ccnt` 已删（`ccnt` 零产出者、页面实测 0）。 */
