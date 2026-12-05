/** 故事图谱的画布＝SVG 自己建（`<line>`／`<circle>`／`<text>`），坐标来自 `graphLayout.ts` 的 d3-force。
 *  使用时机：`graphPanel.ts` 拿到一份 `graphSlice` 之后调 `canvas.paint(slice, view)`；交互回调由面板给。
 *  限制：**不自带订阅与定时器**（`unmount` 要注销的东西全在面板那一层）；标签只在悬停或选中时出现；
 *        颜色一律 `var(--x)`（节点类型色在 `graphTypeColor()` 一处·不写十六进制）；三档视图的差别只在这里：
 *        `local` 画节点名、`global` 只画类型群块与数量、`focus` 按跳数降透明度。 */
import type { GraphEdge, GraphNode, GraphSlice } from '@contracts';
import { layoutOf, type GraphLayout } from '@ui/graph/graphLayout';
import * as gs from '@ui/graph/graphView.css';

export type GraphView = 'local' | 'global';

/** 节点类型 → 令牌（八类各一色·全部来自 `tokens.css`）。 */
export function graphTypeColor(type: GraphNode['type']): string {
    switch (type) {
        case 'race':
            return 'var(--seal)';
        case 'faction':
            return 'var(--accent)';
        case 'character':
            return 'var(--info)';
        case 'location':
            return 'var(--ok)';
        case 'item':
            return 'var(--amber)';
        case 'mechanism':
            return 'var(--park)';
        /* 伏笔是事件（虚线那一类）：用紫色与“待揭”的可见档同一族，不占实体色。 */
        case 'foreshadow':
            return 'var(--violet)';
        default:
            return 'var(--ink3)';
    }
}

const svgNs = 'http://www.w3.org/2000/svg';

/** 类型的中文名（全局档的群块标签用）。 */
const typeLabels: readonly (readonly [GraphNode['type'], string])[] = [
    ['race', '种族'],
    ['faction', '势力'],
    ['character', '人物'],
    ['location', '场景'],
    ['item', '道具'],
    ['mechanism', '机制'],
    ['chapter', '章节'],
    ['foreshadow', '伏笔'],
];

export interface CanvasHandlers {
    /** 点节点（选中＋详情）。 */
    onSelect(id: string): void;
    /** 双击节点（聚焦）。 */
    onFocus(id: string): void;
    /** 悬停边（显示 what／mode／chapter）。 */
    onEdgeHover(edge: GraphEdge | null, at: { x: number; y: number } | null): void;
}

export interface CanvasOptions {
    view: GraphView;
    /** 选中/聚焦的起点（`null` ＝没有）。 */
    selected: string | null;
    /** 聚焦档的种子（`null` ＝不是聚焦档）。 */
    focus: string | null;
    /** 搜索命中的节点（脉动一次）。 */
    hits: readonly string[];
    /** 路径查询高亮的节点与边（空数组＝不做路径模式）。 */
    route: { nodes: readonly string[]; edges: readonly GraphEdge[] } | null;
}

export interface GraphCanvas {
    element: SVGSVGElement;
    paint(slice: GraphSlice, options: CanvasOptions): void;
    /** 画布实际用到的逻辑尺寸（面板量宽度用）。 */
    size(): { width: number; height: number };
}

function s(tag: string): SVGElement {
    return document.createElementNS(svgNs, tag);
}

/** 一条边的稳定键（高亮与路径两处用同一个拼法）。 */
function edgeId(edge: GraphEdge): string {
    return `${edge.type}|${edge.from}|${edge.to}|${edge.what}`;
}

