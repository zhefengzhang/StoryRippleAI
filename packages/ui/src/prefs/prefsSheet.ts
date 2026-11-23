/** 偏好屏的抽屉＝旧平台 `#prefsheet` 那张 `.sheet`（骨架 `tools/platform_page.py:411-418`·行为 `tools/web/45-prefs.js:26-91`）：
 *  `.sh`（节名＋件名＋阅读／编辑／改动史三个页签＋✕）／`.sb`（正文）／`.sf`（保存写回＋读数）。
 *  阅读页签＝这一节按块画（表格块一行一条 `.kv`、列表块一条一行 `.pftext` 行首带 `· `、其余走行内 `prefsCell`）；编辑页签＝左整份 JSON 右渲染（随输入重画·
 *  「JSON 合法 · N 节」／「JSON 有误：…」落 `.sf` 读数）——左框改的就是件里原物（切片的 `raw`）·保存走按块写（每块带现值指纹）；
 *  改动史走 `GET /api/history`（git 管字节史·旧基线同口径）。
 *  关闭：页签与 ✕ 在 `.sh` 里（旧基线位置）·顶栏不再盖住它（`base.css` 的 `.sheet{top:var(--topbar-h)}`）·`Esc` 也能收。
 *  限制：`.sheet` 的样式全在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`·`.prefs .pfld`/`.pftext` 见 `review.css`）。 */
import type { PrefBlockView, PrefSection, PrefSectionView } from '@contracts';
import { el } from '@ui/common/cells';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { renderInline } from '@ui/common/markdown';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { makeResizable } from '@ui/common/sheetResize';

type PrefsTab = 'read' | 'edit' | 'hist';

