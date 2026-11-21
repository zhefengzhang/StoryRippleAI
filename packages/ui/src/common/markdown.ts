/** 轻量 Markdown 渲染＝只读用的最小集（资产档、规则本体这类 md 在平台里要能读）。
 *  使用时机：`renderMarkdown(host, text)`；写盘侧永远存原文，这里只画不改字。
 *  限制：不引第三方（运行时依赖只有 zod·§裁决 ①）；一律 `textContent` 建节点，不拼 `innerHTML`；
 *        支持集＝标题／分隔线／引用／有序无序列表／围栏代码／表格／段落＋行内 `code`、粗体、斜体、链接（只取文本）。 */

/** 行内片段：`code`、**粗**、*斜*、[文字](地址)。 */
const inlinePattern = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)]+)\)/g;

function appendInline(target: HTMLElement, text: string): void {
    let cursor = 0;
    for (const match of Array.from(text.matchAll(inlinePattern))) {
        if (match.index > cursor) {
            target.append(document.createTextNode(text.slice(cursor, match.index)));
        }
        if (match[1] !== undefined) {
            const code = document.createElement('code');
            code.textContent = match[1];
            target.append(code);
        } else if (match[2] !== undefined) {
            const strong = document.createElement('strong');
            strong.textContent = match[2];
            target.append(strong);
        } else if (match[3] !== undefined) {
            const em = document.createElement('em');
            em.textContent = match[3];
            target.append(em);
        } else if (match[4] !== undefined) {
            const link = document.createElement('span');
            link.className = 'md-link';
            link.title = match[5] ?? '';
            link.textContent = match[4];
            target.append(link);
        }
        cursor = match.index + match[0].length;
    }
    if (cursor < text.length) {
        target.append(document.createTextNode(text.slice(cursor)));
    }
}

function splitRow(line: string): string[] {
    return line
        .replace(/^\s*\|/, '')
        .replace(/\|\s*$/, '')
        .split('|')
        .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
    return /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && line.includes('-');
}

function renderTable(host: HTMLElement, lines: readonly string[], start: number): number {
    const header = splitRow(lines[start] ?? '');
    const body = document.createElement('table');
    body.className = 'md-table';
    const head = document.createElement('tr');
    for (const cell of header) {
        const th = document.createElement('th');
        appendInline(th, cell);
        head.append(th);
    }
    body.append(head);
    let index = start + 2;
    for (; index < lines.length && lines[index]?.includes('|') === true; index += 1) {
        const row = document.createElement('tr');
        for (const cell of splitRow(lines[index] ?? '')) {
            const td = document.createElement('td');
            appendInline(td, cell);
            row.append(td);
        }
        body.append(row);
    }
    host.append(body);
    return index;
}

/** 把一段 Markdown 画进容器（不改字·只换形状）。 */
export function renderMarkdown(host: HTMLElement, text: string): void {
    host.replaceChildren();
    const lines = text.split(/\r?\n/);
    let index = 0;
    let paragraph: string[] = [];
    const flushParagraph = (): void => {
        if (paragraph.length === 0) {
            return;
        }
        const node = document.createElement('p');
        appendInline(node, paragraph.join(' '));
        host.append(node);
        paragraph = [];
    };
    while (index < lines.length) {
        const line = lines[index] ?? '';
        const trimmed = line.trim();
        if (trimmed === '') {
            flushParagraph();
            index += 1;
            continue;
        }
        const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
        if (heading !== null) {
            flushParagraph();
            const level = Math.min(heading[1]!.length, 6);
            const node = document.createElement(`h${level}`);
            node.className = `md-h md-h${level}`;
            appendInline(node, heading[2] ?? '');
            host.append(node);
            index += 1;
            continue;
        }
        if (/^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed)) {
            flushParagraph();
            host.append(Object.assign(document.createElement('hr'), { className: 'md-hr' }));
            index += 1;
            continue;
        }
        if (trimmed.startsWith('```')) {
            flushParagraph();
            const code: string[] = [];
            index += 1;
            while (index < lines.length && (lines[index] ?? '').trim().startsWith('```') === false) {
                code.push(lines[index] ?? '');
                index += 1;
            }
            index += 1;
            const pre = document.createElement('pre');
            pre.className = 'md-code';
            pre.textContent = code.join('\n');
            host.append(pre);
            continue;
        }
        if (trimmed.startsWith('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1] ?? '')) {
            flushParagraph();
            index = renderTable(host, lines, index);
            continue;
        }
        if (trimmed.startsWith('>')) {
            flushParagraph();
            const quote = document.createElement('blockquote');
            quote.className = 'md-quote';
            appendInline(quote, trimmed.replace(/^>\s?/, ''));
            host.append(quote);
            index += 1;
            continue;
        }
        const bullet = /^([-*•]|\d+[.)])\s+(.*)$/.exec(trimmed);
        if (bullet !== null) {
            flushParagraph();
            const list = document.createElement(/^\d/.test(bullet[1]!) ? 'ol' : 'ul');
            list.className = 'md-list';
            while (index < lines.length) {
                const item = /^([-*•]|\d+[.)])\s+(.*)$/.exec((lines[index] ?? '').trim());
                if (item === null) {
                    break;
                }
                const li = document.createElement('li');
                appendInline(li, item[2] ?? '');
                list.append(li);
                index += 1;
            }
            host.append(list);
            continue;
        }
        paragraph.push(trimmed);
        index += 1;
    }
    flushParagraph();
}
