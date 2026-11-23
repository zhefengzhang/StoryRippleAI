/** 文库的文档抽屉＝旧平台 `#docsheet` 那张 `.sheet`（骨架 `tools/platform_page.py:402-408`·行为 `tools/web/50-library-foresh-md.js:47-104`）：
 *  `.sh`（文件名＋路径＋阅读／原文／编辑三个页签＋✕）／`.sb`（正文）／`.sf`（保存写回·删除这一节＋定位读数）。
 *  点组里一行（`.kv`）开的就是这一张，定位到那一行（阅读页签滚到 `[data-line]`·原文页签按行高滚）。
 *  限制：写回走 `POST /api/mdedit`（锁＝这份 md 的现值指纹·编辑页签整份换·就地改只换那一节的行·空 text＝删这一节）；
 *        整份删除走 `POST /api/fileop`（在屏上那一排 ✎／🗑 那一侧）；
 *        `.sheet` 的基础样式在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`）·页签行不再被顶栏盖住（`base.css` 的 `.sheet{top:var(--topbar-h)}`），`Esc` 也能收。 */
import { handleWriteFailure } from '@ui/common/conflictBar';
import { renderMarkdown } from '@ui/common/markdown';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { makeResizable } from '@ui/common/sheetResize';

type DocTab = 'read' | 'raw' | 'edit';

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
    editFirstSection(): void;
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

export function createDocSheet(ctx: UiContext): DocSheet {
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.id = 'docsheet';
    const handle = document.createElement('div');
    handle.className = 'rz';
    handle.id = 'doc-rz';
    handle.title = '拖宽';
    makeResizable(handle, sheet, 460, 1000);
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
    let editArea: HTMLTextAreaElement | null = null;

    /** 旧 `docTab('edit')` 那枚保存钮：整份换（写回走 `POST /api/mdedit`·带这份的现值指纹）。 */
    async function sendEdit(mode: 'file' | 'section', text: string, at: number, force: boolean): Promise<boolean> {
        const path = file?.path ?? '';
        if (path === '') {
            return false;
        }
        try {
            const out = await requestApi('POST /api/mdedit', {
                path,
                mode,
                ...(at > 0 ? { line: at } : {}),
                text,
                rev: file?.rev ?? '',
                ...(force ? { force: true } : {}),
            });
            ctx.notify(
                mode === 'section'
                    ? `这一节已写回 ${out.path}（${out.sectionLines} 行·改前已备份 ${out.backupRel === '' ? '无' : out.backupRel}）`
                    : `已写回 ${out.path}（改前已备份 ${out.backupRel === '' ? '无' : out.backupRel}）`
            );
            await reloadFile();
            return true;
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => void sendEdit(mode, text, at, true),
                reload: () => void reloadFile(),
                anchor: () => sheet.querySelector('.sf'),
            });
            return false;
        }
    }

    /** 写回之后重取这一份（屏与抽屉都跟着新内容走·不留一份旧副本在页上）。 */
    async function reloadFile(): Promise<void> {
        const path = file?.path ?? '';
        if (path === '') {
            return;
        }
        try {
            const next = await requestApi('GET /api/libraryfile', { path });
            file = { path: next.path, text: next.text, rev: next.rev };
            paintTab(current);
        } catch (error) {
            ctx.notify(`重取这一份失败：${error instanceof Error ? error.message : String(error)}`, 'error');
        }
    }

    save.onclick = () => {
        if (editArea === null) {
            ctx.notify('先在「编辑」页签里改', 'warn');
            return;
        }
        void sendEdit('file', editArea.value, 0, false);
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
        // 删这一节＝空 text 的 section 写回（端口切行·不是页面拼整份）
        void sendEdit('section', '', line, false).then((ok) => {
            if (ok) {
                sheet.classList.remove('on');
            }
        });
    };

    function paintTab(tab: DocTab): void {
        current = tab;
        editArea = null;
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
            // 旧 `docTab('read')`：每个标题行后面挂一枚「✎ 就地改这一节」（只 h1-h4·带行号的）
            for (const heading of Array.from(md.querySelectorAll<HTMLElement>('h1,h2,h3,h4'))) {
                const ln = Number(heading.dataset.line ?? '0') || 0;
                if (ln === 0) {
                    continue;
                }
                const b = button('act', '✎ 就地改这一节');
                b.style.marginLeft = '8px';
                b.addEventListener('click', () => editSection(ln, heading));
                heading.append(b);
            }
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
        editArea = area;
        const preview = div('pv md');
        renderMarkdown(preview, text);
        area.addEventListener('input', () => {
            renderMarkdown(preview, area.value);
        });
        grid.append(area, preview);
        body.append(grid);
    }

    /** 旧 `60-ops-editor.js:135 editSection`：在标题下方就地开框·只换这一节的源行（到下一个同级或更高的标题为止）。 */
    function editSection(sectionLine: number, anchor: Element): void {
        const lines = (file?.text ?? '').split('\n');
        const head = lines[sectionLine - 1] ?? '';
        const level = (/#+/.exec(head)?.[0] ?? '#').length;
        let end = lines.length;
        for (let index = sectionLine; index < lines.length; index += 1) {
            const m = /^(#+)\s/.exec(lines[index] ?? '');
            if (m !== null && m[1]!.length <= level) {
                end = index;
                break;
            }
        }
        const src = lines.slice(sectionLine - 1, end).join('\n');
        const area = document.createElement('textarea');
        area.className = 'inl';
        area.value = src;
        area.rows = Math.max(6, Math.min(14, (src.split('\n').length + 1) * 2));
        area.title = '就地改：Ctrl+Enter 保存、Esc 取消·点框外丢弃改动不保存（写回前自动备份）';
        const detach = (): void => {
            document.removeEventListener('mousedown', onDown, true);
            if (area.isConnected) {
                area.remove();
            }
        };
        const onDown = (event: MouseEvent): void => {
            const target = event.target;
            if (target instanceof Node && (area.contains(target) || anchor.contains(target))) {
                return;
            }
            detach();
        };
        area.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                detach();
                return;
            }
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                // 旧 `editSection` 的保存：只换那一节的源行（写成功才收框·失败留着改）
                void sendEdit('section', area.value, sectionLine, false).then((ok) => {
                    if (ok) {
                        detach();
                    }
                });
            }
        });
        document.addEventListener('mousedown', onDown, true);
        anchor.insertAdjacentElement('afterend', area);
        area.focus();
        try {
            area.setSelectionRange(0, area.value.length);
        } catch {
            // 某些输入类型不支持选区·不影响这一屏。
        }
        area.scrollTop = 0;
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
        /** 旧 `?editsec=` 那一条：开完文档后直接进第一节的就地改框。 */
        editFirstSection(): void {
            const heading = body.querySelector<HTMLElement>('h1[data-line],h2[data-line],h3[data-line],h4[data-line]');
            if (heading === null) {
                return;
            }
            const ln = Number(heading.dataset.line ?? '0') || 0;
            if (ln > 0) {
                editSection(ln, heading);
            }
        },
    };
}
