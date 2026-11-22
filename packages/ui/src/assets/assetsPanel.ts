/** 资产面＝五库三区的清单与单档全文（旧平台「资产库」那一面的对应面·本期只读）。
 *  使用时机：导航选到「资产」时挂载；筛（库／区／名称）与分页都在服务端，页面只呈结果。
 *  限制：清单不含正文（点开一份才读全文·服务端有界 LRU）；写资产档与整文件删除归档本期未迁（P3 后半）·
 *        所以这一屏不摆写回钮；md 用轻量渲染（只换形状不改字）。 */
import type { AssetIndexRow, AssetListSlice, AssetCardView } from '@contracts';
import { isAssetArea, isAssetLib } from '@contracts';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { renderMarkdown } from '@ui/common/markdown';
import { el } from '@ui/common/cells';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { createVirtualList, type VirtualList } from '@ui/common/virtualList';

const pageSize = 300;

const libChoices: readonly (readonly [string, string])[] = [
    ['', '五库全部'],
    ['角色库', '角色库'],
    ['种族库', '种族库'],
    ['组织库', '组织库'],
    ['场景库', '场景库'],
    ['道具库', '道具库'],
];

const areaChoices: readonly (readonly [string, string])[] = [
    ['', '三区全部'],
    ['已入文', '已入文'],
    ['待入文', '待入文'],
    ['候选', '候选'],
];

