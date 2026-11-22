/** 偏好屏＝`章节创作偏好.json` 的只读投影（节＋块·文字块按轻量 Markdown 画、表格块画成表）。
 *  口径：旧基线 `GET /api/prefs` 同义（缺件 404）；本期**不摆写回钮**——旧基线 `POST /api/prefs` 是整文件重写、
 *        没有实体指纹守卫（旧标签页一存就把别处改过的偏好盖掉），要先定「按块写＋条目指纹」的形状再迁（计划 §九）。
 *  过滤在页面做（这一档只有几节十几块·不进服务端）。 */
import type { PrefBlockView, PrefsSlice } from '@contracts';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { renderMarkdown } from '@ui/common/markdown';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 一块里可搜的文本（正文＋表头＋单元格拼一行）。 */
function haystack(block: PrefBlockView): string {
    return [block.text, block.head.join(' '), block.rows.map((row) => row.join(' ')).join(' ')].join('\n');
}

/** 表格块画成表（表头一行·单元格只呈文字）。 */
function tableNode(block: PrefBlockView): HTMLElement {
    const scroll = el('div', 'table-scroll');
    const table = el('table', 'grid table-prefs');
    const headRow = document.createElement('tr');
    for (const cell of block.head) {
        const th = document.createElement('th');
        th.textContent = cell;
        headRow.append(th);
    }
    if (block.head.length > 0) {
        const thead = document.createElement('thead');
        thead.append(headRow);
        table.append(thead);
    }
    const tbody = document.createElement('tbody');
    for (const row of block.rows) {
        const tr = document.createElement('tr');
        for (const cell of row) {
            const td = document.createElement('td');
            td.className = 'cell-wrap';
            td.textContent = cell;
            tr.append(td);
        }
        tbody.append(tr);
    }
    table.append(tbody);
    scroll.append(table);
    return scroll;
}

export function createPrefsPanel(): PanelModule {
    const panel: PanelModule = {
        id: 'prefs',
        title: '偏好',
        slices: ['prefs'],
        keymap: [{ keys: 'F', action: '焦点到过滤框（按词筛块）' }],

        mount(host: HTMLElement, ctx: UiContext): void {
            let slice: PrefsSlice | null = null;
            let word = '';

            const wrap = el('div', 'panel-prefs');
            const bar = el('div', 'panel-bar');
            const search = document.createElement('input');
            search.type = 'search';
            search.className = 'prefs-search';
            search.placeholder = '按词筛块（正文、表头、单元格都算）';
            const summary = el('span', 'panel-summary', '加载中…');
            const failure = createFetchFailure('取不到偏好档', () => void refresh());
            bar.append(el('span', 'bar-label', '偏好档'), search, failure.node, summary);

            const nav = el('div', 'prefs-nav');
            const body = el('div', 'prefs-body');
            wrap.append(
                bar,
                nav,
                body,
                el(
                    'div',
                    'prefs-note',
                    '这一屏只读：旧平台的整文件写回（`POST /api/prefs`）没有实体指纹守卫，未迁——要先定「按块写＋条目指纹」的形状。'
                )
            );
            host.append(wrap);

            function blockNode(block: PrefBlockView): HTMLElement {
                if (block.kind === 'table') {
                    return tableNode(block);
                }
                if (block.kind === 'other') {
                    return el('div', 'cell-warn', `这一块形态不认识，原样呈：${block.text}`);
                }
                const box = el('div', 'md-body prefs-text');
                renderMarkdown(box, block.text);
                return box;
            }

            function paint(): void {
                nav.replaceChildren();
                body.replaceChildren();
                if (slice === null) {
                    return;
                }
                let shownBlocks = 0;
                slice.sections.forEach((section, index) => {
                    const shown =
                        word === '' ? section.blocks : section.blocks.filter((block) => haystack(block).includes(word));
                    if (shown.length === 0) {
                        return;
                    }
                    shownBlocks += shown.length;
                    const anchor = `prefs-sec-${index}`;
                    const chip = document.createElement('button');
                    chip.type = 'button';
                    chip.className = 'filter-chip';
                    chip.textContent = section.title;
                    chip.addEventListener('click', () => {
                        document.getElementById(anchor)?.scrollIntoView({ block: 'start' });
                    });
                    nav.append(chip);
                    const sec = el('section', 'prefs-sec');
                    sec.id = anchor;
                    sec.append(el('h3', 'prefs-sec-title', section.title));
                    for (const block of shown) {
                        sec.append(blockNode(block));
                    }
                    body.append(sec);
                });
                if (shownBlocks === 0) {
                    body.append(el('div', 'panel-empty', `没有含「${word}」的块。`));
                }
                summary.textContent = `${slice.file} · 节 ${slice.sections.length} · 块 ${slice.blockCount}${
                    word === '' ? '' : ` · 命中 ${shownBlocks} 块`
                } · 指纹 ${slice.rev}`;
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('prefs', { force: true }),
                        timeoutAfter(8000, '取偏好档超时'),
                    ]);
                    failure.clear();
                    paint();
                } catch (error) {
                    failure.show(error instanceof Error ? error.message : String(error));
                }
            }

            search.addEventListener('input', () => {
                word = search.value.trim();
                paint();
            });

            const onKey = (event: KeyboardEvent): void => {
                if ((event.key === 'f' || event.key === 'F') && event.target === document.body) {
                    event.preventDefault();
                    search.focus();
                }
            };
            document.addEventListener('keydown', onKey);

            paint();
            void refresh();
            const unsubscribe = ctx.store.subscribe('prefs', () => {
                void refresh();
            });
            panel.unmount = () => {
                unsubscribe();
                document.removeEventListener('keydown', onKey);
            };
        },
    };

    return panel;
}
