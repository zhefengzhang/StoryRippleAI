/** 文库屏＝md 载体的浏览（世界观设定／四份规则本体／规则索引／写作标准库）。
 *  旧平台顶栏「创作事实」里是三个入口（世界观／规则库／标准库）·这一份实现按种类各出一个入口（id 照旧平台的写法：world／rules／standards）。
 *  这一屏补的是判 6 摘掉空映射时缺的那条链：四类 md 载体原先没有切片可刷，watcher 认出平台外改动也刷不到页面
 *  （核查会话第三轮的提醒：写回生效但页面不刷＝看起来做完了型缺口）。
 *  限制：本期只读（写一份 md 与整文件删除归档在下一批·要带实体指纹）；
 *        清单走切片（`ctx.store.loadAs('library', { params })`）、单文不是切片走直调（C-03）；
 *        不把 `library` 写进面板 `slices`（否则每次进屏都烧一次全库扫·C-02 的教训）；订阅与注销成对（C-01）。 */
import {
    isLibraryKind,
    libraryKinds,
    type LibraryFileView,
    type LibraryKind,
    type LibraryRow,
    type LibrarySlice,
} from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { renderMarkdown } from '@ui/common/markdown';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

const kindLabels: Record<LibraryKind, string> = {
    worldview: '世界观设定',
    rules: '规则本体',
    ruleIndex: '规则索引',
    standard: '写作标准库',
};

function sizeLabel(bytes: number): string {
    return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
}

