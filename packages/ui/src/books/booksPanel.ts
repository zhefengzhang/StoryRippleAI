/** 书目屏＝登记里的每一本（当前书标记＋章数·扫盘现算）＋建书（只页面同源）。
 *  口径：旧基线 `GET /api/studio/books`／`POST /api/studio/book`——切书这一版未开放（照旧回一句），
 *        建书落首章四件（剧情／骨架／正文／状态）并把 `cur` 指过去；AI 会话不得代建（403）。 */
import type { BookRowView, BooksSlice } from '@contracts';
import { el } from '@ui/common/cells';
import { timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

/** 已知 meta 键的中文标（不认识的书也排得开：没登记过的键原样呈 `键 值`）。 */
const metaLabels: Readonly<Record<string, string>> = {
    author: '作者',
    channel: '频道',
    genre: '题材',
    tags: '标签',
    lead: '引子',
    cover: '封面',
};

/** 一个值转文字（对象走紧凑 JSON·标量按自己的 `toString`·不靠默认字符串化）。 */
function oneText(item: unknown): string {
    if (item === null || item === undefined) {
        return '';
    }
    if (typeof item === 'string') {
        return item;
    }
    if (typeof item === 'number' || typeof item === 'boolean' || typeof item === 'bigint') {
        return item.toString();
    }
    if (typeof item === 'symbol') {
        return item.description ?? '';
    }
    return JSON.stringify(item);
}

/** 一个 meta 值转一行文字（数组拼 `/`）。 */
function scalarText(value: unknown): string {
    if (Array.isArray(value)) {
        return value
            .map((item: unknown) => oneText(item))
            .filter((item: string) => item !== '')
            .join('/');
    }
    return oneText(value);
}

/** 当正文话呈的键（不在副行一重复）。 */
const proseKeys = ['line', 'intro'];

/** 副行一：账面字段（空值不呈·`tags` 数组拼成一行）。 */
function metaChips(meta: BookRowView['meta']): string {
    const parts: string[] = [];
    for (const [key, value] of Object.entries(meta ?? {})) {
        if (proseKeys.includes(key)) {
            continue;
        }
        const text = scalarText(value);
        if (text === '') {
            continue;
        }
        parts.push(`${metaLabels[key] ?? key} ${text}`);
    }
    return parts.join(' · ');
}

/** 副行二：一句话卖点与简介（书自己的话·单独一行好读）。 */
function proseLines(meta: BookRowView['meta']): string[] {
    const lines: string[] = [];
    for (const key of proseKeys) {
        const value = (meta ?? {})[key];
        if (typeof value === 'string' && value.trim() !== '') {
            lines.push(value.trim());
        }
    }
    return lines;
}

export function createBooksPanel(): PanelModule {
    let slice: BooksSlice | null = null;

    const panel: PanelModule = {
        id: 'books',
        title: '书目',
        slices: ['books'],
        writes: ['POST /api/book'],
        keymap: [{ keys: 'N', action: '焦点到书名输入（建一本新书）' }],

        mount(host: HTMLElement, ctx: UiContext): void {
            const wrap = el('div', 'panel-books');
            const bar = el('div', 'panel-bar');
            const summary = el('span', 'panel-summary');
            bar.append(el('span', 'bar-label', '书目登记'), summary);

            const form = el('div', 'books-form');
            const title = document.createElement('input');
            title.type = 'text';
            title.className = 'books-title';
            title.placeholder = '新书名（至少 2 个字·非法字符换成 -）';
            const create = document.createElement('button');
            create.type = 'button';
            create.className = 'act-btn act-pri';
            create.textContent = '建一本新书';
            create.title =
                '建一本新书：落首章四件（剧情／骨架／正文／状态）并把当前书指过去·只页面同源（AI 会话不得代建）';
            form.append(
                title,
                create,
                el('span', 'books-hint', '切书需要每本书一个项目会话·这一版暂未开放（书目与骨架已登记）')
            );

            const list = el('div', 'books-list');
            wrap.append(bar, form, list);
            host.append(wrap);

            function paint(): void {
                if (slice === null) {
                    return;
                }
                list.replaceChildren();
                for (const row of slice.rows) {
                    const card = el('div', `books-card${row.cur ? ' cur' : ''}`);
                    const head = el('div', 'books-head');
                    head.append(el('span', 'books-name', row.title === '' ? row.id : row.title));
                    if (row.cur) {
                        head.append(el('span', 'books-chip chip-cur', '当前书'));
                    }
                    head.append(el('span', 'books-count', `剧情件 ${row.chapters} 章`));
                    const metaText = metaChips(row.meta);
                    card.append(
                        head,
                        el(
                            'div',
                            'books-sub',
                            `目录 ${row.dir} · id ${row.id}${metaText === '' ? '' : ` · ${metaText}`}`
                        )
                    );
                    for (const lineText of proseLines(row.meta)) {
                        card.append(el('div', 'books-prose', lineText));
                    }
                    list.append(card);
                }
                summary.textContent = `共 ${slice.rows.length} 本 · 当前 ${slice.cur} · 登记件 ${slice.file}`;
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('books', { force: true }),
                        timeoutAfter(8000, '取书目超时'),
                    ]);
                    paint();
                } catch (error) {
                    ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                }
            }

            let armed = false;
            async function submit(): Promise<void> {
                create.disabled = true;
                try {
                    // 判 2：建书是往书目登记里追加·锁＝登记件的现值指纹。
                    const regRev = (await ctx.store.loadAs('books', { force: true })).rev;
                    const result = await requestApi('POST /api/book', {
                        op: 'create',
                        title: title.value,
                        rev: regRev,
                    });
                    ctx.notify(
                        `已建《${result.created}》·首章四件已落（${result.seeded.length} 份）·书目登记写回前已备份 ${
                            result.backupRel === '' ? '无' : result.backupRel
                        }·注意：当前书指针已指过去，但这一版各屏仍读根目录（切书未开放）`
                    );
                    title.value = '';
                    await refresh();
                } catch (error) {
                    ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                } finally {
                    armed = false;
                    create.disabled = false;
                    create.textContent = '建一本新书';
                }
            }

            create.addEventListener('click', () => {
                if (title.value.trim().length < 2) {
                    ctx.notify('书名至少 2 个字', 'warn');
                    return;
                }
                if (!armed) {
                    armed = true;
                    create.textContent = `确认建《${title.value.trim()}》（当前书会指过去）`;
                    return;
                }
                void submit();
            });

            title.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') {
                    create.click();
                }
            });

            function onKey(event: KeyboardEvent): void {
                if ((event.key === 'n' || event.key === 'N') && event.target === document.body) {
                    event.preventDefault();
                    title.focus();
                }
            }

            document.addEventListener('keydown', onKey);

            paint();
            void refresh();
            const unsubscribe = ctx.store.subscribe('books', () => {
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
