/** 文库的文档抽屉＝旧平台 `#docsheet` 那张 `.sheet`（骨架 `tools/platform_page.py:402-408`·行为 `tools/web/50-library-foresh-md.js:47-104`）：
 *  `.sh`（文件名＋路径＋阅读／原文两个页签＋✕）／`.sb`（正文）。
 *  点组里一行（`.kv`）开的就是这一张，定位到那一行（阅读页签滚到 `[data-line]`·原文页签按行高滚）。
 *  限制：这一张只读——md 写回（`POST /api/mdedit`）已退役（§5 第 10／13 条），就地改与编辑页签一并摘了；
 *        整份删除走 `POST /api/fileop`（在屏上那一排 🗑 那一侧）；
 *        `.sheet` 的基础样式在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`）·页签行不再被顶栏盖住（`base.css` 的 `.sheet{top:var(--topbar-h)}`），`Esc` 也能收。 */
import { renderPlainDoc } from '@ui/common/plainTextDoc';
import { makeResizable } from '@ui/common/sheetResize';
import { docSheet } from '@ui/design-system/docSheet.css';
import { box as sheetBox, dt, dp, rz as sheetHandle, sh, sb, sf } from '@ui/design-system/sheet.css';

type DocTab = 'read' | 'raw';

export interface DocFile {
    readonly path: string;
    readonly text: string;
    /** 这一份的现值指纹（写回要带·`GET /api/libraryfile` 给的 `rev`）。 */
    readonly rev: string;
}

export interface DocSheet {
    readonly element: HTMLElement;
    open(file: DocFile, line: number): void;
    close(): void;
    destroy(): void;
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

export function createDocSheet(): DocSheet {
    const sheet = document.createElement('div');
    sheet.className = sheetBox;
    sheet.id = 'docsheet';
    const handle = document.createElement('div');
    handle.className = sheetHandle;
    handle.id = 'doc-rz';
    handle.title = '拖宽';
    makeResizable(handle, sheet, 460, 1000);
    const head = div(sh);
    const title = div(dt);
    title.id = 'ds-title';
    const pathLabel = div(dp);
    pathLabel.id = 'ds-path';
    head.append(title, pathLabel);
    const tabs = new Map<DocTab, HTMLButtonElement>();
    for (const [tab, label] of [
        ['read', '阅读'],
        ['raw', '原文'],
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

    const body = div(sb);
    body.id = 'ds-body';

    const foot = div(sf);
    const anchor = div('');
    anchor.id = 'ds-anchor';
    const note = document.createElement('span');
    note.style.marginLeft = 'auto';
    note.append(document.createTextNode('这一张只读·要删整份在屏上那一行点 🗑（可撤销）'));
    foot.append(anchor, note);
    sheet.append(handle, head, body, foot);

    let file: DocFile | null = null;
    let line = 0;
    let current: DocTab = 'read';

    function paintTab(tab: DocTab): void {
        current = tab;
        for (const [name, b] of tabs) {
            b.classList.toggle('on', name === tab);
        }
        body.replaceChildren();
        const text = file?.text ?? '';
        if (tab === 'read') {
            const md = div(docSheet);
            md.style.maxHeight = 'none';
            renderPlainDoc(md, text);
            body.append(md);
            if (line > 0) {
                const target = md.querySelector(`[data-line="${line}"]`);
                target?.scrollIntoView({ block: 'start' });
            }
            return;
        }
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
    }

    const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape' && sheet.classList.contains('on')) {
            sheet.classList.remove('on');
        }
    };
    document.addEventListener('keydown', onKey);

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
        destroy(): void {
            document.removeEventListener('keydown', onKey);
            sheet.remove();
        },
    };
}
