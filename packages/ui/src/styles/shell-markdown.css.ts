/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串）拆成的第二件里**档面正文排版**这一段。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致。
 *
 *  ## 这一族为什么留在原位、不改名也不挪层
 *  M5-4 下掉 markdown 解析能力时试过把它改名成 `.doc-plain` 并挪进 `components` 层（跟着产出者走）：
 *  实测 33 屏当场翻盘——`world` 9.530%、`desk` 9.384%、`beats` 2.711%。原因与拆子层那次同源：
 *  **跨层比较时层序压过特异性**，这一族在 `legacy-old` 层里与 `graph.css` 的档面细化、`fontScale` 的字号覆盖
 *  之间存在「按先后定胜负」的关系，换层等于把这套关系换成「无条件压制」（`docs/ui-rebuild-m5-plan.md` §2）。
 *  结论：这一族留在 `legacy-old` 原位、类名照旧 `.md`（它现在的含义是「档面正文容器」，不是「markdown 语法」）。
 *
 *  ## 与 markdown 渲染的关系
 *  `common/markdown.ts`（解析 `#`／`- `／`|` 表格／`☑◇☐`）已删除，档面改由 `common/docView.ts` 的结构化渲染
 *  或 `common/plainTextDoc.ts` 的纯文本分行产出。这一族里按元素选的那几条（`table`／`ul`／`blockquote`／`pre`）
 *  在结构化渲染下仍有命中面，先留着，随 M5-5 清 `legacy-old` 时一并收。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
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
/* 这四条的字号在 `fontScale.css.ts` 的覆盖表里被压成标尺（档面文字跟顶栏字号档）——照旧留着。 */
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
