/** 旧外壳基础 CSS（旧平台 `tools/platform_page.py` 里的样式串）拆成的两件之一——逐字节移植。
 *  这一段＝外壳（顶栏／左栏／抽屉／状态条）与动画。全仓唯一的一条 `!

/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**外壳基础：根元素令牌与底色、盒模型、html/body、滞动条隐藏、body 网格骶架**。
 *  由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy(':root', {
    vars: {
        '--bg': '#0c1015',
        '--layer': '#12181f',
        '--layer2': '#161d25',
        '--layer3': '#1b232c',
        '--line': '#242e39',
        '--line2': '#33404e',
        '--ink': '#e6edf3',
        '--ink2': '#b9c4d0',
        '--ink3': '#7b8899',
        '--accent': '#e0633c',
        '--accent-soft': 'rgba(224,99,60,.14)',
        '--info': '#2f88ff',
        '--ok': '#2e9e63',
        '--warn': '#d99b36',
        '--todo': '#e5484d',
        '--park': '#8a94a6',
        '--mono': 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
        '--s1': '4px',
        '--s2': '8px',
        '--s3': '12px',
        '--s4': '16px',
        '--s5': '24px',
        '--r1': '4px',
        '--r2': '7px',
        '--r3': '11px',
        '--fs1': '11px',
        '--fs2': '12.5px',
        '--fs3': '14px',
        '--fs4': '16px',
        '--fs6': '20px',
    },
});
atLegacy('*', {
    boxSizing: 'border-box',
});
atLegacy('html,body', {
    margin: '0',
    height: '100%',
    scrollbarWidth: 'none',
});
atLegacy('::-webkit-scrollbar', {
    width: '0',
    height: '0',
    display: 'none',
});
atLegacy('*', {
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
});
atLegacy('body', {
    background: 'var(--bg)',
    color: 'var(--ink)',
    font: '15px/1.7 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
    display: 'grid',
    gridTemplateRows: 'auto auto 1fr auto',
});
atLegacy('a', {
    color: 'inherit',
});
atLegacy('.top', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s4)',
    padding: '10px var(--s5)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('.brand', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: 'var(--fs3)',
});
atLegacy('.brand .mark', {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    background: 'linear-gradient(135deg,var(--accent),#8c3a22)',
    display: 'grid',
    placeItems: 'center',
    fontWeight: '700',
    color: '#fff',
});
atLegacy('.brand b', {
    fontSize: 'var(--fs4)',
    letterSpacing: '.02em',
});
atLegacy('.brand span', {
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    display: 'block',
});
atLegacy('.tabs', {
    display: 'flex',
    gap: '2px',
    flexWrap: 'wrap',
});
atLegacy('.tab', {
    background: 'none',
    border: '1px solid transparent',
    color: 'var(--ink2)',
    padding: '6px 12px',
    borderRadius: '99px',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    cursor: 'pointer',
});
atLegacy('.tab:hover', {
    color: 'var(--ink)',
    background: 'var(--layer3)',
});
atLegacy('.tab.on', {
    color: '#fff',
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
});
atLegacy('.tools', {
    marginLeft: 'auto',
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    flexWrap: 'wrap',
});
atLegacy('.pill', {
    border: '1px solid var(--line2)',
    borderRadius: '99px',
    padding: '3px 10px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
    whiteSpace: 'nowrap',
});
atLegacy('.pill b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink)',
});
atLegacy('.pill.warn', {
    borderColor: 'var(--warn)',
    color: '#f0c37a',
});
