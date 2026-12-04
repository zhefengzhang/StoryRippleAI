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
atLegacy('.ckprow', {
    display: 'flex',
    gap: '8px',
    padding: '6px 10px',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    cursor: 'pointer',
    lineHeight: '1.55',
});
atLegacy('.ckprow:hover', {
    background: 'var(--layer3)',
});
atLegacy('.ckprow .tx', {
    flex: '1',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ckprow .cl', {
    flex: 'none',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    maxWidth: '120px',
});
atLegacy('.ckprow.hit', {
    background: 'var(--accent-soft)',
    borderLeft: '2px solid var(--accent)',
});
atLegacy('.ckprow.orph', {
    borderLeft: '2px solid var(--todo)',
});
atLegacy('.ckprow.orph .cl', {
    color: 'var(--todo)',
});
atLegacy('.ckprow.sel', {
    outline: '1px solid var(--accent)',
});
atLegacy('.ckp', {
    padding: 'var(--s3) var(--s4)',
});
atLegacy('.ckp h4', {
    margin: '0 0 10px',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
atLegacy('.cksec', {
    margin: '0 0 12px',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    lineHeight: '1.6',
});
atLegacy('.cksec b', {
    display: 'block',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    marginBottom: '4px',
});
atLegacy('.cktag', {
    marginLeft: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.ckmiss', {
    color: 'var(--todo)',
});
atLegacy('.cktx', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    whiteSpace: 'pre-wrap',
    lineHeight: '1.6',
});
atLegacy('.mrow', {
    display: 'grid',
    gridTemplateColumns: '52px minmax(0,1fr) auto',
    gap: 'var(--s2)',
    padding: '7px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    alignItems: 'center',
});
atLegacy('.mrow .pid', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--accent)',
});
atLegacy('.mrow em', {
    display: 'block',
    color: 'var(--ink3)',
    fontSize: '10px',
    fontStyle: 'normal',
});
atLegacy('.lrow', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) auto',
    gap: 'var(--s3)',
    padding: 'var(--s3)',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.lrow .h', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.lrow .q', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink)',
    marginTop: '3px',
});
atLegacy('.lrow .c', {
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    marginTop: '2px',
});
atLegacy('.lrow .stale', {
    color: 'var(--warn)',
    fontSize: 'var(--fs1)',
    marginTop: '2px',
});
atLegacy('.lrow .acts', {
    display: 'flex',
    gap: '4px',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
});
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
atLegacy('.srcbar .sep', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    alignSelf: 'center',
    marginLeft: '12px',
});
atLegacy('.glhead', {
    position: 'sticky',
    top: '0',
    zIndex: '3',
    background: 'var(--layer2)',
    borderBottom: '1px solid var(--line)',
    padding: '6px var(--s4)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
    margin: '10px 0 0',
});
atLegacy('.det .lrow', {
    gridTemplateColumns: 'minmax(0,1fr)',
    gap: '6px',
    padding: '8px 0',
});
atLegacy('.det .lrow .acts', {
    flexWrap: 'wrap',
});
atLegacy('.noteadd', {
    margin: '10px 0 2px',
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
atLegacy('.ritem', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    background: 'var(--layer2)',
    padding: '8px',
    marginBottom: '8px',
    fontSize: 'var(--fs2)',
});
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
atLegacy('.det .rz-l', {
    left: '-2px',
    top: '10px',
    bottom: '14px',
    width: '7px',
    cursor: 'ew-resize',
});
atLegacy('.det .rz-r', {
    right: '-2px',
    top: '10px',
    bottom: '14px',
    width: '7px',
    cursor: 'ew-resize',
});
atLegacy('.det .rz-b', {
    left: '12px',
    right: '16px',
    bottom: '-2px',
    height: '7px',
    cursor: 'ns-resize',
});
atLegacy('.det .rz-rb', {
    right: '-2px',
    bottom: '-2px',
    width: '16px',
    height: '16px',
    cursor: 'nwse-resize',
});
atLegacy('.det.sized .db', {
    maxHeight: 'none',
    flex: '1 1 auto',
});
atLegacy('.det.dragging', {
    boxShadow: '0 24px 70px rgba(0,0,0,.6)',
    opacity: '.96',
});
atLegacy('.det .dh', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    padding: 'var(--s3)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    cursor: 'grab',
    userSelect: 'none',
});
atLegacy('.det .dh:active', {
    cursor: 'grabbing',
});
atLegacy('.det.min .db,.det.min .dnav', {
    display: 'none',
});
