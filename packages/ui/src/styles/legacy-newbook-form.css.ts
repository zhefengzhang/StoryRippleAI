/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**新建作品：入口与作品信息表单（含取色器）**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 书库底部「新建作品」那一行（`.bknewgo`／`.bknewtx`／`.bknewar`）已迁进 `shell/bookPop.css.ts`
   （M5-4 换符号）：它与书库菜单同一族、同一个产出者（`shell/bookPop.ts`）。 */

/* ---------- 新建作品：作品信息表单（照起点／番茄的建书页） ---------- */
/* 这一族**已全部迁出**（M5-4 换符号·分两半做完）：
   · 壳与封面（`.nbk`／`.nbk-card`／`.nbk-h` 及 `b`／`em`／`.nbk-x` 及 `:hover`／`.nbk-body`／`.nbk-left`／
     `.nbk-cov` 及 `::after`／`b`／`.nbk-ca`／`em`／`.nbk-covtools`，含 `max-width:660px` 那组响应式）
     → `common/newBookCard.css.ts`；
   · 封面选色与右半表单（`.nbk-swatches`／`.nbk-sw`／`.nbk-swc` 及 `i`／`input`／`.nbk-up` 及 `em`／`:hover`／
     `.nbk-right`／`.nbk-f` 及 `>span`／`>em`／`.inl`／`.nbk-req`／`.nbk-areaf` 及 `>span`／`>em`／`textarea`／
     `.nbk-seg`／`.nbk-sb` 及 `:last-child`／`:hover`／`.on`／`.nbk-chips`／`.nbk-chip` 及 `:hover`／`.on`／
     `.nbk-count`／`.nbk-f2`／`.nbk-err`）→ `common/newBookForm.css.ts`。
   卡片里那三枚「选文件…／选择…」钮不再挂跨屏共用类 `act stbtn`：旧规则
   `body:not([data-win=desk]):not([data-win=read]) .stbtn{border:0;border-bottom:1px dashed …}` 本意是给
   窗内状态徽标去框，但卡片是全局弹层，从批注／世界观等窗点开时会被它扫到，导致「从工作台打开有框、
   从别的窗打开就没框」（负责人 2026-12-05 指出）。现在用卡片专属符号 `pickBtn`，窗级规则命不到。
   本件只剩下面这一条不属于 `.nbk-*` 的提示条层级规则。 */
atLegacy(`.${hostClass.toast}`, {
    zIndex: '200',
});
