/** 偏好屏＝`章节创作偏好.json` 的卡片墙（旧 `tools/web/45-prefs.js:103-128`）：
 *  `#body` 里一个 `.cols.prefs`，每节一张 `.panel.pcard`（`.pch`＝序号徽标＋节名＋条数 chip／`.pcb`＝前四行预览＋`… 共 N 条`／`.pcf`＝「点开看全文 ›」），
 *  点卡开旧那张 `#prefsheet` 抽屉（`.sheet`：阅读／编辑／改动史三个页签）。
 *  屏头两枚胶囊＝旧 `00-core.js:209` 的「节 N」与「条 M」（M＝各节条目数之和·表格按行、列表按项、文字按一块一条）。
 *  序号与节名照旧基线的拆法：`^([一二三四五六七八九十]+)、\s*(.*)$`，拆不出就用序号。
 *  限制：本期只读——旧基线 `POST /api/prefs` 是整文件重写、没有实体指纹守卫，未迁（台账 §4 D）；
 *        改动史走 `GET /api/history`（同样未迁），页签里按旧 ink 层那句显性报出来。
 *  数据缺口：切片把 `t:'list'` 的块折成 `other`（`items` 没进投影），这类块在卡面预览与条数里少算——
 *        要补的是 `prefBlockViewSchema`（契约），已提请负责人判。 */
import type { PrefBlockView, PrefsSlice } from '@contracts';
import { renderMarkdown } from '@ui/common/markdown';
import { timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 一块里的条目数（旧 `drawPrefs` 里那一串 reduce 的对应）。 */
function blockCount(block: PrefBlockView): number {
    if (block.kind === 'table') {
        return block.rows.length;
    }
    return 1;
}

function sectionCount(blocks: readonly PrefBlockView[]): number {
    return blocks.reduce((sum, block) => sum + blockCount(block), 0);
}

/** 卡面预览行（旧 `prefsPreview`：表格取首列、列表取项、文字块不进预览）。 */
function previewRows(blocks: readonly PrefBlockView[], max: number): string[] {
    const out: string[] = [];
    for (const block of blocks) {
        if (block.kind === 'table') {
            for (const row of block.rows) {
                out.push(row[0] ?? '');
            }
        }
        if (out.length >= max) {
            break;
        }
    }
    return out.slice(0, max);
}

const numeralRe = /^([一二三四五六七八九十]+)、\s*(.*)$/;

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
        return { kind: 'other', text: scalarText(raw), head: [], rows: [] };
    }
    const fields = raw as Record<string, unknown>;
    const tag =
        typeof fields['kind'] === 'string' ? fields['kind'] : typeof fields['t'] === 'string' ? fields['t'] : '';
    const kind: PrefBlockView['kind'] = tag === 'table' ? 'table' : tag === 'text' ? 'text' : 'other';
    const rows = Array.isArray(fields['rows']) ? fields['rows'].map((row: unknown) => asTextArray(row)) : [];
    return { kind, text: scalarText(fields['text']), head: asTextArray(fields['head']), rows };
}

