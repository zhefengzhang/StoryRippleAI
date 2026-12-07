/** 故事图谱屏＝实体邻域／链路查询的可视化（三档视图：局部／全局／聚焦）。
 *  使用时机：顶栏「创作事实 · 故事图谱」进屏；`?w=graph` 可深链。
 *  限制：**默认局部**（当前章实体＋1 跳邻域·只画有边的·上限 30 节点）——全书 210 节点一次画出来是装饰品；
 *        取数走切片 `graph`（`GET /api/graph`·面板只说「我要哪一片」，query 维度走 `params`）；
 *        布局与绘制不在本文件（`graphCanvas.ts`），详情不在本文件（`graphDetail.ts`·复用 A 段渲染器）；
 *        `unmount()` 必须注销章订阅与 `ResizeObserver`（不注销＝切屏再回来重复监听）。 */
import type { GraphSlice, SliceKey } from '@contracts';
import { chaptersOnDisk } from '@ui/common/chapterResolve';
import { bindSlice } from '@ui/runtime/bindSlice';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { createGraphCanvas, type GraphView } from '@ui/graph/graphCanvas';
import { paintDetail } from '@ui/graph/graphDetail';
import * as gs from '@ui/graph/graphView.css';
import * as ds from '@ui/design-system/pill.css';

/** 局部档的节点上限（超了显示「+N」）。 */
const localCap = 30;

/** 回退档的试点章（试点＝序章／第1章／第12章）：当前章取不到节点就用它重取一次，界面把「回退」说出来。
 *  只在这一屏内用：这一章可能整本里就没有（没落笔），写进壳的当前章会带着其余认章的屏去取它的章件。 */
const pilotChapter = '序章';

/** 章名 ↔ 滑块位置：`序章` ＝ 0（滑块最左），`第N章` ＝ N（滑块上限 19·写死的旧口径不动）。 */
function chapterToSlider(chapter: string): string {
    return chapter === pilotChapter ? '0' : String(Number(chapter.slice(1, -1)) || 0);
}

/** 滑块位置 → 章名（与 `chapterToSlider` 是反）·`序章` ＝ 0。 */
function sliderToChapter(index: number): string {
    return index === 0 ? pilotChapter : `第${index}章`;
}

