/** 资产窗＝五库的卡片网格（点卡即开）＋列表视图，两者都走虚拟画布（`assetsGrid.ts`）。
 *  DOM 照旧平台 `tools/web/30-assets.js:9-58`：`#body` 里一条 `.srcbar`（库／区／视图三组 `.sbtn` ＋ 现场读数 `.pill#agridinfo`）
 *  ＋一个 `#alist`（卡片＝`.vwrap`、列表＝`.scroll`）；屏头两枚胶囊＝旧 `00-core.js:207` 的「档 N」与「视图 卡片／列表」。
 *  点卡开的是旧那张 `#acard` 抽屉（`assetsCard.ts`），不是屏内的一栏读窗。
 *  限制：清单走切片（`ctx.store.loadAs('assets', { params })`·每页 300·滚到底续取），卡面全文走直调（C-03）；
 *        不把 `assets` 写进面板 `slices`（否则每次进屏先扫 1,636 份·C-02）——面板自己取、自己订阅（C-01）；
 *        写回与删档接了真口：保存走 `POST /api/assetfile`（抽屉里）·删除走 `POST /api/fileop`（归档不销毁·已入文区照删）。 */
import {
    isAssetArea,
    isAssetLib,
    type AssetCardArea,
    type AssetCardLib,
    type AssetIndexRow,
    type AssetListSlice,
} from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { createAssetGrid, type AssetView } from '@ui/assets/assetsGrid';
import * as aview from '@ui/assets/assetsView.css';
import { createAssetSheet } from '@ui/assets/assetsCard';
import { mkDialog } from '@ui/common/mkDialog';
import * as ds from '@ui/design-system/pill.css';

const pageSize = 300;

const libChoices: readonly string[] = ['角色库', '种族库', '组织库', '场景库', '道具库', '故事图谱'];
const areaChoices: readonly string[] = ['已入文', '待入文', '候选', '序章试点'];

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

