/** 世界观屏＝文库读器的唯一入口（旧平台顶栏「创作事实」里那三个入口共用 `drawLibrary`，
 *  规则库与写作标准库已整类退役·负责人 2026-12-08 定 B）。
 *  载体只剩 JSON 那一本（当前书目录下的 `世界观.json`）——md 读链已退役（§5 第 10 条）。
 *  DOM：`#body` ���一个 `.cols`，每份档一个 `.panel`；JSON 档走 `paintFactPanel` 就地逐条铺开（每条自带改／删／加）。
 *  点一条开的是文档抽屉 `libraryDoc.ts`（旧 `#docsheet`），不是屏内的一栏读窗。
 *  限制：整份删除走 `POST /api/fileop`（归档不销毁）；清单走切片（`ctx.store.loadAs('library', { params })`）、
 *        单文不是切片走直调（C-03）；不把 `library` 写进面板 `slices`（否则每次进屏都烧一次全库扫·C-02）
 *        ——面板自己取、自己订阅（C-01）。
 *  条目形状＝`{index,title}`（`index` 是档内序号、不是行号；JSON 没有行号）。 */
import type { LibraryRow, LibrarySlice } from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import { writeVia } from '@ui/common/writeButton';
import { el } from '@ui/runtime/dom';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { bindSlice, type SliceBinding } from '@ui/runtime/bindSlice';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { createDocSheet, type DocSheet } from '@ui/library/libraryDoc';
import { paintFactPanel } from '@ui/library/libraryFactPanel';
import * as view from '@ui/library/libraryView.css';
import * as ds from '@ui/design-system/pill.css';

interface LibraryPanelOptions {
    /** 面板 id＝导航与深链的键（现在只有 `world`）。 */
    readonly id?: string;
    readonly title?: string;
}

/** 一条标题行（旧 `rows()`：`.kv` ＝ `<b>:行号</b>` ＋ `<span data-open>` ＋ 悬停的 `.ops`）。 */
function kvNode(path: string, line: number, title: string): HTMLElement {
    const row = el('div', { class: 'kv' });
    row.append(el('b', { text: line > 0 ? `:${line}` : '' }));
    const label = el('span', { text: title });
    label.dataset.open = line > 0 ? `${path}|${line}` : path;
    label.style.cursor = 'pointer';
    row.append(label);
    const ops = el('span', { class: 'ops' });
    const edit = document.createElement('button');
    edit.className = 'act';
    edit.type = 'button';
    edit.dataset.edit = 'doc';
    edit.dataset.path = path;
    edit.dataset.key = line > 0 ? `${path}|${line}` : path;
    edit.title = '就地改';
    edit.textContent = '✎';
    const del = document.createElement('button');
    del.className = 'act dan';
    del.type = 'button';
    del.dataset.delop = 'doc';
    del.dataset.path = path;
    del.dataset.key = line > 0 ? `${path}|${line}` : path;
    del.title = '删除（二次确认）';
    del.textContent = '🗑';
    ops.append(edit, del);
    row.append(ops);
    return row;
}