function sizeLabel(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    return `${(bytes / 1024).toFixed(1)} KB`;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

const panel: PanelModule = {
    id: 'assets',
    title: '资产',
    slices: [],
    keymap: [
        { keys: 'F', action: '焦点到名称过滤框' },
        { keys: 'Enter', action: '打开焦点那一行的资产档全文' },
    ],
    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-assets');
        const bar = el('div', 'panel-bar');
        const libBox = el('div', 'filter-group');
        const areaBox = el('div', 'filter-group');
        const search = document.createElement('input');
        search.type = 'search';
        search.className = 'sess-search';
        search.placeholder = '按名称过滤（服务端筛）';
        const summary = el('span', 'panel-summary', '加载中…');
        const body = el('div', 'assets-body');
        const list = el('div', 'assets-list');
        const read = el('div', 'assets-read');
        const failure = createFetchFailure('取不到资产清单', () => void load(false));
        bar.append(libBox, areaBox, search, failure.node, summary);

        let lib = '';
        let area = '';
        let name = '';
        let slice: AssetListSlice | null = null;
        let selected = '';

        function chip(label: string, on: boolean, onPick: () => void, group: HTMLElement): void {
            const button = el('button', on ? 'filter-chip active' : 'filter-chip', label);
            button.setAttribute('type', 'button');
            button.addEventListener('click', () => {
                onPick();
                void load(false);
            });
            group.append(button);
        }

        function paintChips(): void {
            libBox.replaceChildren();
            areaBox.replaceChildren();
            for (const [value, label] of libChoices) {
                chip(label, lib === value, () => (lib = value), libBox);
            }
            for (const [value, label] of areaChoices) {
                chip(label, area === value, () => (area = value), areaBox);
            }
        }

        async function openCard(path: string): Promise<void> {
            selected = path;
            paintList();
            // 卡面路径写进地址栏（不刷新）：刷新保持这一档、别的屏能链到某一档。
            const url = new URL(window.location.href);
            url.searchParams.set('path', path);
            window.history.replaceState(null, '', url);
            read.replaceChildren(el('div', 'assets-read-head', '读全文中…'));
            try {
                const card: AssetCardView = await Promise.race([
                    requestApi('GET /api/asset', { path }),
                    timeoutAfter(6000, '取这一档全文超时'),
                ]);
                paintCard(card);
            } catch (error) {
                read.replaceChildren(el('div', 'cell-warn', `读不出这一份：${messageOf(error)}`));
            }
        }

        function paintCard(card: AssetCardView): void {
            read.replaceChildren();
            const head = el('div', 'assets-read-head');
            head.append(
                el('span', 'assets-read-title', card.path.split('/').pop() ?? card.path),
                el('span', 'assets-read-meta', `${card.path} · ${card.carrier} · 指纹 ${card.rev}`)
            );
            read.append(head);
            if (card.carrier === 'json' && card.fields !== null) {
                const pre = el('pre', 'md-code', JSON.stringify(card.fields, null, 2));
                read.append(pre);
                return;
            }
            const box = el('div', 'md-body');
            renderMarkdown(box, card.text);
            read.append(box);
        }

        function renderRow(row: AssetIndexRow): HTMLElement {
            const line = el('div', row.path === selected ? 'asset-row active' : 'asset-row');
            line.tabIndex = 0;
            line.dataset.path = row.path;
            line.append(
                el('span', 'asset-title', row.title),
                el('span', 'asset-meta', `${row.lib} · ${row.area} · ${sizeLabel(row.sizeBytes)}`)
            );
            line.addEventListener('click', () => void openCard(row.path));
            line.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    void openCard(row.path);
                }
            });
            return line;
        }

        const vlist: VirtualList<AssetIndexRow> = createVirtualList<AssetIndexRow>(list, {
            render: (row) => renderRow(row),
            // 重画后把屏上真实行数带进汇总行＝虚拟化的现场读数。
            onRender: () => paintSummary(),
        });

        function paintList(): void {
            if (slice === null) {
                vlist.setItems([]);
                vlist.setFooter(null);
                return;
            }
            if (slice.items.length === 0) {
                vlist.setItems([]);
                vlist.setFooter(el('div', 'panel-empty', '没有符合条件的资产档。'));
                return;
            }
            vlist.setItems(slice.items);
            if (slice.items.length < slice.total) {
                const more = el('button', 'act-btn', `加载更多（还有 ${slice.total - slice.items.length} 档）`);
                more.setAttribute('type', 'button');
                more.addEventListener('click', () => void load(true));
                vlist.setFooter(more);
            } else {
                vlist.setFooter(null);
            }
        }

        function paintSummary(): void {
            if (slice === null) {
                return;
            }
            summary.textContent = `命中 ${slice.total} 档 · 已取 ${slice.items.length} · 每页 ${slice.limit} · 屏上 ${vlist.renderedCount()} 行${
                selected === '' ? '' : ` · 已开 ${selected.split('/').pop()}`
            }`;
        }

        async function load(append: boolean): Promise<AssetListSlice | null> {
            const offset = append && slice !== null ? slice.items.length : 0;
            const params: Record<string, string> = { name, offset: String(offset), limit: String(pageSize) };
            if (isAssetLib(lib)) {
                params['lib'] = lib;
            }
            if (isAssetArea(area)) {
                params['area'] = area;
            }
            try {
                const got = await Promise.race([
                    ctx.store.loadAs('assets', { params, force: true }),
                    timeoutAfter(8000, '取清单超时'),
                ]);
                if (append && slice !== null) {
                    slice = { ...slice, items: [...slice.items, ...got.items], total: got.total };
                } else {
                    slice = got;
                }
                failure.clear();
                paintChips();
                paintList();
                paintSummary();
            } catch (error) {
                failure.show(messageOf(error));
                ctx.notify(messageOf(error), 'error');
            }
            return slice;
        }

        let timer = 0;
        search.addEventListener('input', () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                name = search.value.trim();
                void load(false);
            }, 250);
        });
        wrap.addEventListener('keydown', (event) => {
            if ((event.key === 'f' || event.key === 'F') && event.target === document.body) {
                event.preventDefault();
                search.focus();
            }
        });

        paintChips();
        read.append(el('div', 'assets-read-empty', '左边点一档，这里读全文（清单不带正文·点开才读盘）。'));
        host.append(wrap);
        wrap.append(bar, body);
        body.append(list, read);
        void (async () => {
            // 深链先开卡（不等清单）：`/assets?path=资产库/角色库/角色库总则.md` 一进来就读那一档。
            // 同时把筛选对齐到那一档的库与区，不然大清单里看不到选中的那一行。
            const wanted = new URLSearchParams(window.location.search).get('path');
            if (wanted !== null && wanted !== '') {
                const parts = wanted.split('/');
                if (isAssetLib(parts[1])) {
                    lib = parts[1];
                }
                if (isAssetArea(parts[2])) {
                    area = parts[2];
                }
                void openCard(wanted);
            }
            const after = await load(false);
            if (wanted !== null && wanted !== '') {
                const index = after === null ? -1 : after.items.findIndex((row) => row.path === wanted);
                if (index >= 0) {
                    vlist.scrollToIndex(index);
                }
            }
        })();

        // 判 8 的闭环：`asset: ['assets']` 广播到这一片时，这一屏要重取清单（C-02：以前没人订阅 `assets`，
        // 平台外新建／改名／删档 watcher 认出来了也上不了屏）。不改成 `slices: ['assets']`——那会让壳每次进屏
        // 先打一次 `GET /api/assets`（1,636 份全扫·白烧）。
        let reloadTimer: number | null = null;
        const unsubscribeAssets = ctx.store.subscribe('assets', () => {
            if (reloadTimer !== null) {
                window.clearTimeout(reloadTimer);
            }
            // 一次批量改动会连发多笔事件：250 ms 内合并成一次重取。
            reloadTimer = window.setTimeout(() => {
                reloadTimer = null;
                void load(false);
            }, 250);
        });

        panel.unmount = () => {
            unsubscribeAssets();
            if (reloadTimer !== null) {
                window.clearTimeout(reloadTimer);
                reloadTimer = null;
            }
            vlist.destroy();
            window.clearTimeout(timer);
        };
    },
};

export function createAssetsPanel(): PanelModule {
    return panel;
}