function timeLabel(ms: number): string {
    if (ms <= 0) {
        return '时刻不明';
    }
    const date = new Date(ms);
    const pad = (value: number): string => String(value).padStart(2, '0');
    return date.getFullYear() === new Date().getFullYear()
        ? `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
        : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

interface LibraryPanelOptions {
    /** 面板 id＝导航与深链的键（旧平台的入口名：world／rules／standards）。 */
    readonly id?: string;
    readonly title?: string;
    /** 这一屏限定的种类（多于一类才给「全部」页签）。 */
    readonly kinds?: readonly LibraryKind[];
}

function createLibraryPanel(options: LibraryPanelOptions = {}): PanelModule {
    const allowedKinds: readonly LibraryKind[] = options.kinds ?? libraryKinds;
    const panelId = options.id ?? 'library';
    const panelTitle = options.title ?? '文库';
    let host: HTMLElement | null = null;
    let ctx: UiContext | null = null;
    let slice: LibrarySlice | null = null;
    let file: LibraryFileView | null = null;
    let kindFilter: LibraryKind | '' = allowedKinds.length === 1 ? (allowedKinds[0] ?? '') : '';
    let word = '';
    let unsubscribe: (() => void) | null = null;
    let refreshTimer: number | null = null;
    let onKey: ((event: KeyboardEvent) => void) | null = null;

    const panel = el('div', 'panel panel-library');
    const bar = el('div', 'panel-bar');
    const summary = el('div', 'panel-summary', `选一份${panelTitle}的文档来读`);
    const chips = el('div', 'lib-chips');
    const search = document.createElement('input');
    search.className = 'lib-search';
    search.type = 'search';
    search.placeholder = '按文件名或标题筛';
    const failure = createFetchFailure('取文库失败', () => {
        void load(false);
    });
    bar.append(summary, chips, search, failure.node);

    const body = el('div', 'lib-body');
    const list = el('div', 'lib-list');
    const reader = el('div', 'lib-reader');
    reader.append(
        el(
            'div',
            'panel-empty',
            '左边选一份，或把路径写在地址栏的 `?path=` 上（这一屏只读·要改请直接改盘上的文件，改完这里会跟着刷）'
        )
    );
    body.append(list, reader);
    panel.append(bar, body);

    // 种类页签：全部＋契约点名的四类（顺序与 `libraryKinds` 同一份）
    const kindChips: { node: HTMLElement; kind: LibraryKind | '' }[] = [];
    const addChip = (kind: LibraryKind | '', label: string): void => {
        const chip = el('button', 'chip', label);
        chip.setAttribute('type', 'button');
        chip.addEventListener('click', () => {
            kindFilter = kind;
            paintChips();
            void load(true);
        });
        kindChips.push({ node: chip, kind });
        chips.append(chip);
    };
    // 种类页签：限定多于一类时才给「全部」（只有一类时页签就是多余的）。
    if (allowedKinds.length > 1) {
        addChip('', '全部');
    }
    for (const kind of allowedKinds) {
        addChip(kind, kindLabels[kind]);
    }
    function paintChips(): void {
        for (const entry of kindChips) {
            entry.node.classList.toggle('on', entry.kind === kindFilter);
        }
    }
    paintChips();

    search.addEventListener('input', () => {
        word = search.value.trim();
        void load(true);
    });

    function params(): Record<string, string> {
        const out: Record<string, string> = { offset: '0', limit: '400' };
        if (kindFilter !== '') {
            out['kind'] = kindFilter;
        }
        if (word !== '') {
            out['q'] = word;
        }
        return out;
    }

    async function load(force: boolean): Promise<void> {
        if (ctx === null) {
            return;
        }
        try {
            const next = await Promise.race([
                ctx.store.loadAs('library', { params: params(), force }),
                timeoutAfter(9000, '取文库清单超时'),
            ]);
            slice = next;
            failure.clear();
            paintList();
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            failure.show(message);
            ctx.notify(`取文库清单失败：${message}`, 'error');
        }
    }

    function paintList(): void {
        if (slice === null) {
            return;
        }
        list.replaceChildren();
        if (slice.rows.length === 0) {
            list.append(el('div', 'panel-empty', '没有对得上的文件（换个词，或换一类）'));
        }
        for (const row of slice.rows) {
            list.append(rowNode(row));
        }
        const counts = slice.counts
            .filter((entry) => entry.count > 0 && allowedKinds.includes(entry.kind))
            .map((entry) => `${kindLabels[entry.kind]} ${entry.count}`)
            .join(' · ');
        summary.textContent =
            `命中 ${slice.total} 份 · 屏上 ${slice.rows.length} · ${counts} · 清单指纹 ${slice.rev}` +
            (file === null ? '' : ` · 已读 ${file.path}`);
    }

    function rowNode(row: LibraryRow): HTMLElement {
        const node = el('button', 'lib-row');
        node.setAttribute('type', 'button');
        node.classList.toggle('on', file?.path === row.path);
        const head = el('div', 'lib-row-head');
        head.append(el('span', 'lib-kind', kindLabels[row.kind]), el('span', 'lib-name', row.name));
        const meta = el(
            'div',
            'lib-meta',
            `${sizeLabel(row.size)} · ${timeLabel(row.mtimeMs)} · 标题 ${row.heads.length} 条`
        );
        const sub = row.heads.slice(0, 3).join(' / ');
        node.append(head, meta, sub === '' ? el('span') : el('div', 'lib-sub', sub));
        node.title = `${row.path}\n${row.heads.slice(0, 12).join('\n')}`;
        node.addEventListener('click', () => {
            void openFile(row.path);
        });
        return node;
    }

    async function openFile(path: string): Promise<void> {
        if (ctx === null) {
            return;
        }
        reader.replaceChildren(el('div', 'panel-empty', `读 ${path} 中…`));
        try {
            // 单文不是切片生产者（C-03）：这一条走直调，切片只由 `GET /api/library` 出。
            const next = await Promise.race([
                requestApi('GET /api/libraryfile', { path }),
                timeoutAfter(8000, '取这一份全文超时'),
            ]);
            file = next;
            failure.clear();
            paintReader();
            paintList();
            const url = new URL(window.location.href);
            url.searchParams.set('path', path);
            window.history.replaceState(null, '', url);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            file = null;
            failure.show(message);
            reader.replaceChildren(el('div', 'panel-empty', `读不出来：${message}`));
        }
    }

    function paintReader(): void {
        if (file === null) {
            return;
        }
        reader.replaceChildren();
        const head = el('div', 'lib-file-head');
        head.append(
            el('span', 'lib-kind', kindLabels[file.kind]),
            el('span', 'lib-file-name', file.path),
            el(
                'span',
                'lib-file-meta',
                `${sizeLabel(file.size)} · ${file.lines} 行${file.bom ? ' · 带 BOM' : ''} · 全文指纹 ${file.rev}`
            )
        );
        const prose = el('div', 'lib-md md-body');
        renderMarkdown(prose, file.text);
        reader.append(head, prose);
    }

    return {
        id: panelId,
        title: panelTitle,
        // 不把 `library` 写进这里：进屏就全库扫一遍不划算（C-02 同一口径）——面板自己取、自己订阅。
        slices: [],
        keymap: [
            { keys: '/ 或 F', action: '/＝跳到筛选框 · F＝重取清单' },
            { keys: '点击／回车', action: '读一份全文' },
        ],
        mount(nextHost, nextCtx) {
            host = nextHost;
            ctx = nextCtx;
            host.append(panel);
            // 本屏键位（登记在 `keymap` 里的那两条·在这屏内真生效）
            onKey = (event: KeyboardEvent): void => {
                if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
                    return;
                }
                if (event.key === '/') {
                    event.preventDefault();
                    search.focus();
                } else if (event.key.toLowerCase() === 'f') {
                    event.preventDefault();
                    void load(true);
                }
            };
            document.addEventListener('keydown', onKey);
            // 平台外改过 md（watcher 认出）→ 清单跟着刷（这一屏存在的意义就在这条链上）
            unsubscribe = ctx.store.subscribe('library', () => {
                if (refreshTimer !== null) {
                    window.clearTimeout(refreshTimer);
                }
                refreshTimer = window.setTimeout(() => {
                    refreshTimer = null;
                    void load(true);
                }, 250);
            });
            const wanted = new URLSearchParams(window.location.search).get('path');
            if (wanted !== null && wanted !== '') {
                void openFile(wanted);
            }
            const kindParam = new URLSearchParams(window.location.search).get('kind');
            if (isLibraryKind(kindParam)) {
                kindFilter = kindParam;
                paintChips();
            }
            void load(false);
        },
        unmount() {
            if (unsubscribe !== null) {
                unsubscribe();
                unsubscribe = null;
            }
            if (onKey !== null) {
                document.removeEventListener('keydown', onKey);
                onKey = null;
            }
            if (refreshTimer !== null) {
                window.clearTimeout(refreshTimer);
                refreshTimer = null;
            }
            host?.replaceChildren();
            host = null;
            ctx = null;
        },
    };
}

export { createLibraryPanel };