function createLibraryPanel(options: LibraryPanelOptions = {}): PanelModule {
    const panelTitle = options.title ?? '世界观';
    /** 一页放几份档（只有一本，留这个量是为了将来放更多档时的分页口径不变）。 */
    const panelPage = 400;

    let host: HTMLElement | null = null;
    let ctx: UiContext | null = null;
    let rows: LibraryRow[] = [];
    let shown = 0;
    let binding: SliceBinding | null = null;
    let refreshTimer: number | null = null;
    let armedDelete = '';
    let openDocSheet: DocSheet | null = null;

    const cols = el('div', { class: 'cols' });
    const failure = createFetchFailure('取文库失败', () => {
        void load(false);
    });

    function paint(): void {
        cols.replaceChildren();
        const page = rows.slice(0, shown);
        for (const row of page) {
            const panelBox = el('div', { class: 'panel' });
            // JSON 档自己带「名称＋种类」的抬头，这里不再叠一层组标题（信息重复）。
            /* JSON 那一本（StoryGraph 契约形状的世界观）就地逐条铺开（每条自带改／删／加）。
             *  md 与 JSON 不共存（负责人 2026-11-25）：世界观这一栏服务端只列 JSON，
             *  其余两类（规则本体／规则索引／写作标准库）仍是 md，照旧列标题行。 */
            if (ctx !== null) {
                const context = ctx;
                panelBox.classList.add(view.factPanel);
                const body = el('div', { class: view.factHost });
                panelBox.append(body);
                void paintFactPanel(body, {
                    ctx: context,
                    path: row.path,
                    onError: (message) => {
                        body.replaceChildren(el('div', { class: 'empty', text: message }));
                    },
                });
            } else {
                // 非 JSON 载体的兜底分支（当前读链里不会走到：只剩 JSON 那一本）。
                // 留着是因为形状上  对任何载体都成立——将来接别的载体不必改这一层。
                for (const entry of row.entries) {
                    panelBox.append(kvNode(row.path, entry.index, entry.title));
                }
            }
            cols.append(panelBox);
        }
        if (shown < rows.length) {
            const more = el('div', { class: 'panel' });
            more.style.display = 'grid';
            more.style.placeItems = 'center';
            more.style.minHeight = '120px';
            const btn = el('button', { class: 'stbtn', text: `加载更多·当前 ${shown}/${rows.length}` });
            btn.setAttribute('type', 'button');
            btn.id = 'std-more';
            btn.addEventListener('click', () => {
                shown = Math.min(shown + panelPage, rows.length);
                paint();
            });
            more.append(btn);
            cols.append(more);
        }
        if (rows.length === 0) {
            // 世界观只读 JSON 那一棵（md 不在读链·§5 第 10 条）：空态说清读的是哪里，不再写「没有对得上的 md」。
            cols.append(
                el('div', {
                    class: 'empty',
                    text: `${panelTitle}还没有条目`,
                })
            );
        }
        // 屏头读数：「条目 N」＝这一份档的 facts 条数（JSON 档在清单里只占一行·第一条是档名占位 index 0）。
        const stat = ctx?.statHost() ?? null;
        if (stat !== null) {
            stat.innerHTML = `<span class="${ds.pill}">条目 <b id="worldcnt">0</b></span>`;
            const num = stat.querySelector<HTMLElement>('#worldcnt');
            if (num !== null) {
                num.textContent = String(rows[0]?.entries.filter((entry) => entry.index > 0).length ?? 0);
            }
        }
    }

    async function load(force: boolean): Promise<void> {
        if (ctx === null) {
            return;
        }
        try {
            // 只有一个种类：一次取完，不再按 kind 循环拼（那个循环是为「三个入口各自的筛子」写的）。
            const slice: LibrarySlice = await Promise.race([
                ctx.store.loadAs('library', { params: { kind: 'worldview', offset: '0', limit: '400' }, force }),
                timeoutAfter(9000, '取文库清单超时'),
            ]);
            rows = [...slice.rows];
            if (shown === 0) {
                shown = Math.min(panelPage, rows.length);
            }
            failure.clear();
            paint();
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            failure.show(message);
            ctx.notify(`取文库清单失败：${message}`, 'error');
        }
    }

    async function openDoc(path: string, line: number): Promise<void> {
        const docSheet = openDocSheet;
        if (docSheet === null || path === '') {
            return;
        }
        docSheet.open({ path, text: '', rev: '' }, line);
        try {
            const file = await Promise.race([
                requestApi('GET /api/libraryfile', { path }),
                timeoutAfter(8000, '取这一份全文超时'),
            ]);
            docSheet.open({ path: file.path, text: file.text, rev: file.rev }, line);
        } catch (error) {
            docSheet.open(
                { path, text: `读不出来：${error instanceof Error ? error.message : String(error)}`, rev: '' },
                line
            );
        }
    }

    /** 屏上那一排 🗑：归档整份（`POST /api/fileop`·md 写回已退役·没有「只删一节」这一笔了）。 */
    async function deleteTarget(key: string): Promise<void> {
        const [path = ''] = key.split('|');
        if (path === '') {
            return;
        }
        // 取现值指纹（GET）与归档（POST）包在同一个 action 里（同 `assetsPanel.deleteAsset`：
        // 原来任一笔出错都走同一道 409 处置，拆开会变成两套分支）。
        const out = await writeVia(
            ctx === null ? null : { writes: ctx.writes },
            'fileop',
            async () => {
                const file = await requestApi('GET /api/libraryfile', { path });
                return requestApi('POST /api/fileop', { op: 'delete', path, rev: file.rev });
            },
            {
                notify: (message, level) => ctx?.notify(message, level),
                forceRetry: () => void deleteTarget(key),
                reload: () => void load(true),
                anchor: () => host,
            }
        );
        if (out === null) {
            return;
        }
        ctx?.notify(`这一份已归档（可撤销）：${out.archive}`);
        await load(true);
    }

    const panel: PanelModule = {
        id: options.id ?? 'world',
        title: panelTitle,
        // 字号跟顶栏乘子走（世界观／资产库这类列表与表单，字变大不会坏版）。
        surface: 'content',
        // 不把 `library` 写进这里：进屏就全库扫一遍不划算（C-02 同一口径）——面板自己取、自己订阅。
        slices: [],
        writes: ['POST /api/fileop'],

        mount(nextHost: HTMLElement, nextCtx: UiContext) {
            host = nextHost;
            ctx = nextCtx;
            // 文档抽屉只读（md 写回已退役）·这里补上屏体（报错与定位读数走它那一侧）。
            const docSheet = createDocSheet();
            openDocSheet = docSheet;
            host.append(failure.node, cols);
            document.body.append(docSheet.element);

            cols.addEventListener('click', (event: MouseEvent) => {
                const target = event.target;
                if (!(target instanceof Element)) {
                    return;
                }
                const edit = target.closest<HTMLElement>('[data-edit="md"]');
                if (edit !== null) {
                    event.stopPropagation();
                    const key = edit.dataset.key ?? edit.dataset.path ?? '';
                    const [path = '', rawLine = ''] = key.split('|');
                    void openDoc(path, Number(rawLine) || 0);
                    return;
                }
                const del = target.closest<HTMLElement>('[data-delop="md"]');
                if (del !== null) {
                    event.stopPropagation();
                    const key = del.dataset.key ?? del.dataset.path ?? '';
                    if (armedDelete !== key) {
                        armedDelete = key;
                        del.textContent = '确认删整份?';
                        nextCtx.notify('删除要二次确认：这一笔归档的是整份文件（可撤销）');
                        return;
                    }
                    armedDelete = '';
                    del.textContent = '🗑';
                    void deleteTarget(key);
                    return;
                }
                const row = target.closest<HTMLElement>('.kv') ?? target.closest<HTMLElement>('[data-open]');
                if (row === null) {
                    return;
                }
                const holder = row.querySelector<HTMLElement>('[data-open]') ?? row;
                const raw = holder.dataset.open ?? '';
                if (raw === '') {
                    return;
                }
                const [path = '', lineRaw = ''] = raw.split('|');
                void openDoc(path, Number(lineRaw) || 0);
            });

            // 平台外改过 md（watcher 认出）→ 清单跟着刷（这一屏存在的意义就在这条链上）。
            // 250ms 防抖收进 bindSlice 的 debounceMs（一次事件会连发好几条·不防抖就并发拉好几轮）。
            // fetch: false——这一片名其实是「按 kind 拉好几趟再拼」的聚合，取数在 load() 里；
            // 绑定只当「失效钩子」用，不再自己白拉一轮。
            // 不再叠 250ms 防抖：服务端 watcher 已先防抖（150ms）再 publish，屏里再叠一层只会让这一屏慢半拍。
            binding = bindSlice(nextCtx.store, 'library', {
                render: () => undefined,
                onInvalidate: () => {
                    void load(true);
                },
            });
            const wanted = new URLSearchParams(window.location.search).get('path');
            void load(false).then(() => {
                if (wanted !== null && wanted !== '') {
                    void openDoc(wanted, Number(new URLSearchParams(window.location.search).get('line')) || 0);
                }
            });
            panel.unmount = () => {
                if (binding !== null) {
                    binding.dispose();
                    binding = null;
                }
                if (refreshTimer !== null) {
                    window.clearTimeout(refreshTimer);
                    refreshTimer = null;
                }
                docSheet.destroy();
                openDocSheet = null;
                host?.replaceChildren();
                host = null;
                ctx = null;
            };
        },
    };

    return panel;
}

export { createLibraryPanel };
