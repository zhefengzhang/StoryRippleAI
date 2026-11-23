/** 文库的文档抽屉＝旧平台 `#docsheet` 那张 `.sheet`（骨架 `tools/platform_page.py:402-408`·行为 `tools/web/50-library-foresh-md.js:47-104`）：
 *  `.sh`（文件名＋路径＋阅读／原文／编辑三个页签＋✕）／`.sb`（正文）／`.sf`（保存写回·删除这一节＋定位读数）。
 *  点组里一行（`.kv`）开的就是这一张，定位到那一行（阅读页签滚到 `[data-line]`·原文页签按行高滚）。
 *  限制：写回与删节（`POST /api/mdedit`／`POST /api/fileop`）未迁（台账 §4 D），两个钮按旧 ink 层那句同样式显性报「没有这个写接口」；
 *        `.sheet` 的样式全在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`），这里只摆 DOM。 */
import { renderMarkdown } from '@ui/common/markdown';
import type { UiContext } from '@ui/common/panelSlot';

type DocTab = 'read' | 'raw' | 'edit';

export interface DocFile {
    readonly path: string;
    readonly text: string;
}

export interface DocSheet {
    readonly element: HTMLElement;
    open(file: DocFile, line: number): void;
    close(): void;
}

function div(className: string, text?: string): HTMLElement {
    const node = document.createElement('div');
    if (className !== '') {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

function button(className: string, label: string): HTMLButtonElement {
    const node = document.createElement('button');
    node.className = className;
    node.type = 'button';
    node.textContent = label;
    return node;
}

export function createDocSheet(ctx: UiContext): DocSheet {
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.id = 'docsheet';
    const handle = document.createElement('div');
    handle.className = 'rz';
    handle.id = 'doc-rz';
    handle.title = '拖宽';
    const head = div('sh');
    const title = div('dt');
    title.id = 'ds-title';
    const pathLabel = div('dp');
    pathLabel.id = 'ds-path';
    head.append(title, pathLabel);
    const tabs = new Map<DocTab, HTMLButtonElement>();
    for (const [tab, label] of [
        ['read', '阅读'],
        ['raw', '原文'],
        ['edit', '编辑'],
    ] as const) {
        const b = button('act', label);
        b.dataset.dtab = tab;
        b.addEventListener('click', () => paintTab(tab));
        tabs.set(tab, b);
        head.append(b);
    }
    const close = button('act', '✕');
    close.id = 'ds-close';
    close.style.marginLeft = 'auto';
    close.setAttribute('aria-label', '关闭');
    close.addEventListener('click', () => sheet.classList.remove('on'));
    head.append(close);

    const body = div('sb');
    body.id = 'ds-body';

    const foot = div('sf');
    const save = button('act pri', '保存写回');
    save.id = 'ds-save';
    save.style.display = 'none';
    const del = button('act dan', '删除这一节');
    del.id = 'ds-del';
    const anchor = div('');
    anchor.id = 'ds-anchor';
    const note = document.createElement('span');
    note.style.marginLeft = 'auto';
    note.append(
        document.createTextNode('写回 '),
        Object.assign(document.createElement('code'), { textContent: 'POST /api/mdedit' }),
        document.createTextNode('·删除走 '),
        Object.assign(document.createElement('code'), { textContent: 'POST /api/fileop' })
    );
    foot.append(save, del, anchor, note);
    sheet.append(handle, head, body, foot);

    let file: DocFile | null = null;
    let line = 0;
    let current: DocTab = 'read';
    let armed = false;

    save.onclick = () => {
        ctx.notify('服务端还没有「mdedit」这个写接口 · 这一版先只读', 'warn');
    };
    del.onclick = () => {
        if (line === 0) {
            ctx.notify('找不到这一节', 'warn');
            return;
        }
        if (!armed) {
            armed = true;
            del.textContent = '确认删这一节?';
            ctx.notify('删除要二次确认：写前备份 tmp/备份/·事件日志登记·可撤销', 'warn');
            return;
        }
        armed = false;
        del.textContent = '删除这一节';
        ctx.notify('服务端还没有「fileop」这个写接口 · 这一版先只读', 'warn');
    };

    function paintTab(tab: DocTab): void {
        current = tab;
        for (const [name, b] of tabs) {
            b.classList.toggle('on', name === tab);
        }
        save.style.display = tab === 'edit' ? 'inline-block' : 'none';
        del.style.display = tab === 'read' ? 'inline-block' : 'none';
        body.replaceChildren();
        const text = file?.text ?? '';
        if (tab === 'read') {
            const md = div('md');
            md.style.maxHeight = 'none';
            renderMarkdown(md, text);
            body.append(md);
            if (line > 0) {
                const target = md.querySelector(`[data-line="${line}"]`);
                target?.scrollIntoView({ block: 'start' });
            }
            return;
        }
        if (tab === 'raw') {
            const pre = document.createElement('pre');
            pre.style.margin = '0';
            pre.style.padding = 'var(--s4)';
            pre.style.fontFamily = 'var(--mono)';
            pre.style.fontSize = '12px';
            pre.style.lineHeight = '1.7';
            pre.style.color = 'var(--ink2)';
            pre.style.whiteSpace = 'pre-wrap';
            pre.textContent = text;
            body.append(pre);
            if (line > 0) {
                body.scrollTop = Math.max(0, (line - 1) * 21);
            }
            return;
        }
        const grid = div('editgrid');
        grid.style.height = '100%';
        const area = document.createElement('textarea');
        area.id = 'ds-text';
        area.value = text;
        const preview = div('pv md');
        renderMarkdown(preview, text);
        area.addEventListener('input', () => {
            renderMarkdown(preview, area.value);
        });
        grid.append(area, preview);
        body.append(grid);
    }

    return {
        element: sheet,
        open(next: DocFile, nextLine: number): void {
            file = next;
            line = nextLine;
            title.textContent = next.path.split('/').pop() ?? next.path;
            pathLabel.textContent = next.path;
            anchor.textContent = nextLine > 0 ? `定位 :${nextLine}` : '';
            sheet.classList.add('on');
            paintTab(current);
        },
        close(): void {
            sheet.classList.remove('on');
        },
    };
}
