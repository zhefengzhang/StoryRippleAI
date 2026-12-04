/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**顶栏：窗口钮三组按级让位、中间流式列表、同步新鲜度**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- A 顶栏：窗口钮归三组·宽度不够时按级让位 ----------
   让位顺序：tabs 先缩（内部横向滚·下限 220px）→ 「已同步」胶囊按宽度隐掉 → 实在放不下整块换行。
   .tools 不参与压缩（flex:0 0 auto）：它被压到比内容窄就会溢出到视口外，而滚动条全局隐藏＝看不见也滚不到（显示 Aa 就是这么没的）。 */
atLegacy('.top', {
    padding: '8px 16px',
    gap: '12px',
    minWidth: '0',
    flexWrap: 'wrap',
    rowGap: '6px',
    position: 'relative',
});
atLegacy('html .top', {
    zIndex: '70',
});
atLegacy('.brand', {
    whiteSpace: 'nowrap',
    flex: '0 0 auto',
});
atLegacy('.brand>div:last-child', {
    display: 'block',
});
atLegacy('.tabs', {
    flexWrap: 'nowrap',
    gap: '0',
    alignItems: 'center',
    flex: '1 1 0',
    minWidth: '220px',
    overflowX: 'auto',
});
/* flex-basis 必须给 0：flex 能不能同行是拿假想尺寸（auto＝内容宽）算的，
   给 auto 的话 tab 行内容宽（~800）一加进去，tools 就被判成“放不下”而整块换行。 */
atLegacy('.tgroup', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    padding: '0 9px',
    borderRight: '1px solid var(--line)',
});
atLegacy('.tgroup:first-child', {
    paddingLeft: '0',
});
atLegacy('.tgroup:last-child', {
    borderRight: 'none',
});
atLegacy('.tab', {
    padding: '5px 10px',
    fontSize: 'var(--fs2)',
    whiteSpace: 'nowrap',
});
atLegacy('.tab.new', {
    color: 'var(--accent)',
});
/* 顶栏中间那一组＝点一下向下展开的流式列表（不管宽度够不够都用这一模式） */
atLegacy('#tabs', {
    position: 'relative',
    overflow: 'visible',
});
atLegacy('.tgroup-drop', {
    paddingRight: '0',
});
atLegacy('.tdrop em', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    marginLeft: '5px',
    fontSize: 'var(--fs1)',
});
atLegacy('.tdrop .car', {
    display: 'inline-block',
    width: '0',
    height: '0',
    marginLeft: '7px',
    border: '3.5px solid transparent',
    borderTopColor: 'currentColor',
    verticalAlign: '2px',
    opacity: '.68',
});
atLegacy('.tdrop.open .car', {
    transform: 'translateY(-3px) rotate(180deg)',
    opacity: '1',
});
atLegacy('.nav-pop', {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    left: '0',
    right: '0',
    zIndex: '60',
});
atLegacy('.nav-pop[hidden]', {
    display: 'none',
});
atLegacy('.nav-pop-in', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    padding: '9px 10px',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: '10px',
    boxShadow: '0 16px 34px rgba(24,16,10,.16)',
});
atLegacy('.nav-i', {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '2px',
    flex: '1 1 148px',
    minWidth: '0',
    padding: '7px 11px',
    border: '1px solid transparent',
    borderRadius: '8px',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    textAlign: 'left',
    cursor: 'pointer',
});
atLegacy('.nav-i b', {
    fontWeight: '600',
    color: 'var(--ink)',
    letterSpacing: '.02em',
    whiteSpace: 'nowrap',
});
atLegacy('.nav-i span', {
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.04em',
});
atLegacy('.nav-i:hover', {
    background: 'var(--wash)',
    borderColor: 'var(--line)',
});
atLegacy('.nav-i.on', {
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
});
atLegacy('.nav-i.on b', {
    color: 'var(--accent)',
});
atLegacy('.tools', {
    gap: '6px',
    flexWrap: 'nowrap',
    alignItems: 'center',
    flex: '0 0 auto',
});
atLegacy('.tgroup-lab', {
    '@media': {
        '(max-width:1560px)': {
            display: 'none',
        },
    },
});
atLegacy('.tgroup', {
    '@media': {
        '(max-width:1560px)': {
            padding: '0 4px',
        },
    },
});
/* 顶栏不显示同步新鲜度（「已同步 Xs前」）·R 键立即重取照旧 */
atLegacy('#livepill', {
    display: 'none',
});
atLegacy('#tools .uictl', {
    display: 'none',
});
atLegacy('#tools.showctl .uictl', {
    display: 'inline-flex',
});
atLegacy('#ctlbtn.on', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