/** 聚焦档的 1/2 跳：从种子做一次 2 跳 BFS（1 跳实色、2 跳 40% 透明、更远隐藏）。 */
function ringsOf(edges: readonly GraphEdge[], seed: string): Map<string, number> {
    const ringOf = new Map<string, number>([[seed, 0]]);
    let frontier = [seed];
    for (let hop = 1; hop <= 2 && frontier.length > 0; hop += 1) {
        const next: string[] = [];
        for (const parent of frontier) {
            for (const edge of edges) {
                const other = edge.from === parent ? edge.to : edge.to === parent ? edge.from : '';
                if (other !== '' && !ringOf.has(other)) {
                    ringOf.set(other, hop);
                    next.push(other);
                }
            }
        }
        frontier = next;
    }
    return ringOf;
}

/** 画布。`view` 的三档差异全在 paint 里：局部／聚焦画点，全局画群块。 */
export function createGraphCanvas(handlers: CanvasHandlers): GraphCanvas {
    const svg = s('svg') as SVGSVGElement;
    svg.classList.add(gs.svg);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    let last: { width: number; height: number } = { width: 0, height: 0 };

    /** 全局档：按 type 聚成 7 个色块（只给群名与数量，不显示单个节点名）。 */
    function paintGlobal(slice: GraphSlice): void {
        const groups = new Map<GraphNode['type'], GraphNode[]>();
        for (const node of slice.nodes) {
            const list = groups.get(node.type);
            if (list === undefined) {
                groups.set(node.type, [node]);
            } else {
                list.push(node);
            }
        }
        const order = typeLabels.filter(([type]) => groups.has(type));
        const cols = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(order.length))));
        const cellW = 168;
        const cellH = 116;
        const width = cols * cellW + 48;
        const height = Math.ceil(order.length / cols) * cellH + 48;
        last = { width, height };
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svg.replaceChildren();
        order.forEach(([type, label], index) => {
            const list = groups.get(type) ?? [];
            const col = index % cols;
            const row = Math.floor(index / cols);
            const x = 24 + col * cellW;
            const y = 24 + row * cellH;
            const box = s('rect');
            box.setAttribute('x', String(x));
            box.setAttribute('y', String(y));
            box.setAttribute('width', String(cellW - 16));
            box.setAttribute('height', String(cellH - 16));
            box.setAttribute('rx', '10');
            box.setAttribute('fill', 'var(--layer2)');
            box.setAttribute('stroke', graphTypeColor(type));
            box.setAttribute('stroke-width', '1.5');
            box.classList.add(gs.group);
            box.dataset.type = type;
            const name = s('text');
            name.setAttribute('x', String(x + 14));
            name.setAttribute('y', String(y + 30));
            name.setAttribute('fill', graphTypeColor(type));
            name.classList.add(gs.groupName);
            name.textContent = label;
            const count = s('text');
            count.setAttribute('x', String(x + 14));
            count.setAttribute('y', String(y + 58));
            count.setAttribute('fill', 'var(--ink2)');
            count.classList.add(gs.groupCount);
            count.textContent = `${list.length} 个`;
            svg.append(box, name, count);
        });
    }

    /** 局部／聚焦档：点与边。 */
    function paintPoints(slice: GraphSlice, options: CanvasOptions): void {
        const focusSeed = options.focus;
        const layout: GraphLayout = layoutOf(slice.nodes, slice.edges, focusSeed ?? undefined);
        last = { width: layout.width, height: layout.height };
        svg.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);
        svg.replaceChildren();

        /* 聚焦档的 1/2 跳（BFS 见 `ringsOf`）。 */
        const ringOf = focusSeed === null ? new Map<string, number>() : ringsOf(slice.edges, focusSeed);

        /* 选中态：选中节点＋直接邻边实色；其余降到 18% 透明（路径模式：非路径元素到 12%）。 */
        const focusIds = new Set<string>();
        const hotEdges = new Set<string>();
        if (options.selected !== null) {
            focusIds.add(options.selected);
            for (const edge of slice.edges) {
                if (edge.from === options.selected) {
                    focusIds.add(edge.to);
                    hotEdges.add(edgeId(edge));
                } else if (edge.to === options.selected) {
                    focusIds.add(edge.from);
                    hotEdges.add(edgeId(edge));
                }
            }
        }
        const routeNodes = new Set(options.route?.nodes ?? []);
        const routeEdges = new Set((options.route?.edges ?? []).map((edge) => edgeId(edge)));
        const dimAll = options.selected !== null || options.route !== null;

        const edgeLayer = s('g');
        const nodeLayer = s('g');
        svg.append(edgeLayer, nodeLayer);

        for (const placed of layout.edges) {
            const key = edgeId(placed.edge);
            const line = s('line');
            line.setAttribute('x1', String(placed.x1));
            line.setAttribute('y1', String(placed.y1));
            line.setAttribute('x2', String(placed.x2));
            line.setAttribute('y2', String(placed.y2));
            line.setAttribute('stroke', placed.edge.mode === 'accent' ? 'var(--seal)' : 'var(--line2)');
            line.setAttribute('stroke-width', placed.edge.mode === 'accent' ? '1.5' : '1');
            if (placed.edge.mode === 'dashed') {
                line.setAttribute('stroke-dasharray', '4 3');
            }
            line.classList.add(gs.edge);
            line.dataset.edge = key;
            const hot = routeEdges.size > 0 ? routeEdges.has(key) : hotEdges.has(key);
            if (dimAll && !hot) {
                line.setAttribute('opacity', routeEdges.size > 0 ? '0.12' : '0.18');
            }
            line.addEventListener('mouseenter', () => {
                handlers.onEdgeHover(placed.edge, { x: placed.x2, y: placed.y2 });
                line.classList.add('on');
            });
            line.addEventListener('mouseleave', () => {
                handlers.onEdgeHover(null, null);
                line.classList.remove('on');
            });
            edgeLayer.append(line);
        }

        for (const placed of layout.nodes) {
            const group = s('g');
            group.classList.add(gs.node);
            group.dataset.id = placed.node.id;
            if (placed.node.id === options.selected) {
                group.classList.add('sel');
            }
            const circle = s('circle');
            circle.setAttribute('cx', String(placed.x));
            circle.setAttribute('cy', String(placed.y));
            circle.setAttribute('r', String(placed.radius));
            circle.setAttribute('fill', graphTypeColor(placed.node.type));
            circle.setAttribute('stroke', 'var(--on)');
            circle.setAttribute('stroke-width', '1');
            const label = s('text');
            label.setAttribute('x', String(placed.x));
            label.setAttribute('y', String(placed.y + placed.radius + 11));
            label.setAttribute('text-anchor', 'middle');
            label.classList.add(gs.label);
            label.textContent = placed.node.name;
            if (options.hits.includes(placed.node.id)) {
                circle.classList.add('hit');
            }
            const ring = ringOf.get(placed.node.id);
            if (ring === undefined) {
                if (focusSeed !== null) {
                    group.setAttribute('opacity', '0');
                    group.setAttribute('pointer-events', 'none');
                }
            } else if (ring === 2) {
                group.setAttribute('opacity', '0.4');
            }
            if (dimAll && focusIds.size > 0 && !focusIds.has(placed.node.id) && routeNodes.size === 0) {
                group.setAttribute('opacity', '0.18');
            }
            if (routeNodes.size > 0 && !routeNodes.has(placed.node.id)) {
                group.setAttribute('opacity', '0.12');
            }
            circle.addEventListener('click', (event) => {
                event.stopPropagation();
                handlers.onSelect(placed.node.id);
            });
            circle.addEventListener('dblclick', (event) => {
                event.stopPropagation();
                handlers.onFocus(placed.node.id);
            });
            group.append(circle, label);
            nodeLayer.append(group);
        }
    }

    return {
        element: svg,
        paint(slice, options) {
            if (options.view === 'global') {
                paintGlobal(slice);
                return;
            }
            paintPoints(slice, options);
        },
        size: () => last,
    };
}
