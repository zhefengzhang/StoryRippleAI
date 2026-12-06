/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**阅读页：只读正文的排版与自己的 Aa 面板**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *
 *  ## M5-4 换符号：这一族的 `.rd-*`（20 条）已迁走
 *  阅读屏的类名换成了编译期符号（`read/read.css.ts`），旧字面量从这里删掉——留着就是永远不会命中的死规则。
 *  这里**只剩 5 条对壳的耦合**：它们选的是壳的类名／id（`.wrap`／`.nav`／`#airail`／`#ctlbtn`／`.uictl`），
 *  要连着外壳一起换符号，留到 M5-4 的壳那一刀〔待做〕。
 *  最后两条（`.tabs`／`#proto-badge a`）不是阅读屏的——顶栏与原型徽标的窄档，按原顺序留在这里。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* ---------- 阅读页：只读正文（不审批、不验收）对壳的耦合 ---------- */
atLegacy('body[data-win="read"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr)',
});
atLegacy('body[data-win="read"] .nav,body[data-win="read"] #airail', {
    display: 'none',
});
atLegacy('body[data-win="read"] .win', {
    position: 'relative',
});
/* 阅读页有自己的排版面板（Aa）：全局「显示 Aa」在这一窗不出现——两个 Aa 并排，读者分不清谁管排版 */
atLegacy('body[data-win="read"] #ctlbtn', {
    display: 'none',
});
/* 阅读面收起字号控件那一条（旧 `body[data-win="read"] #tools.showctl .uictl{display:none}`）已随
   M5-4 迁进 `design-system/displayCtl.css.ts`（同层才比得过已换符号的 `.uictl`）。 */

atLegacy('.tabs', {
    '@media': {
        '(max-width:1000px)': {
            flexWrap: 'wrap',
            rowGap: '2px',
        },
    },
});
atLegacy('#proto-badge a', {
    '@media': {
        '(max-width:1000px)': {
            padding: '5px 9px',
        },
    },
});
