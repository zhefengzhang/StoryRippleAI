/** 世界观／规则库／标准库＝同一份读器的三个筛子（旧平台顶栏「创作事实」里那三个入口共用 `drawLibrary`）。
 *  现在只登记世界观那一屏：规则库与标准库整类停用（§5 第 11 条·不登记在 `ui/src/register.ts`·读链开关在契约 `libraryOpenKinds`）。
 *  世界观这一屏读的是 JSON 那一棵（`实验/storygraph-试点/facts/`）：md 一律退出读链（§5 第 10 条·文案不再说 md）。
 *  DOM 照旧平台 `tools/web/50-library-foresh-md.js:2-45`：`#body` 里一个 `.cols`，
 *  每份 md 一个 `.panel`：组标题 `.panel h3` ＋ 每个标题行一条 `.kv`（`:行号` ＋ 标题 ＋ 悬停的 ✎／🗑）。
 *  组标题按旧 ink 层（`99b-layer.js:4801-4810`）收路径：只剩路径的标题整条收起（世界观那一屏），带路径 chip 的只摘 chip（规则库）。
 *  点一行开的是文档抽屉 `libraryDoc.ts`（旧 `#docsheet`），不是屏内的一栏读窗。
 *  三份的差别只有筛子：world＝一份取 60 条标题行、rules＝四份本体＋一份索引各 12 条、standards＝每份 6 条·一页 120 份带「加载更多」
 *  （上限在服务端一处给＝契约的 `libraryHeadCapByKind`·界面不再自己切）。
 *  限制：改一份 md／删一节接了真写回（`POST /api/mdedit`·锁＝这份 md 的现值指纹）；整份删除走 `POST /api/fileop`（归档不销毁）；
 *        清单走切片（`ctx.store.loadAs('library', { params })`）、单文不是切片走直调（C-03）；
 *        不把 `library` 写进面板 `slices`（否则每次进屏都烧一次全库扫·C-02）——面板自己取、自己订阅（C-01）。
 *  标题行形状＝旧 `md_headings()` 同形（`{line,title}`·`title` 是行原文、带 `#`）：`.kv` 那一列的行号与开那一节的落点都读它。 */
import { libraryKinds, type LibraryKind, type LibraryRow, type LibrarySlice } from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { createDocSheet, type DocSheet } from '@ui/library/libraryDoc';
import { paintFactPanel } from '@ui/library/libraryFactPanel';

/** 旧 `platform_data.py:1115-1116`：规则库那五份根文档的固定序（四份本体在前·规则索引速查表在最后）。 */
const rulesOrder: readonly string[] = [
    '仙管所写作陷阱库.md',
    '仙管所写作语义库.md',
    '仙管所写作参考经验.md',
    '仙管所写作风格指南.md',
    '规则索引速查表.md',
];

/** 组标题：旧 `library()` 给规则库的是短名（去掉「仙管所写作」前缀与 `.md`），标准库是文件名去 `.md`。
 *  世界观不再显盘上路径（负责人 2026-11-26 定：界面上不给用户看实现相关的内容）·只显「世界观」。 */
function panelLabel(row: LibraryRow, panelId: string): string {
    const base = row.path.split('/').pop() ?? row.path;
    if (panelId === 'world') {
        return '世界观';
    }
    if (panelId === 'rules') {
        return base.replace(/^仙管所写作/, '').replace(/\.md$/, '');
    }
    return base.replace(/\.md$/, '');
}

/** 只剩路径的组标题要收起（旧 `skinLibPaths()` 的判据）。 */
function looksLikePath(label: string): boolean {
    return label.includes('/') || /\.md$/i.test(label);
}

interface LibraryPanelOptions {
    /** 面板 id＝导航与深链的键（旧平台的入口名：world／rules／standards）。 */
    readonly id?: string;
    readonly title?: string;
    /** 这一屏限定的种类（三个入口各自的筛子）。 */
    readonly kinds?: readonly LibraryKind[];
}

/** 一条标题行（旧 `rows()`：`.kv` ＝ `<b>:行号</b>` ＋ `<span data-open>` ＋ 悬停的 `.ops`）。 */
function kvNode(path: string, line: number, title: string): HTMLElement {
    const row = el('div', 'kv');
    row.append(el('b', null, line > 0 ? `:${line}` : ''));
    const label = el('span', null, title);
    label.dataset.open = line > 0 ? `${path}|${line}` : path;
    label.style.cursor = 'pointer';
    row.append(label);
    const ops = el('span', 'ops');
    const edit = document.createElement('button');
    edit.className = 'act';
    edit.type = 'button';
    edit.dataset.edit = 'md';
    edit.dataset.path = path;
    edit.dataset.key = line > 0 ? `${path}|${line}` : path;
    edit.title = '就地改';
    edit.textContent = '✎';
    const del = document.createElement('button');
    del.className = 'act dan';
    del.type = 'button';
    del.dataset.delop = 'md';
    del.dataset.path = path;
    del.dataset.key = line > 0 ? `${path}|${line}` : path;
    del.title = '删除（二次确认）';
    del.textContent = '🗑';
    ops.append(edit, del);
    row.append(ops);
    return row;
}

