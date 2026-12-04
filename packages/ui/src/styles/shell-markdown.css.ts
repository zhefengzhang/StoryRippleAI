/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**markdown 排版：标题、段落、列表、代码、表格、批注标记**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.md', {
    padding: 'var(--s4)',
    overflow: 'auto',
    fontSize: 'var(--fs3)',
    color: 'var(--ink2)',
    lineHeight: '1.8',
    flex: '1',
    minHeight: '0',
});
atLegacy('.md h1,.md h2,.md h3,.md h4', {
    color: 'var(--ink)',
    lineHeight: '1.4',
    margin: '1.1em 0 .4em',
});
atLegacy('.md h1', {
    fontSize: '19px',
});
atLegacy('.md h2', {
    fontSize: '17px',
});
atLegacy('.md h3', {
    fontSize: '15px',
});
atLegacy('.md h4', {
    fontSize: '13.5px',
});
atLegacy('.md p', {
    margin: '.5em 0',
    maxWidth: '84ch',
});
atLegacy('.md ul,.md ol', {
    margin: '.4em 0 .7em 1.3em',
    padding: '0',
});
atLegacy('.md li', {
    margin: '.2em 0',
});
atLegacy('.md code', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    background: 'var(--layer3)',
    border: '1px solid var(--line)',
    borderRadius: '4px',
    padding: '0 4px',
});
atLegacy('.md pre', {
    background: 'var(--layer3)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    padding: '8px 10px',
    overflow: 'auto',
});
atLegacy('.md pre code', {
    border: 'none',
    background: 'none',
});
atLegacy('.md blockquote', {
    margin: '.5em 0',
    padding: '4px 10px',
    borderLeft: '2px solid var(--line2)',
    color: 'var(--ink3)',
});
atLegacy('.md table', {
    borderCollapse: 'collapse',
    margin: '.6em 0',
    fontSize: 'var(--fs2)',
    maxWidth: '100%',
});
atLegacy('.md th,.md td', {
    border: '1px solid var(--line)',
    padding: '4px 8px',
    textAlign: 'left',
    verticalAlign: 'top',
    minWidth: '3.5em',
});
atLegacy('.md th', {
    background: 'var(--layer3)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
});
atLegacy('.md .gl', {
    fontFamily: 'var(--mono)',
});
atLegacy('.md .gl.ok', {
    color: '#7fd6a4',
});
atLegacy('.md .gl.p', {
    color: '#f0c37a',
});
atLegacy('.md .gl.todo', {
    color: '#f2a1a1',
});
atLegacy('.md .gl.na', {
    color: 'var(--ink3)',
});
atLegacy('.md .ln', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginRight: '8px',
});
