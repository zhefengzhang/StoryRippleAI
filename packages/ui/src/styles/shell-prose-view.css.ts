/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**工作台正文面与阅读预览的层条（`.pv-*` 一族）**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 工作台正文面：结构层面一条（真源在 layer.css·这里是回退页兜底） */
atLegacy('.pv-layer', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 18px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--wash)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.pv-layer-k', {
    fontSize: '10px',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
    border: '1px solid var(--line)',
    borderRadius: '99px',
    padding: '2px 7px',
    whiteSpace: 'nowrap',
});
atLegacy('.pv-layer b', {
    color: 'var(--ink2)',
    fontWeight: '600',
});
atLegacy('.pv-layer-m', {
    color: 'var(--ink3)',
});
atLegacy('.pv-layer .act', {
    marginLeft: 'auto',
});
atLegacy('.pv-layer.stale', {
    background: 'rgba(217,155,54,.10)',
});
atLegacy('.pv-layer.stale b,.pv-layer.stale .pv-layer-k', {
    color: 'var(--warn)',
});
atLegacy('.pv-layer.stale .pv-layer-k', {
    borderColor: 'rgba(217,155,54,.45)',
});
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
/* `.ritem`（及其 `.h`）已删：零产出者——旧正文屏的「引用项」列表。 */
atLegacy('.ritem .h', {
    fontSize: '10px',
    color: 'var(--ink3)',
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
});
atLegacy('.ritem .q', {
    color: 'var(--ink)',
    marginTop: '4px',
});
atLegacy('.ritem .c', {
    color: 'var(--ink2)',
    marginTop: '2px',
});
atLegacy('.status', {
    borderTop: '1px solid var(--line)',
    background: 'var(--layer)',
    padding: '6px var(--s5)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    display: 'flex',
    gap: 'var(--s4)',
    flexWrap: 'wrap',
});
atLegacy('.status b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '500',
});
atLegacy('.det', {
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
atLegacy('.det.on', {
    display: 'flex',
    flexDirection: 'column',
});
atLegacy('.det .rz', {
    position: 'absolute',
    zIndex: '4',
});
/* 旧「可拖改尺寸抽屉」那一族已删（`.det .rz-l`／`.rz-r`／`.rz-b`／`.rz-rb` 四个拖拽把手、`.det.sized .db`、
   `.det .dh` 含 `:active`、`.det.min .db/.dnav`）：全仓零产出者——新平台的改字段抽屉在 `desk/deskEditSheet.ts`·
   不做拖拽改尺寸。 */
atLegacy('.det.dragging', {
    boxShadow: '0 24px 70px rgba(0,0,0,.6)',
    opacity: '.96',
});