function createLibraryPanel(options: LibraryPanelOptions = {}): PanelModule {
    const allowedKinds: readonly LibraryKind[] = options.kinds ?? libraryKinds;
    const panelId = options.id ?? 'library';
    const panelTitle = options.title ?? '文库';
    const panelPage = panelId === 'standards' ? 120 : 400;

    let host: HTMLElement | null = null;
    let ctx: UiContext | null = null;
    let rows: LibraryRow[] = [];
    let shown = 0;
    let unsubscribe: (() => void) | null = null;
    let refreshTimer: number | null = null;
    let armedDelete = '';
    let openDocSheet: DocSheet | null = null;

    const cols = el('div', 'cols');
    const failure = createFetchFailure('取文库失败', () => {
        void load(false);
    });

    function sortRows(merged: LibraryRow[]): LibraryRow[] {
        if (panelId !== 'rules') {
            return merged;
        }
        const rankOf = (row: LibraryRow): number => {
            const base = row.path.split('/').pop() ?? row.path;
            const index = rulesOrder.indexOf(base);
            return index < 0 ? rulesOrder.length : index;
        };
        return [...merged].sort((a, b) => rankOf(a) - rankOf(b));
    }

    function paint(): void {
        cols.replaceChildren();
        const page = rows.slice(0, shown);
        for (const row of page) {
            const panelBox = el('div', 'panel');
            const label = panelLabel(row, panelId);
            const heading = el('h3', null, label);
            if (looksLikePath(label)) {
                heading.style.display = 'none';
            }
            // 世界观那一本（结构化档）自己带「名称＋种类」的抬头，这里不再叠一层组标题（信息重复）。
            if (!row.name.endsWith('.json')) {
                panelBox.append(heading);
            }
            /* JSON 那一本（StoryGraph 契约形状的世界观）就地逐条铺开（每条自带改／删／加）。
             *  md 与 JSON 不共存（负责人 2026-11-25）：世界观这一栏服务端只列 JSON，
             *  其余两类（规则本体／规则索引／写作标准库）仍是 md，照旧列标题行。 */
            if (row.name.endsWith('.json') && ctx !== null) {
                const context = ctx;
                panelBox.classList.add('panel-fact');
                const body = el('div', 'lf-fact-host');
                panelBox.append(body);
                void paintFactPanel(body, {
                    ctx: context,
                    path: row.path,
                    onError: (message) => {
                        body.replaceChildren(el('div', 'empty', message));
                    },
                });
            } else {
                for (const head of row.heads) {
                    panelBox.append(kvNode(row.path, head.line, head.title));
                }
            }
            cols.append(panelBox);
        }
        if (shown < rows.length) {
            const more = el('div', 'panel');
            more.style.display = 'grid';
            more.style.placeItems = 'center';
            more.style.minHeight = '120px';
            const btn = el('button', 'stbtn', `加载更多·当前 ${shown}/${rows.length}`);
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
                el('div', 'empty', panelId === 'world' ? '世界观还没有条目' : `这一屏还没有条目（${panelTitle}）`)
            );
        }
        // 屏头读数＝旧 `00-core.js:204-206`：world／standards＝「条目 N」（标题行数）·rules＝「本体 N」（份数）。
        const stat = ctx?.statHost() ?? null;
        if (stat !== null) {
            if (panelId === 'rules') {
                stat.innerHTML = '<span class="pill">本体 <b id="rulecnt">0</b></span>';
                const num = stat.querySelector<HTMLElement>('#rulecnt');
                if (num !== null) {
                    num.textContent = String(rows.length);
                }
            } else {
                const pillId = panelId === 'world' ? 'worldcnt' : 'stdcnt';
                stat.innerHTML = `<span class="pill">条目 <b id="${pillId}">0</b></span>`;
                const num = stat.querySelector<HTMLElement>(`#${pillId}`);
                if (num !== null) {
                    /* 旧 `drawLibrary`：world 那枚＝这一份的标题行数·standards 那枚＝份数（`ALL.length`）。
                     * 世界观现在多了一份 JSON（StoryGraph 契约形状那本），两本都在清单里：
                     * 条目数按 JSON 那一本的 facts 条数算（它是新真相），没有 JSON 才回退到 md 的标题行数。 */
                    const jsonRow = rows.find((row) => row.name.endsWith('.json'));
                    // 世界观那一枚数的是**条目条数**，不是清单里有几行：JSON 档在清单里只占一行（第一条是档名占位·行号 0），
                    // 真的条目是行号大于 0 那几条（一条一节）。没有就直接显 0（负责人 2026-11-26 报的「明明没有条目却显条目 1」）。
                    num.textContent = String(
                        panelId === 'world'
                            ? (jsonRow?.heads.filter((head) => head.line > 0).length ?? rows[0]?.heads.length ?? 0)
                            : rows.length
                    );
                }
            }
        }
    }

    async function load(force: boolean): Promise<void> {
        if (ctx === null) {
            return;
        }
        try {
            const parts: LibrarySlice[] = [];
            for (const kind of allowedKinds) {
                parts.push(
                    await Promise.race([
                        ctx.store.loadAs('library', { params: { kind, offset: '0', limit: '400' }, force }),
                        timeoutAfter(9000, '取文库清单超时'),
                    ])
                );
            }
            rows = sortRows(parts.flatMap((part) => part.rows));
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

    /** 屏上那一排 🗑：带行号＝删那一节（`POST /api/mdedit` 的 section 模式·空 text）；不带＝归档整份（`POST /api/fileop`）。 */
    async function deleteTarget(key: string): Promise<void> {
        const [path = '', rawLine = ''] = key.split('|');
        const line = Number(rawLine) || 0;
        if (path === '') {
            return;
        }
        try {
            const file = await requestApi('GET /api/libraryfile', { path });
            if (line > 0) {
                const out = await requestApi('POST /api/mdedit', {
                    path,
                    mode: 'section',
                    line,
                    text: '',
                    rev: file.rev,
                });
                ctx?.notify(`已删这一节（${out.path} 第 ${line} 行起·${out.sectionLines} 行·改前已备份）`);
            } else {
                const out = await requestApi('POST /api/fileop', { op: 'delete', path, rev: file.rev });
                ctx?.notify(`这一份已归档（可撤销）：${out.archive}`);
            }
            await load(true);
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx?.notify(message, level),
                forceRetry: () => void deleteTarget(key),
                reload: () => void load(true),
                anchor: () => host,
            });
        }
    }

    const panel: PanelModule = {
        id: panelId,
        title: panelTitle,
        // 不把 `library` 写进这里：进屏就全库扫一遍不划算（C-02 同一口径）——面板自己取、自己订阅。
        slices: [],
        writes: ['POST /api/mdedit', 'POST /api/fileop'],

        mount(nextHost: HTMLElement, nextCtx: UiContext) {
            host = nextHost;
            ctx = nextCtx;
            // 旧 `createDocSheet` 要一个 `UiContext`·这里补上（写回与报错都走它那一侧的 `notify`）
            const docSheet = createDocSheet(nextCtx);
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
                    const rowLine = Number((key.split('|')[1] ?? '') || '0');
                    if (armedDelete !== key) {
                        armedDelete = key;
                        // 带行号那一行＝删标题下的那一节（`mdedit` 的 section 模式）；行上没有行号＝只能归档整份（`fileop`）。
                        del.textContent = rowLine > 0 ? '确认删这一节?' : '确认删整份?';
                        nextCtx.notify(
                            rowLine > 0
                                ? `删除要二次确认：只换这一节（从第 ${rowLine} 行起）·写前备份 tmp/备份/·事件日志登记·可撤销`
                                : '删除要二次确认：这一行没有行号·这一笔归档的是整份文件（可撤销）'
                        );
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

            // 平台外改过 md（watcher 认出）→ 清单跟着刷（这一屏存在的意义就在这条链上）
            unsubscribe = nextCtx.store.subscribe('library', () => {
                if (refreshTimer !== null) {
                    window.clearTimeout(refreshTimer);
                }
                refreshTimer = window.setTimeout(() => {
                    refreshTimer = null;
                    void load(true);
                }, 250);
            });
            const wanted = new URLSearchParams(window.location.search).get('path');
            const editSec = new URLSearchParams(window.location.search).get('editsec') !== null;
            void load(false).then(() => {
                if (wanted !== null && wanted !== '') {
                    void openDoc(wanted, Number(new URLSearchParams(window.location.search).get('line')) || 0);
                    return;
                }
                if (editSec) {
                    // 旧 `drawLibrary` 的 `?editsec=`：点开屏上第一条·再把第一个标题的就地改框开起来
                    const first = rows[0];
                    if (first !== undefined) {
                        void openDoc(first.path, 0).then(() => openDocSheet?.editFirstSection());
                    }
                }
            });
            panel.unmount = () => {
                if (unsubscribe !== null) {
                    unsubscribe();
                    unsubscribe = null;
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
