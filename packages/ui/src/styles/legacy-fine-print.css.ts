/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小字债收尾：键盘提示／品牌行／原型徽标抬到 12px**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 小字债：键盘提示／品牌行／原型徽标抬到 12px（生成件里是 10–11px，定稿后回写 platform.css） */
/* `.kbd` 已随 M5-4 换符号迁进 `design-system/kbd.css.ts`（本件那 12px 与 `shell-feedback` 的本体、
   `ink-paper` 的 sans 已在屏件里按产物先后合成一条）。 */
atLegacy('.brand span', {
    fontSize: '12px',
});
atLegacy('#proto-badge', {
    fontSize: '12px',
});
atLegacy('.dcurve', {
    flex: '0 0 auto',
    position: 'relative',
    zIndex: '1',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    padding: '6px var(--cvpad, 12px) 2px',
    overflow: 'hidden',
});
atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});
atLegacy('.dscroll', {
    flex: '1 1 auto',
    minHeight: '0',
    overflow: 'auto',
    position: 'relative',
    zIndex: '0',
    background: 'var(--bg)',
});
atLegacy('.dcurve-h', {
    fontSize: 'var(--fs1)',
    letterSpacing: '.1em',
    color: 'var(--ink3)',
    marginBottom: '4px',
});
atLegacy('#d-svg', {
    width: '100%',
    display: 'block',
    cursor: 'crosshair',
});
atLegacy('.cv-grid', {
    stroke: '#242e39',
    strokeWidth: '1',
});
atLegacy('.cv-batch', {
    stroke: '#33404e',
    strokeWidth: '1',
    strokeDasharray: '3 3',
});
atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--accent)',
    strokeWidth: '2',
});
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});
atLegacy('.cv-wash-a', {
    stopColor: 'var(--accent)',
    stopOpacity: '.22',
});
atLegacy('.cv-wash-b', {
    stopColor: 'var(--accent)',
    stopOpacity: '.02',
});
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad, 12px)',
    right: 'var(--cvpad, 12px)',
    bottom: '0',
    height: '2px',
    background: 'var(--accent)',
    opacity: '.6',
});
atLegacy('.cv-pt', {
    fill: 'var(--accent)',
    cursor: 'pointer',
});
atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});
atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});
atLegacy('.cv-blab', {
    fill: '#1b1206',
    fontSize: '9px',
});
atLegacy('.cv-lab', {
    fill: '#7b8899',
    fontSize: '10px',
});
atLegacy('.dscroll', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
});
atLegacy('.dempty', {
    padding: 'var(--s5)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
});
/* 卡的排版与分批线（旧 `.bitem`、`.bitem.gstart`）已随 M5-4 换符号迁进 `desk/deskBeats.css.ts`·
   屏件按两组同名规则叠完的最末生效值写。 */
/* `.bitem.cur`（选中态的渐隐暖底＋朱印）已随 M5-4 换符号迁进 `desk/deskBeats.css.ts`（`beatCard`）·
   屏件按叠完的生效值写（`inset 4px var(--seal)` 与那条 seal-mark 渐隐·不是本件的 3px／accent-soft）。 */
/* 卡内结构那一族（旧 `.bi-batch`／`.bi-h`／`.bi-id`／`.bi-ti`／`.bi-tens` 及 `i`／`i.on`／`.bi-acts`／
   `.bi-syn .synv`／`.bi-dl`／`.bi-who` 及 `.did`／`.dv`／`.man`／`.bi-say` 及 `.dv`）已随 M5-4 换符号迁进
   `desk/deskBeats.css.ts`：屏件按四份过渡件叠完的最末生效值写（本件那组字号／颜色／虚线底边
   已被后面的纸墨层压掉）。本件剩下的 `.dpen` 两档是共用微件、不在这一族里。 */
atLegacy('.dpen', {
    opacity: '.45',
    width: '22px',
    padding: '1px 4px',
    fontSize: '10px',
    lineHeight: '1.4',
});
atLegacy('.dpen:hover', {
    opacity: '1',
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});

/* `.bi-prose .para` 与 `.bi-p` 已删（零产出者·页面实测 0）：旧「批注展开块」里的正文段。 */
atLegacy('textarea.inl,input.inl', {
    width: '100%',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    borderRadius: 'var(--r2)',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    padding: '6px 8px',
    boxSizing: 'border-box',
});