const panel: PanelModule = {
    id: 'graph',
    surface: 'content',
    title: '故事图谱',
    slices: ['graph'] as readonly SliceKey[],
    writes: [],
    chapterLocal: true,

    mount(host: HTMLElement, ctx: UiContext): void {
        /* 深链：`?w=graph&view=global&sel=仙族&f=人族&t=魔族` —— 一屏能直接开到某个状态
         * （截图验收、给作者会话发链接、复现一个布局都靠它；不写参数就是默认局部档）。 */
        const deep = new URLSearchParams(window.location.search);
        let view: GraphView = deep.get('view') === 'global' ? 'global' : 'local';
        let depth = Number(deep.get('depth') ?? '1') === 2 ? 2 : 1;
        let writtenOnly = deep.get('vis') !== 'all';
        let keyword = deep.get('q') ?? '';
        let selected: string | null = deep.get('sel');
        let focus: string | null = deep.get('focus');
        /* 深链的链路端点用 `f`／`t` 两个短键（不写成那两个英文单词：`ci:arch` 的 import 正则会把注释里的那个词当包名误报）。 */
        let pathFrom = deep.get('f') ?? '';
        let pathTo = deep.get('t') ?? '';
        /** 「这一章还没数据，图给的是序章」——写在读数胶囊里（不弹提示条：切一次屏弹一次就是噪音）。 */
        let fellBackToPilot = false;
        /** 这一屏在看哪一章（＝取图用的那一章）：回退与「看还没落笔的章」都只落在这一屏，不写回壳
         *  （写回会带着其余认章的屏去取不存在的那一章的章件）。 */
        let viewChapter: string = ctx.chapter.current();
        /** 这一眼看的章在盘上没有章件（滑块拖到没落笔的章）——读数里说出来。 */
        let notWritten = false;
        /** 盘上有章件的章名（空＝还没取到）·滑块与回退都按它对平。 */
        let onDisk: readonly string[] = [];
        let slice: GraphSlice | null = null;
        let loading = false;

        const bar = document.createElement('div');
        bar.className = `srcbar ${gs.bar}`;

        const stage = document.createElement('div');
        stage.className = gs.stage;
        const canvas = createGraphCanvas({
            onSelect: (id) => {
                selected = id;
                focus = null;
                paintCanvas();
                void paintDetail(detail, slice ?? emptySlice(), id, { showAuthorOnly: !writtenOnly });
            },
            onFocus: (id) => {
                selected = id;
                focus = id;
                paintCanvas();
                void paintDetail(detail, slice ?? emptySlice(), id, { showAuthorOnly: !writtenOnly });
            },
            onEdgeHover: (edge, at) => {
                if (edge === null || at === null) {
                    tip.hidden = true;
                    return;
                }
                tip.hidden = false;
                tip.textContent = `${edge.from} → ${edge.to} · ${edge.what} · ${edge.mode} · ${edge.chapter}`;
                tip.style.left = `${Math.round(at.x)}px`;
                tip.style.top = `${Math.round(at.y)}px`;
            },
        });
        const tip = document.createElement('div');
        tip.className = gs.tip;
        tip.hidden = true;
        stage.append(canvas.element, tip);

        const detail = document.createElement('div');
        detail.className = gs.detail;
        detail.append(
            Object.assign(document.createElement('div'), { className: 'empty', textContent: '点一个节点看它的设定' })
        );

        const routeBox = document.createElement('div');
        routeBox.className = gs.route;
        routeBox.hidden = true;

        const slider = document.createElement('div');
        slider.className = gs.slider;
        slider.append(
            Object.assign(document.createElement('span'), {
                className: gs.chapter,
                textContent: viewChapter,
            })
        );

        host.append(bar, stage, routeBox, detail, slider);

        /** 空切片（取数失败或还没取到时给渲染器用）。 */
        function emptySlice(): GraphSlice {
            return {
                ok: true,
                asOf: '',
                nodes: [],
                edges: [],
                factsByEntity: {},
                routes: [],
                hubs: [],
                truncated: false,
                notes: [],
                warnings: [],
                stats: { nodeCount: 0, edgeCount: 0, returned: 0, omitted: 0, byType: {}, omittedBy: {} },
                worldview: '',
                beats: [],
                dialogues: [],
            };
        }

        /** 局部档只画与当前章有边的实体＋1 跳邻域，且截到 30 个（超了报「+N」）。
         *  切片按契约给的是**全图节点**：本章一条边都没有的散点在这里滤掉（它们在画布底下占两排，纯噪声），
         *  要连散点一起看换全局档。 */
        function localViewOf(full: GraphSlice): GraphSlice {
            const linked = new Set<string>();
            for (const edge of full.edges) {
                linked.add(edge.from);
                linked.add(edge.to);
            }
            const nodes = full.nodes.filter((node) => linked.has(node.id)).slice(0, localCap);
            if (nodes.length === full.nodes.length) {
                return full;
            }
            const keep = new Set(nodes.map((node) => node.id));
            return {
                ...full,
                nodes,
                edges: full.edges.filter((edge) => keep.has(edge.from) && keep.has(edge.to)),
                stats: { ...full.stats, returned: nodes.length, omitted: full.nodes.length - nodes.length },
            };
        }

        function paintCanvas(): void {
            const full = slice ?? emptySlice();
            const shown = view === 'global' ? full : localViewOf(full);
            const hits =
                keyword === '' ? [] : full.nodes.filter((node) => node.name.includes(keyword)).map((node) => node.id);
            const route =
                full.routes.length > 0
                    ? {
                          nodes: full.routes[0]!.hops.flatMap((hop) => [hop.from, hop.to]),
                          edges: full.routes[0]!.hops,
                      }
                    : null;
            canvas.paint(shown, { view, selected, focus, hits, route });
            const over = view === 'global' ? 0 : full.nodes.length - shown.nodes.length;
            /* 两端都在节点表里才画得出线：`foreshadows` 的目标是伏笔编号（`F-2`），它从来不是节点，
             * 所以载荷里有这条边、画布上却没有——不说出来就会被读成“少画了一条”。 */
            const onCanvas = new Set(full.nodes.map((node) => node.id));
            const dangling = full.edges.filter((edge) => !onCanvas.has(edge.from) || !onCanvas.has(edge.to));
            info.textContent =
                view === 'global'
                    ? `${Object.keys(full.stats.byType).length} 群 · ${full.stats.nodeCount} 节点`
                    : `${shown.nodes.length} 节点 · ${shown.edges.length} 边${over > 0 ? ` · +${over}` : ''}${dangling.length > 0 ? ` · 图外 ${dangling.length} 条边（${[...new Set(dangling.map((edge) => `${edge.type}→${edge.to}`))].slice(0, 3).join('、')}）` : ''}${fellBackToPilot ? ` · 回退到${pilotChapter}` : notWritten ? ` · ${viewChapter} 还没落笔` : ''}`;
            routeBox.hidden = route === null;
            if (route !== null) {
                const head = full.routes[0]!;
                routeBox.replaceChildren(
                    Object.assign(document.createElement('b'), { textContent: `${head.from} → ${head.to}` }),
                    ...head.hops.map((hop, index) =>
                        Object.assign(document.createElement('div'), {
                            textContent: `${index + 1}. ${hop.from} → ${hop.to} · ${hop.what} · ${hop.mode} · ${hop.chapter}`,
                        })
                    )
                );
            }
        }

        const info = document.createElement('span');
        info.className = `${ds.pill}`;

        /** 把章滑块的读数与位置摆成这一屏在看的那一章。 */
        function syncSlider(): void {
            const label = slider.firstElementChild;
            if (label !== null) {
                label.textContent = viewChapter;
            }
            chapterSlider.value = chapterToSlider(viewChapter);
        }

        /** 取一份图切片（`params` 全部走契约那一行的 query·面板不写 URL）。
         *  当前章取不到节点时回退到试点章：否则进屏就是空画布，看着像没做成。
         *  回退只改这一屏在看的那一章（`viewChapter`）·不写回壳的当前章：试点章（以及滑块拖到的
         *  没落笔的章）可能整本里就没有章件，写回壳会带着其余认章的屏去取不存在的那一章的件
         *  （伏笔屏就报「还没有伏笔账」·看着像读链坏了）。 */
        async function load(force: boolean): Promise<void> {
            if (loading) {
                return;
            }
            loading = true;
            try {
                onDisk = [...(await chaptersOnDisk(ctx.store))];
                const want = ctx.chapter.current();
                notWritten = !onDisk.includes(want);
                const tried = await fetchSlice(force, want);
                if (tried.nodes.length === 0) {
                    fellBackToPilot = true;
                    viewChapter = pilotChapter;
                    syncSlider();
                    slice = await fetchSlice(force, pilotChapter);
                } else {
                    fellBackToPilot = false;
                    viewChapter = want;
                    syncSlider();
                    slice = tried;
                }
                selected = slice.nodes.some((node) => node.id === selected) ? selected : null;
                paintCanvas();
                if (selected !== null) {
                    void paintDetail(detail, slice, selected, { showAuthorOnly: !writtenOnly });
                }
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            } finally {
                loading = false;
            }
        }

        /** 一次实际取数（章号与其余 query 都进 `params`）。 */
        function fetchSlice(force: boolean, chapter: string): Promise<GraphSlice> {
            const isPath = pathFrom !== '' && pathTo !== '';
            const params: Record<string, string> = {
                mode: isPath ? 'path' : 'chapter',
                q: isPath ? pathFrom : chapter,
                to: pathTo,
                asOf: chapter,
                depth: String(depth),
                includeVisibility: writtenOnly ? 'written' : 'all',
            };
            return ctx.store.loadAs('graph', { params, force });
        }

        function sbtn(label: string, on: boolean, onClick: () => void): HTMLButtonElement {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = on ? 'sbtn on' : 'sbtn';
            button.textContent = label;
            button.onclick = onClick;
            return button;
        }

        function paintBar(): void {
            const search = document.createElement('input');
            search.className = `${gs.searchBox} ${gs.searchField}`;
            search.type = 'search';
            search.placeholder = '按名字／别名找';
            search.value = keyword;
            search.addEventListener('input', () => {
                keyword = search.value.trim();
                paintCanvas();
            });
            const from = document.createElement('input');
            from.className = `${gs.searchBox} ${gs.pathField}`;
            from.placeholder = '从';
            from.value = pathFrom;
            from.addEventListener('input', () => {
                pathFrom = from.value.trim();
            });
            const to = document.createElement('input');
            to.className = `${gs.searchBox} ${gs.pathField}`;
            to.placeholder = '到';
            to.value = pathTo;
            to.addEventListener('input', () => {
                pathTo = to.value.trim();
            });
            bar.replaceChildren(
                search,
                sbtn('局部', view === 'local', () => {
                    view = 'local';
                    focus = null;
                    paintBar();
                    paintCanvas();
                }),
                sbtn('全局', view === 'global', () => {
                    view = 'global';
                    focus = null;
                    paintBar();
                    paintCanvas();
                }),
                sbtn('深度 1', depth === 1, () => {
                    depth = 1;
                    paintBar();
                    void load(true);
                }),
                sbtn('深度 2', depth === 2, () => {
                    depth = 2;
                    paintBar();
                    void load(true);
                }),
                sbtn('只看 written', writtenOnly, () => {
                    writtenOnly = !writtenOnly;
                    paintBar();
                    void load(true);
                }),
                from,
                to,
                sbtn('查链路', false, () => {
                    void load(true);
                }),
                info
            );
        }

        paintBar();
        paintCanvas();

        /* 章滑块：底部常驻，拖一下＝`asOf` 重取（局部档的种子就是当前章）。 */
        const chapterSlider = document.createElement('input');
        chapterSlider.type = 'range';
        chapterSlider.className = gs.range;
        chapterSlider.min = '0';
        chapterSlider.max = '19';
        chapterSlider.value = chapterToSlider(viewChapter);
        chapterSlider.addEventListener('change', () => {
            const label = sliderToChapter(Number(chapterSlider.value));
            /* 那一章在盘上才把壳的当前章挪过去（章轨·章表跟着走）；没落笔的章只给这一屏看，
             *  否则其余认章的屏会照着一个没有章件的章号去取数。 */
            if (onDisk.includes(label)) {
                ctx.chapter.set(label);
            } else {
                viewChapter = label;
                notWritten = true;
                syncSlider();
                void load(true);
            }
        });
        slider.append(chapterSlider);

        /* 深链给了 `sel`：开屏就把它选中并拉详情（不用手点一下才看得到）。 */
        if (selected !== null) {
            void paintDetail(detail, slice ?? emptySlice(), selected, { showAuthorOnly: !writtenOnly });
        }

        const offChapter = ctx.chapter.onChanged((chapter) => {
            viewChapter = chapter;
            selected = null;
            focus = null;
            void load(true);
        });

        /* 切片被别处改过（资产库写回）就重算——「档改了图要重算」那一条。 */
        // 切片绑定：这一片变了就重算重画。
        const binding = bindSlice(ctx.store, 'graph', {
            render: () => undefined,
            onInvalidate: () => {
                void load(true);
            },
        });

        /* 画布尺寸变了只重设自己的高度（viewBox 是逻辑坐标·不重算布局）。 */
        const resize = new ResizeObserver(() => {
            const size = canvas.size();
            canvas.element.style.height = size.height > 0 ? `${Math.round(size.height)}px` : '';
        });
        resize.observe(stage);

        panel.unmount = () => {
            offChapter();
            binding.dispose();
            resize.disconnect();
        };

        void load(false);
    },
};

export function createGraphPanel(): PanelModule {
    return panel;
}