/** 一个字段值只取标量可读部分（对象不拼 `[object Object]`）。 */
function scalarText(value: unknown): string {
    if (value === null || value === undefined) {
        return '';
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

function asTextArray(value: unknown): string[] {
    return Array.isArray(value) ? value.map((cell: unknown) => scalarText(cell)) : [];
}

/** 编辑框里的 JSON 只用来预览：一块两种写法都认（切片的 `kind`·件里的 `t`），认不出的按 `other` 原样呈。 */
function toBlock(raw: unknown): PrefBlockView {
    if (raw === null || typeof raw !== 'object') {
        return { kind: 'other', text: scalarText(raw), head: [], rows: [], items: [], h: '' };
    }
    const fields = raw as Record<string, unknown>;
    const tag =
        typeof fields['kind'] === 'string' ? fields['kind'] : typeof fields['t'] === 'string' ? fields['t'] : '';
    const kind: PrefBlockView['kind'] =
        tag === 'table' ? 'table' : tag === 'list' ? 'list' : tag === 'text' ? 'text' : 'other';
    const rows = Array.isArray(fields['rows']) ? fields['rows'].map((row: unknown) => asTextArray(row)) : [];
    const items = Array.isArray(fields['items']) ? asTextArray(fields['items']) : [];
    return { kind, text: scalarText(fields['text']), head: asTextArray(fields['head']), rows, items, h: '' };
}

/** 编辑框里的一份 JSON → 节表（缺 `sections` 就报错·旧 `prefsTab('edit')` 同一句）。 */
function toSections(raw: unknown): PrefSectionView[] {
    if (raw === null || typeof raw !== 'object') {
        throw new Error('缺 sections 数组');
    }
    const fields = raw as Record<string, unknown>;
    if (!Array.isArray(fields['sections'])) {
        throw new Error('缺 sections 数组');
    }
    const out: PrefSectionView[] = [];
    for (const item of fields['sections'] as unknown[]) {
        if (item === null || typeof item !== 'object') {
            out.push({ title: '', blocks: [] });
            continue;
        }
        const entry = item as Record<string, unknown>;
        const blocks = Array.isArray(entry['blocks']) ? entry['blocks'].map(toBlock) : [];
        out.push({ title: scalarText(entry['title']), blocks });
    }
    return out;
}

/** 旧 `prefsCell`：块里的文本只走行内（`**粗**` 与受控词标记）。 */
function inlineNode(tag: string, value: string): HTMLElement {
    const node = document.createElement(tag);
    renderInline(node, value);
    return node;
}

function blockNode(block: PrefBlockView): HTMLElement {
    if (block.kind === 'table') {
        const out: Node[] = [];
        for (const row of block.rows) {
            const line = document.createElement('div');
            line.className = 'kv';
            line.append(inlineNode('b', row[0] ?? ''));
            const rest = document.createElement('span');
            rest.style.flex = '1';
            rest.style.minWidth = '0';
            row.slice(1).forEach((cell, cellIndex) => {
                if (String(cell ?? '').trim() === '') {
                    return;
                }
                const field = document.createElement('div');
                field.className = 'pfld';
                field.append(
                    Object.assign(document.createElement('i'), { textContent: block.head[cellIndex + 1] ?? '' }),
                    inlineNode('span', String(cell))
                );
                rest.append(field);
            });
            line.append(rest);
            out.push(line);
        }
        const wrap = document.createElement('div');
        wrap.append(...out);
        return wrap;
    }
    if (block.kind === 'list') {
        // 旧 `prefsBlockHtml`：一条一行 `.pftext`·行首一个 `· `
        const listWrap = document.createElement('div');
        for (const item of block.items) {
            const line = document.createElement('div');
            line.className = 'pftext';
            line.append(document.createTextNode('· '));
            renderInline(line, item);
            listWrap.append(line);
        }
        return listWrap;
    }
    const text = document.createElement('div');
    text.className = 'pftext';
    renderInline(text, block.text);
    return text;
}

export interface PrefsFileRead {
    /** 件里原物的文本（编辑页签改的就是这一份）。 */
    raw: string;
    /** 这份件的现值指纹（写回要带）。 */
    rev: string;
    /** 件在项目里的路径（改动史要拿它查）。 */
    path: string;
}

export interface PrefsSheet {
    /** 挂进 `document.body` 的那张 `.sheet`（未开＝`display:none`）。 */
    readonly element: HTMLElement;
    open(section: PrefSectionView, sections: readonly PrefSectionView[], file: PrefsFileRead): void;
    /** 开抽屉并定页签（不传＝阅读）。旧 `openPrefs(i, tab)` 每次开都 `prefsTab(tab || 'read')`·
     *  卡上那一下就叫 `openPrefs(sec, 'read')`——不能留上次的页签，否则上次停在编辑·下次开卡就看到整份件。 */
    open(section: PrefSectionView, sections: readonly PrefSectionView[], file: PrefsFileRead, tab?: PrefsTab): void;
    close(): void;
    /** 拆屏用：摘掉自己的全局键位与节点。 */
    destroy(): void;
}

export function createPrefsSheet(ctx: UiContext, onSaved: () => void): PrefsSheet {
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.id = 'prefsheet';
    const handle = document.createElement('div');
    handle.className = 'rz';
    handle.id = 'prefs-rz';
    handle.title = '拖宽';
    makeResizable(handle, sheet, 460, 1000);
    const head = document.createElement('div');
    head.className = 'sh';
    const title = Object.assign(document.createElement('span'), { className: 'dt', id: 'ps-title' });
    const pathLabel = Object.assign(document.createElement('span'), {
        className: 'dp',
        id: 'ps-path',
        textContent: '章节创作偏好.json',
    });
    head.append(title, pathLabel);
    const tabButtons = new Map<PrefsTab, HTMLButtonElement>();
    const body = document.createElement('div');
    body.className = 'sb';
    body.id = 'ps-body';
    const foot = document.createElement('div');
    foot.className = 'sf';
    const save = document.createElement('button');
    save.className = 'act pri';
    save.type = 'button';
    save.id = 'ps-save';
    save.style.display = 'none';
    save.textContent = '保存写回';
    const msg = document.createElement('span');
    msg.id = 'ps-msg';
    foot.append(save, msg);
    sheet.append(handle, head, body, foot);

    let section: PrefSectionView = { title: '', blocks: [] };
    let sections: readonly PrefSectionView[] = [];
    let file: PrefsFileRead = { raw: '', rev: '', path: '章节创作偏好.json' };
    let editArea: HTMLTextAreaElement | null = null;

    function resetMsg(): void {
        msg.replaceChildren();
        msg.style.color = '';
        msg.append(
            document.createTextNode('卡片＝节·点节看全文；数据源 '),
            Object.assign(document.createElement('code'), { textContent: '章节创作偏好.json' })
        );
    }

    for (const [tab, label] of [
        ['read', '阅读'],
        ['edit', '编辑'],
        ['hist', '改动史'],
    ] as const) {
        const b = document.createElement('button');
        b.className = 'act';
        b.type = 'button';
        b.dataset.ptab = tab;
        b.textContent = label;
        b.addEventListener('click', () => paintTab(tab));
        tabButtons.set(tab, b);
        head.append(b);
    }
    const close = document.createElement('button');
    close.className = 'act';
    close.type = 'button';
    close.id = 'ps-close';
    close.style.marginLeft = 'auto';
    close.setAttribute('aria-label', '关闭');
    close.textContent = '✕';
    close.addEventListener('click', () => sheet.classList.remove('on'));
    head.append(close);
    /** 旧 `openPrefs` 里那枚保存钮：左框改的是件里原物·写回走按块（每块带自己的现值指纹）。 */
    async function sendSave(force: boolean): Promise<void> {
        if (editArea === null) {
            return;
        }
        let parsed: unknown;
        try {
            parsed = JSON.parse(editArea.value);
        } catch (error) {
            ctx.notify(`JSON 有误，先修好再保存：${error instanceof Error ? error.message : String(error)}`, 'error');
            return;
        }
        const incoming = (parsed as { sections?: unknown } | null)?.sections;
        if (!Array.isArray(incoming)) {
            ctx.notify('缺 sections 数组，不保存', 'warn');
            return;
        }
        const blockRevs = sections.flatMap((one) => one.blocks.map((block) => block.h));
        save.disabled = true;
        try {
            const out = await requestApi('POST /api/prefs', {
                sections: incoming as PrefSection[],
                blockRevs,
                rev: file.rev,
                ...(force ? { force: true } : {}),
            });
            ctx.notify(
                `已写回 ${out.file}（${out.written === 0 ? '一个字都没变·没动盘' : `落了 ${out.written} 块·没动 ${out.skipped} 块`}${
                    out.backupRel === '' ? '' : `·改前已备份 ${out.backupRel.split('/').pop() ?? out.backupRel}`
                }）`
            );
            onSaved();
            paintTab('read');
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => void sendSave(true),
                reload: () => onSaved(),
                anchor: () => sheet.querySelector('.sf'),
            });
        } finally {
            save.disabled = false;
        }
    }

    save.onclick = () => {
        void sendSave(false);
    };

    function paintTab(tab: PrefsTab): void {
        for (const [name, b] of tabButtons) {
            b.classList.toggle('on', name === tab);
        }
        save.style.display = tab === 'edit' ? 'inline-block' : 'none';
        body.replaceChildren();
        if (tab === 'read') {
            resetMsg();
            title.textContent = section.title;
            const box = document.createElement('div');
            box.className = 'prefs';
            box.style.padding = 'var(--s4)';
            for (const block of section.blocks) {
                box.append(blockNode(block));
            }
            body.append(box);
            return;
        }
        if (tab === 'edit') {
            title.textContent = '章节创作偏好.json（整份·左源右渲染）';
            const grid = document.createElement('div');
            grid.className = 'editgrid';
            grid.style.height = '100%';
            const area = document.createElement('textarea');
            area.id = 'ps-text';
            area.spellcheck = false;
            area.value = file.raw;
            editArea = area;
            const preview = document.createElement('div');
            preview.className = 'pv md';
            preview.id = 'ps-pv';
            const paintPreview = (): void => {
                preview.replaceChildren();
                try {
                    const parsed = toSections(JSON.parse(area.value) as unknown);
                    for (const item of parsed) {
                        const heading = document.createElement('h4');
                        heading.style.margin = '14px 0 6px';
                        heading.style.fontSize = 'var(--fs3)';
                        heading.style.color = 'var(--ink)';
                        heading.textContent = item.title;
                        preview.append(heading);
                        for (const block of item.blocks) {
                            preview.append(blockNode(block));
                        }
                    }
                    msg.textContent = `JSON 合法 · ${parsed.length} 节`;
                    msg.style.color = '';
                } catch (error) {
                    msg.textContent = `JSON 有误：${error instanceof Error ? error.message : String(error)}`;
                    msg.style.color = '#e05a4e';
                }
            };
            area.addEventListener('input', paintPreview);
            grid.append(area, preview);
            body.append(grid);
            paintPreview();
            return;
        }
        title.textContent = '章节创作偏好.json · 改动史';
        msg.textContent = 'git 管字节史；条目级改删事件另记 可视化/事件/写回.jsonl';
        msg.style.color = '';
        const box = document.createElement('div');
        box.className = 'prefs';
        box.style.padding = 'var(--s4)';
        box.id = 'ps-hist';
        box.textContent = '读改动史…';
        body.append(box);
        void loadHistory(box);
    }

    /** 旧 `45-prefs.js:57`：这一份的 git 改动史（`.kv` 一行一次提交）。 */
    async function loadHistory(box: HTMLElement): Promise<void> {
        try {
            const out = await requestApi('GET /api/history', { path: file.path });
            box.replaceChildren();
            box.append(el('b', null, `git 改动史（最近 ${out.commits.length} 次）`));
            if (out.commits.length === 0) {
                box.append(el('div', 'empty', out.note === '' ? '这个文件还没有提交记录' : out.note));
                return;
            }
            for (const commit of out.commits) {
                const line = el('div', 'kv');
                line.append(el('b', null, commit.hash), el('span', null, `${commit.date}\u3000${commit.subject}`));
                box.append(line);
            }
        } catch (error) {
            box.textContent = `读不到改动史：${error instanceof Error ? error.message : String(error)}`;
        }
    }

    const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            sheet.classList.remove('on');
        }
    };
    document.addEventListener('keydown', onKey);

    return {
        element: sheet,
        open(next: PrefSectionView, all: readonly PrefSectionView[], nextFile: PrefsFileRead, tab?: PrefsTab): void {
            section = next;
            sections = all;
            file = nextFile;
            sheet.classList.add('on');
            // 旧 `openPrefs` 末行 `prefsTab(tab || 'read')`：每次开都按调用方指定的页签，不髒上次的。
            paintTab(tab ?? 'read');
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
