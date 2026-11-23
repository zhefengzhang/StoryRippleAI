/** 轻量 Markdown 渲染＝旧基线 `tools/web/50-library-foresh-md.js:172-210`（`inlineMd`＋`renderMd`）的对应件：
 *  标题（h1-h4·带 `data-line` 与行号 chip `.ln`）／表格（`| … |` ＋下一行分隔行）／列表（`-`、`*`、`+`）／引用（`>`）／围栏代码／段落——
 *  每行一段（旧基线不合并续行），行号写进 `data-line`（点一行开抽屉后靠它定位）。
 *  行内只有四件事：`` `code` ``、`**粗**`、受控词标记（☑／◇／☐ 上色·`——` 折成 `—`）。
 *  使用时机：`renderMarkdown(host, text)`（文档抽屉的正文）与 `renderInline(target, text)`（偏好块这类只到行内的文本）。
 *  限制：不引第三方（运行时依赖只有 zod·§裁决 ①）；一律建节点，不拼 `innerHTML`；
 *        样式（`.md h1..h4`／`.md .ln`／`.md .gl`／`.md table`…）全在逐字节件 `shell-legacy-2.css:11-25` 里，这里不另立一套。 */

/** 受控词标记（旧 `inlineMd` 的四条 replace）。 */
const glyphRows: readonly (readonly [RegExp, string, string])[] = [
    [/☑/g, 'gl ok', '☑'],
    [/◇/g, 'gl p', '◇'],
    [/☐/g, 'gl todo', '☐'],
    [/—{2}/g, 'gl na', '—'],
];

/** 行内片段：`code`、**粗**，剩下的按受控词标记切。 */
function appendInline(target: HTMLElement, text: string): void {
    let cursor = 0;
    for (const match of Array.from(text.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*/g))) {
        if (match.index > cursor) {
            appendGlyphs(target, text.slice(cursor, match.index));
        }
        if (match[1] !== undefined) {
            target.append(Object.assign(document.createElement('code'), { textContent: match[1] }));
        } else if (match[2] !== undefined) {
            target.append(Object.assign(document.createElement('b'), { textContent: match[2] }));
        }
        cursor = match.index + match[0].length;
    }
    if (cursor < text.length) {
        appendGlyphs(target, text.slice(cursor));
    }
}

function appendGlyphs(target: HTMLElement, text: string): void {
    const marks = glyphRows
        .map(([re, className, glyph]) => ({ re, className, glyph }))
        .flatMap((row) => {
            const hits: { index: number; className: string; glyph: string }[] = [];
            for (const match of Array.from(text.matchAll(row.re))) {
                hits.push({ index: match.index, className: row.className, glyph: match[0] });
            }
            return hits;
        })
        .sort((a, b) => a.index - b.index);
    if (marks.length === 0) {
        target.append(document.createTextNode(text));
        return;
    }
    let cursor = 0;
    for (const mark of marks) {
        if (mark.index > cursor) {
            target.append(document.createTextNode(text.slice(cursor, mark.index)));
        }
        target.append(
            Object.assign(document.createElement('span'), { className: mark.className, textContent: mark.glyph })
        );
        cursor = mark.index + mark.glyph.length;
    }
    if (cursor < text.length) {
        target.append(document.createTextNode(text.slice(cursor)));
    }
}

/** 行内文本单独渲染（旧 `prefsCell`＝`inlineMd(String(x))`）。 */
export function renderInline(target: HTMLElement, text: string): void {
    target.replaceChildren();
    appendInline(target, text);
}

function splitRow(line: string): string[] {
    return line
        .trim()
        .slice(1, -1)
        .split('|')
        .map((cell) => cell.trim());
}

const tableLineRe = /^\s*\|.*\|\s*$/;
const tableSeparatorRe = /^\s*\|[\s:|-]+\|\s*$/;

/** 把一段 Markdown 画进容器（不改字·只换形状）。 */
export function renderMarkdown(host: HTMLElement, text: string): void {
    host.replaceChildren();
    const lines = String(text ?? '').split('\n');
    let index = 0;
    let list: HTMLUListElement | null = null;
    let quote: HTMLQuoteElement | null = null;
    const closeList = (): void => {
        if (list !== null) {
            host.append(list);
            list = null;
        }
    };
    const closeQuote = (): void => {
        if (quote !== null) {
            host.append(quote);
            quote = null;
        }
    };
    while (index < lines.length) {
        const line = lines[index] ?? '';
        const at = index + 1;
        if (/^```/.test(line)) {
            closeList();
            closeQuote();
            const code: string[] = [];
            index += 1;
            while (index < lines.length && !/^```/.test(lines[index] ?? '')) {
                code.push(lines[index] ?? '');
                index += 1;
            }
            index += 1;
            const pre = document.createElement('pre');
            pre.append(Object.assign(document.createElement('code'), { textContent: `${code.join('\n')}\n` }));
            host.append(pre);
            continue;
        }
        const heading = /^(#{1,4})\s+(.*)$/.exec(line);
        if (heading !== null) {
            closeList();
            closeQuote();
            const level = heading[1]!.length;
            const node = document.createElement(`h${level}`);
            node.dataset.line = String(at);
            node.append(
                Object.assign(document.createElement('span'), { className: 'ln', textContent: `:${at}` }),
                document.createTextNode('')
            );
            appendInline(node, heading[2] ?? '');
            host.append(node);
            index += 1;
            continue;
        }
        if (tableLineRe.test(line) && index + 1 < lines.length && tableSeparatorRe.test(lines[index + 1] ?? '')) {
            closeList();
            closeQuote();
            const head = splitRow(line);
            index += 2;
            const body: string[][] = [];
            while (index < lines.length && tableLineRe.test(lines[index] ?? '')) {
                body.push(splitRow(lines[index] ?? ''));
                index += 1;
            }
            const table = document.createElement('table');
            table.dataset.line = String(at);
            const thead = document.createElement('thead');
            const headRow = document.createElement('tr');
            for (const cell of head) {
                const th = document.createElement('th');
                appendInline(th, cell);
                headRow.append(th);
            }
            thead.append(headRow);
            table.append(thead);
            const tbody = document.createElement('tbody');
            for (const row of body) {
                const tr = document.createElement('tr');
                for (const cell of row) {
                    const td = document.createElement('td');
                    appendInline(td, cell);
                    tr.append(td);
                }
                tbody.append(tr);
            }
            table.append(tbody);
            host.append(table);
            continue;
        }
        if (/^\s*[-*+]\s+/.test(line)) {
            if (list === null) {
                closeQuote();
                list = document.createElement('ul');
            }
            const li = document.createElement('li');
            li.dataset.line = String(at);
            appendInline(li, line.replace(/^\s*[-*+]\s+/, ''));
            list.append(li);
            index += 1;
            continue;
        }
        if (/^\s*>\s?/.test(line)) {
            closeList();
            if (quote === null) {
                quote = document.createElement('blockquote');
            }
            const p = document.createElement('p');
            p.dataset.line = String(at);
            appendInline(p, line.replace(/^\s*>\s?/, ''));
            quote.append(p);
            index += 1;
            continue;
        }
        closeList();
        closeQuote();
        if (line.trim() === '') {
            index += 1;
            continue;
        }
        const p = document.createElement('p');
        p.dataset.line = String(at);
        appendInline(p, line);
        host.append(p);
        index += 1;
    }
    closeList();
    closeQuote();
}