/** 编辑框里的一份 JSON → 节表（缺 `sections` 就报错·旧 `prefsTab('edit')` 同一句）。 */
function toSections(raw: unknown): { title: string; blocks: PrefBlockView[] }[] {
    if (raw === null || typeof raw !== 'object') {
        throw new Error('缺 sections 数组');
    }
    const fields = raw as Record<string, unknown>;
    if (!Array.isArray(fields['sections'])) {
        throw new Error('缺 sections 数组');
    }
    const out: { title: string; blocks: PrefBlockView[] }[] = [];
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

export function createPrefsPanel(): PanelModule {
    let slice: PrefsSlice | null = null;

    const panel: PanelModule = {
        id: 'prefs',
        title: '偏好',
        slices: ['prefs'],

        mount(host: HTMLElement, ctx: UiContext): void {
            const sheet = document.createElement('div');
            sheet.className = 'sheet';
            sheet.id = 'prefsheet';
            const handle = document.createElement('div');
            handle.className = 'rz';
            handle.id = 'prefs-rz';
            handle.title = '拖宽';
            const head = document.createElement('div');
            head.className = 'sh';
            const title = Object.assign(document.createElement('span'), { className: 'dt', id: 'ps-title' });
            const pathLabel = Object.assign(document.createElement('span'), {
                className: 'dp',
                id: 'ps-path',
                textContent: '章节创作偏好.json',
            });
            head.append(title, pathLabel);
            const tabButtons = new Map<string, HTMLButtonElement>();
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
            const sheetBody = document.createElement('div');
            sheetBody.className = 'sb';
            sheetBody.id = 'ps-body';
            const foot = document.createElement('div');
            foot.className = 'sf';
            const save = document.createElement('button');
            save.className = 'act pri';
            save.type = 'button';
            save.id = 'ps-save';
            save.style.display = 'none';
            save.textContent = '保存写回';
            save.onclick = () => {
                ctx.notify('服务端还没有「prefs」这个写接口 · 这一版先只读', 'warn');
            };
            const msg = document.createElement('span');
            msg.id = 'ps-msg';
            msg.append(
                document.createTextNode('卡片＝节·点节看全文；数据源 '),
                Object.assign(document.createElement('code'), { textContent: '章节创作偏好.json' })
            );
            foot.append(save, msg);
            sheet.append(handle, head, sheetBody, foot);
            document.body.append(sheet);

            let openIndex = 0;

            function blockNode(block: PrefBlockView): HTMLElement {
                if (block.kind === 'table') {
                    const out: Node[] = [];
                    for (const row of block.rows) {
                        const line = document.createElement('div');
                        line.className = 'kv';
                        line.append(Object.assign(document.createElement('b'), { textContent: row[0] ?? '' }));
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
                                Object.assign(document.createElement('i'), {
                                    textContent: block.head[cellIndex + 1] ?? '',
                                }),
                                document.createTextNode(String(cell))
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
                const text = document.createElement('div');
                text.className = 'pftext';
                if (block.kind === 'other') {
                    text.textContent = block.text;
                    return text;
                }
                renderMarkdown(text, block.text);
                return text;
            }

            function paintTab(tab: string): void {
                for (const [name, b] of tabButtons) {
                    b.classList.toggle('on', name === tab);
                }
                save.style.display = tab === 'edit' ? 'inline-block' : 'none';
                sheetBody.replaceChildren();
                if (tab === 'read') {
                    const section = slice?.sections[openIndex];
                    msg.textContent = '';
                    msg.append(
                        document.createTextNode('卡片＝节·点节看全文；数据源 '),
                        Object.assign(document.createElement('code'), { textContent: '章节创作偏好.json' })
                    );
                    title.textContent = section?.title ?? '';
                    const box = document.createElement('div');
                    box.className = 'prefs';
                    box.style.padding = 'var(--s4)';
                    for (const block of section?.blocks ?? []) {
                        box.append(blockNode(block));
                    }
                    sheetBody.append(box);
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
                    area.value = `${JSON.stringify({ sections: slice?.sections ?? [] }, null, 2)}\n`;
                    const preview = document.createElement('div');
                    preview.className = 'pv md';
                    preview.id = 'ps-pv';
                    const paintPreview = (): void => {
                        preview.replaceChildren();
                        try {
                            const sections = toSections(JSON.parse(area.value) as unknown);
                            for (const section of sections) {
                                const heading = document.createElement('h4');
                                heading.style.margin = '14px 0 6px';
                                heading.style.fontSize = 'var(--fs3)';
                                heading.style.color = 'var(--ink)';
                                heading.textContent = section.title;
                                preview.append(heading);
                                for (const block of section.blocks) {
                                    preview.append(blockNode(block));
                                }
                            }
                            msg.textContent = `JSON 合法 · ${sections.length} 节`;
                            msg.style.color = '';
                        } catch (error) {
                            msg.textContent = `JSON 有误：${error instanceof Error ? error.message : String(error)}`;
                            msg.style.color = '#e05a4e';
                        }
                    };
                    area.addEventListener('input', paintPreview);
                    grid.append(area, preview);
                    sheetBody.append(grid);
                    paintPreview();
                    return;
                }
                title.textContent = '章节创作偏好.json · 改动史';
                msg.textContent = 'git 管字节史；条目级改删事件记 可视化/事件/条目操作.jsonl';
                const box = document.createElement('div');
                box.className = 'prefs';
                box.style.padding = 'var(--s4)';
                box.id = 'ps-hist';
                box.textContent = '读不到改动史：服务端还没有「history」这个读接口 · 这一版先只读';
                sheetBody.append(box);
            }

            function openSection(index: number, tab: string): void {
                openIndex = index;
                sheet.classList.add('on');
                paintTab(tab);
            }

            function paint(): void {
                if (slice === null) {
                    return;
                }
                const stat = ctx.statHost();
                if (stat !== null) {
                    const total = slice.sections.reduce((sum, section) => sum + sectionCount(section.blocks), 0);
                    stat.innerHTML =
                        '<span class="pill">节 <b id="pfcnt">0</b></span><span class="pill">条 <b id="pfcnt2">0</b></span>';
                    const a = stat.querySelector<HTMLElement>('#pfcnt');
                    const b = stat.querySelector<HTMLElement>('#pfcnt2');
                    if (a !== null) {
                        a.textContent = String(slice.sections.length);
                    }
                    if (b !== null) {
                        b.textContent = String(total);
                    }
                }
                host.replaceChildren();
                if (slice.sections.length === 0) {
                    host.append(
                        Object.assign(document.createElement('div'), {
                            className: 'empty',
                            textContent: '没有读到章节创作偏好——`章节创作偏好.json` 不在位或为空',
                        })
                    );
                    return;
                }
                const cols = document.createElement('div');
                cols.className = 'cols prefs';
                slice.sections.forEach((section, index) => {
                    const n = sectionCount(section.blocks);
                    const found = numeralRe.exec(section.title);
                    const num = found?.[1] ?? String(index + 1);
                    const name = found?.[2] ?? section.title;
                    const card = document.createElement('div');
                    card.className = 'panel pcard';
                    card.dataset.sec = String(index);
                    card.title = '点开看全文';
                    const pch = document.createElement('div');
                    pch.className = 'pch';
                    pch.append(
                        Object.assign(document.createElement('span'), { className: 'pfnum', textContent: num }),
                        Object.assign(document.createElement('b'), { textContent: name }),
                        Object.assign(document.createElement('span'), { className: 'chip', textContent: `${n} 条` })
                    );
                    const pcb = document.createElement('div');
                    pcb.className = 'pcb';
                    const prev = previewRows(section.blocks, 4);
                    for (const line of prev) {
                        pcb.append(
                            Object.assign(document.createElement('div'), { className: 'pfrow', textContent: line })
                        );
                    }
                    if (n > prev.length) {
                        pcb.append(
                            Object.assign(document.createElement('div'), {
                                className: 'pfmore',
                                textContent: `… 共 ${n} 条`,
                            })
                        );
                    }
                    const pcf = Object.assign(document.createElement('div'), {
                        className: 'pcf',
                        textContent: '点开看全文 ›',
                    });
                    card.append(pch, pcb, pcf);
                    card.addEventListener('click', () => openSection(index, 'read'));
                    cols.append(card);
                });
                host.append(cols);
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('prefs', { force: true }),
                        timeoutAfter(8000, '取偏好档超时'),
                    ]);
                    paint();
                } catch (error) {
                    const message = error instanceof Error ? error.message : String(error);
                    host.replaceChildren(
                        Object.assign(document.createElement('div'), { className: 'empty', textContent: message })
                    );
                    ctx.notify(message, 'error');
                }
            }

            const unsubscribe = ctx.store.subscribe('prefs', () => {
                void refresh();
            });
            paint();
            void refresh();

            panel.unmount = () => {
                unsubscribe();
                sheet.remove();
            };
        },
    };

    return panel;
}
