/** 档面正文的**纯文本**渲染：一行一个 `<p>`，带 `data-line` 锚（从别处点进来要能跳到对应行）。
 *
 *  ## 为什么不是 markdown
 *  M5-4 下掉 markdown 排版（负责人 2026-12-05 定：实测没有界面真的显示那一套排版）。原来的
 *  `common/markdown.ts` 会解析 `#` 标题、`- ` 列表、`|` 表格、行内 `**粗**`／`` `码` ``、`☑◇☐—` 状态标记，
 *  并配套 22 条 `.md …` 排版规则——渲染器与那套排版一起退出。
 *  这里只保留「分行」这一件事：记号按字面显示，不再解释。
 *
 *  ## 保留 `data-line` 的原因
 *  文档抽屉（`library/libraryDoc.ts`）支持「跳到第 N 行」：以前靠 markdown 渲染给块级节点挂行号。
 *  换成纯文本后这一路要照常能用，所以每行自己带锚。
 *
 *  限制：空行也出一个 `<p>`（内容是一个空格）——为了行号与行序一一对应，不合并空行。 */

/** 整段档面：按行拆成 `<p data-line="n">`。 */
export function renderPlainDoc(host: HTMLElement, text: string): void {
    text.split(/\r?\n/).forEach((line, index) => {
        const node = document.createElement('p');
        node.dataset.line = String(index + 1);
        node.textContent = line === '' ? ' ' : line;
        host.append(node);
    });
}

/** 行内文本：整段按字面显示（`**粗**` 这类记号不再解析）。 */
export function renderPlainInline(target: HTMLElement, text: string): void {
    target.textContent = text;
}