const panel: PanelModule = {
    id: 'assets',
    surface: 'content',
    title: '资产',
    slices: [],
    writes: [
        'POST /api/assetfile',
        'POST /api/fileop',
        'POST /api/factdoc',
        'POST /api/assetnew',
        'POST /api/assetretype',
    ],

    mount(host: HTMLElement, ctx: UiContext): void {
        let lib = '';
        let area = '';
        let view: AssetView = 'card';
        let slice: AssetListSlice | null = null;
        let fetching = false;

        const srcbar = document.createElement('div');
        srcbar.className = 'srcbar';
        const info = document.createElement('span');
        info.className = ds.pill;
        info.id = 'agridinfo';
        info.textContent = '网格';

        const list = document.createElement('div');
        list.className = view === 'card' ? aview.wrap : aview.listScroll;
        list.id = 'alist';

        const failure = createFetchFailure('取不到资产清单', () => void load(false));
        srcbar.append(failure.node, info);

        const grid = createAssetGrid(list, () => view);
        const sheet = createAssetSheet(ctx, () => void load(false));
        document.body.append(sheet.element);

        // 屏头两枚胶囊＝旧 `00-core.js:207`（档 N／视图）·面板自己填值。
        const stat = ctx.statHost();
        let countNum: HTMLElement | null = null;
        let viewWord: HTMLElement | null = null;
        if (stat !== null) {
            stat.innerHTML = `<span class="${ds.pill}">档 <b id="acnt">0</b></span><span class="${ds.pill}">视图 <b id="aview">卡片</b></span>`;
            countNum = stat.querySelector<HTMLElement>('#acnt');
            viewWord = stat.querySelector<HTMLElement>('#aview');
        }
        function paintPills(): void {
            if (countNum === null || slice === null) {
                return;
            }
            countNum.textContent = `${slice.total}${lib === '' && area === '' ? '' : '（筛后）'}`;
            if (viewWord !== null) {
                viewWord.textContent = view === 'card' ? '卡片' : '列表';
            }
        }

        function sbtn(label: string, on: boolean): HTMLButtonElement {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = on ? 'sbtn on' : 'sbtn';
            b.textContent = label;
            return b;
        }

        /** 建一张新卡（负责人 2026-11-27 定：平台要能直接建资产）：库与区就按屏上现在筛着的那一对·没筛就默认 角色库·候选；
         *  种类由库推、节按那一类的真源表预置。名字空／同名／没当前书都在框里说清（不静默）。 */
        function openNewCard(): void {
            const targetLib = (lib === '' || !libChoices.includes(lib) ? '角色库' : lib) as AssetCardLib;
            const targetArea = (area === '' || area === '序章试点' ? '候选' : area) as AssetCardArea;
            document.body.append(
                mkDialog({
                    title: '新建一张资产卡',
                    sub: `会建在 ${targetLib} · ${targetArea}（种类按库定·这一类的词条先摆好等你填）`,
                    placeholder: '这张卡叫什么（实体本名·一个实体一份档）',
                    ok: '建卡',
                    emptyTip: '先给这张卡起个名',
                    notify: (message, level) => ctx.notify(message, level),
                    onOk: async (value) => {
                        try {
                            const out = await requestApi('POST /api/assetnew', {
                                lib: targetLib,
                                area: targetArea,
                                name: value,
                            });
                            ctx.notify(`已建好这张卡：${out.title}`, 'info');
                            await load(false);
                            sheet.open(out.path, out.title);
                            return true;
                        } catch (error) {
                            ctx.notify(messageOf(error), 'error');
                            return false;
                        }
                    },
                })
            );
        }

        function paintChips(): void {
            const nodes: Node[] = [];
            nodes.push(sbtn('全部库', lib === ''));
            for (const name of libChoices) {
                nodes.push(sbtn(name, lib === name));
            }
            nodes.push(sbtn('全部区', area === ''));
            for (const name of areaChoices) {
                nodes.push(sbtn(name, area === name));
            }
            const addCard = sbtn('＋ 新卡', false);
            const cards = sbtn('卡片', view === 'card');
            cards.style.marginLeft = 'auto';
            const rows = sbtn('列表', view === 'list');
            nodes.push(addCard, cards, rows);
            srcbar.replaceChildren(...nodes, failure.node, info);
            for (const node of nodes) {
                if (!(node instanceof HTMLButtonElement)) {
                    continue;
                }
                const label = node.textContent ?? '';
                node.onclick = () => {
                    if (label === '卡片' || label === '列表') {
                        view = label === '卡片' ? 'card' : 'list';
                        list.className = view === 'card' ? aview.wrap : aview.listScroll;
                        grid.reset();
                        paintChips();
                        paintPills();
                        grid.paint(slice === null ? [] : slice.items);
                        info.textContent = grid.info();
                        return;
                    }
                    if (label === '＋ 新卡') {
                        openNewCard();
                        return;
                    }
                    if (label === '全部库') {
                        lib = '';
                    } else if (label === '全部区') {
                        area = '';
                    } else if (libChoices.includes(label)) {
                        lib = label;
                    } else {
                        area = label;
                    }
                    // 筛选走服务端：重新取数再重画（不重新取数就会「点筛选钮没反应」）
                    void load(false);
                };
            }
        }

        async function load(append: boolean): Promise<AssetListSlice | null> {
            const offset = append && slice !== null ? slice.items.length : 0;
            const params: Record<string, string> = { offset: String(offset), limit: String(pageSize) };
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
                slice =
                    append && slice !== null
                        ? { ...slice, items: [...slice.items, ...got.items], total: got.total }
                        : got;
                failure.clear();
                if (!append) {
                    grid.reset();
                }
                paintChips();
                paintPills();
                grid.paint(slice.items);
                info.textContent = grid.info();
            } catch (error) {
                failure.show(messageOf(error));
                ctx.notify(messageOf(error), 'error');
            }
            return slice;
        }

        function loadMore(): void {
            if (fetching || slice === null || slice.items.length >= slice.total) {
                return;
            }
            fetching = true;
            void load(true).finally(() => {
                fetching = false;
            });
        }

        let raf = 0;
        list.addEventListener(
            'scroll',
            () => {
                if (raf === 0) {
                    raf = window.requestAnimationFrame(() => {
                        raf = 0;
                        grid.paint(slice === null ? [] : slice.items);
                        info.textContent = grid.info();
                    });
                }
                if (list.scrollTop + list.clientHeight > list.scrollHeight - 1400) {
                    loadMore();
                }
            },
            { passive: true }
        );

        /** 卡／行上的 ✎ 与 🗑（旧 `handleOps(e,'asset')`）：✎ 开抽屉到阅读页，🗑 走二次确认（已入文区照删·负责人 2026-11-28 定）。 */
        let armedDelete = '';
        list.addEventListener('click', (event: MouseEvent) => {
            const target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            const edit = target.closest<HTMLElement>('[data-edit="asset"]');
            if (edit !== null) {
                event.stopPropagation();
                const path = edit.dataset.path ?? '';
                if (path !== '') {
                    /* 「编辑」页签已移除（json 事实档改成按条改）：✎ 现在只负责把抽屉打开到阅读页，
                     * 改哪里就在那一行上点「改」。 */
                    sheet.open(path, path.split('/').pop() ?? path);
                }
                return;
            }
            const del = target.closest<HTMLElement>('[data-delop="asset"]');
            if (del !== null) {
                event.stopPropagation();
                const path = del.dataset.path ?? '';
                if (armedDelete !== path) {
                    armedDelete = path;
                    del.textContent = '确认删?';
                    ctx.notify('删除要二次确认：写前归档 tmp/备份/删除/·引用未闭合会拦住·可撤销', 'warn');
                    return;
                }
                armedDelete = '';
                del.textContent = '🗑';
                void deleteAsset(path);
                return;
            }
            const card = target.closest<HTMLElement>('[data-apath]');
            if (card === null) {
                return;
            }
            const path = card.dataset.apath ?? '';
            const name =
                (slice?.items.find((row) => row.path === path)?.title ?? '') !== ''
                    ? (slice?.items.find((row) => row.path === path)?.title ?? '')
                    : (path.split('/').pop() ?? path);
            sheet.open(path, name);
        });

        /** 屏上那一排 🗑：先取这一张的现值指纹再归档（旧 `assetDelete` 同口径）。 */
        async function deleteAsset(path: string, force: boolean = false): Promise<void> {
            // 取现值指纹（GET）与归档（POST）两笔包在同一个 action 里：原来任一笔出错都走同一道 409 处置，
            // 拆开就会变成两套分支。
            const out = await writeVia(
                ctx,
                'fileop',
                async () => {
                    const card = await requestApi('GET /api/asset', { path });
                    return requestApi('POST /api/fileop', {
                        op: 'delete',
                        path,
                        rev: card.rev,
                        ...(force ? { force: true } : {}),
                    });
                },
                {
                    notify: (message, level) => ctx.notify(message, level),
                    forceRetry: () => void deleteAsset(path, true),
                    reload: () => void load(false),
                    anchor: () => list,
                }
            );
            if (out === null) {
                return;
            }
            ctx.notify(`这张卡已归档（可撤销）：${out.archive}`);
            await load(false);
        }

        paintChips();
        host.append(srcbar, list);

        void (async (): Promise<void> => {
            const wanted = new URLSearchParams(window.location.search).get('path');
            if (wanted !== null && wanted !== '') {
                const parts = wanted.split('/');
                if (isAssetLib(parts[1])) {
                    lib = parts[1];
                }
                if (isAssetArea(parts[2])) {
                    area = parts[2];
                }
                sheet.open(wanted, parts[parts.length - 1] ?? wanted);
            }
            const after = await load(false);
            if (wanted !== null && wanted !== '') {
                const index = after === null ? -1 : after.items.findIndex((row: AssetIndexRow) => row.path === wanted);
                if (index >= 0) {
                    const pitch = view === 'card' ? 106 : 34;
                    list.scrollTop = Math.floor(index / 3) * pitch;
                }
            }
        })();

        // 判 8 的闭环：平台外新建／改名／删档 watcher 认出来了要上屏——面板自己订阅 `assets`（壳不预取·C-02）。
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
            if (reloadTimer !== null) {
                window.clearTimeout(reloadTimer);
                reloadTimer = null;
            }
            unsubscribeAssets();
            if (raf !== 0) {
                window.cancelAnimationFrame(raf);
                raf = 0;
            }
            sheet.close();
            sheet.destroy();
        };
    },
};

export function createAssetsPanel(): PanelModule {
    return panel;
}
