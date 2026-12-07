/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**工作台正文面与阅读预览的层条（`.pv-*` 一族）**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 工作台正文面的读数条那一族（旧 `.pv-layer` 及 `-k`／`-m`／`b`／`.act`／`.stale` 变体）已随 M5-4 换符号
   迁进 `desk/deskProse.css.ts`。本件当初是「回退页兜底」的一份、与 `legacy-review-faces` 逐字重复；
   换符号后旧字面量两边都命不到·一并退出（避免第二真源）。 */
/* 旧正文屏的「机械核对面板」一族已删（`.ckprow` 及其 `:hover`／`.tx`／`.cl`／`.hit`／`.orph`／`.sel`、`.ckp`、`.cksec`、
   `.cktag`、`.ckmiss`、`.cktx`、`.mrow` 及其 `.pid`／`em`、`.lrow` 及其 `.h`／`.q`／`.c`／`.stale`／`.acts`）：
   全仓零产出者——新平台的核对在自检面（`check/` 那一屏）、用的是 `ck-*` 那一套。 */
atLegacy('.srcbar', {
    display: 'flex',
    gap: '4px',
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    flexWrap: 'wrap',
    position: 'sticky',
    top: '0',
    zIndex: '4',
    background: 'var(--layer)',
});
atLegacy('.sbtn', {
    fontSize: 'var(--fs1)',
    padding: '4px 10px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    background: 'none',
});
atLegacy('.sbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
    background: 'var(--accent-soft)',
});
/* `.ritem`（及 `.h`／`.q`／`.c`）已删：零产出者的死规则——旧正文屏的「引用项」列表。
   之前只删了本体、这三条后代规则始终还在（注释与内容不一致）·由 `ci:arch` 的失效引用闸门拓出。 */
atLegacy(`.${hostClass.status}`, {
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
    padding: '6px var(--s5)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    display: 'flex',
    gap: 'var(--s4)',
    flexWrap: 'wrap',
});
atLegacy(`.${hostClass.status} b`, {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '500',
});
atLegacy(`.${hostClass.detail}`, {
    position: 'fixed',
    right: '332px',
    top: '118px',
    width: 'min(430px,42vw)',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r3)',
    boxShadow: '0 18px 60px rgba(0,0,0,.45)',
    display: 'none',
    zIndex: '30',
});
atLegacy(`.${hostClass.detail}.on`, {
    display: 'flex',
    flexDirection: 'column',
});
/* `.det .rz`（把手绝对定位＋z-index）已删：`rz` 那一族已换符号进 `design-system/sheet.css.ts`·
   而 `.det` 这张抽屉里根本没有把手（实测 `.det` 无子元素、内部 `.rz`／把手符号 均 0）。
   本条是上一刀把产出者的 `'rz'` 换成符号后被失效引用闸门拓出的。 */
/* 旧「可拖改尺寸抽屉」那一族已删（`.det .rz-l`／`.rz-r`／`.rz-b`／`.rz-rb` 四个拖拽把手、`.det.sized .db`、
   `.det .dh` 含 `:active`、`.det.min .db/.dnav`）：全仓零产出者——新平台的改字段抽屉在 `desk/deskEditSheet.ts`·
   不做拖拽改尺寸。 */
/* `.det.dragging` 已删：死规则——抽屉（`.det`）不做拖拽改尺寸·`common/sheetResize.ts` 也不往
   元素上加 dragging 类（只有右栏拖宽那条走 `shell/railResize.ts`·落在 `body` 上）。页面上实测 0。
   由 `ci:arch` 的失效引用闸门拓出。 */
