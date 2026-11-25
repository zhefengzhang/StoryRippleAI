/** 故事图谱的力导向布局＝`d3-force` 只算坐标，SVG 由我们自己画（C 段选型：不引图库）。
 *  使用时机：`graphCanvas.ts` 每次数据变了调 `layoutOf()` 拿一组定下来的坐标。
 *  限制：**静态图**——布局算完立刻 `simulation.stop()`，坐标写进节点，不做持续动画（不做飞线、不做拖拽持久化）；
 *        纯计算，不碰 DOM；同样输入同样近似输出（初始位置按 id 的哈希铺环，不用随机数）。 */
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from 'd3-force';
import type { GraphEdge, GraphNode } from '@contracts';

/** 一个画好的点：坐标、半径、所属类型（颜色由画布那侧按令牌上）。 */
export interface PlacedNode {
    node: GraphNode;
    x: number;
    y: number;
    radius: number;
}

/** 一条画好的边（两端坐标已经落在画布坐标系里）。 */
export interface PlacedEdge {
    edge: GraphEdge;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

export interface GraphLayout {
    nodes: PlacedNode[];
    edges: PlacedEdge[];
    /** 画布逻辑尺寸（力导向算完按包围盒定·SVG 的 `viewBox` 用它）。 */
    width: number;
    height: number;
}

/** d3-force 的节点形状（它按索引读 `index`，写坐标回 `x/y`）。 */
interface SimNode {
    id: string;
    node: GraphNode;
    index?: number;
    x?: number;
    y?: number;
}

interface SimLink {
    source: string | SimNode;
    target: string | SimNode;
    edge: GraphEdge;
}

/** 节点半径 ∝ 度数（3—8px 封顶）。 */
export function radiusOf(degree: number): number {
    return Math.min(8, 3 + Math.sqrt(Math.max(0, degree)) * 1.4);
}

/** 一个稳定的初始角度（按 id 的字符和算·不用 `Math.random`：同样数据每次画出来同一形状）。 */
function angleOf(id: string): number {
    let sum = 0;
    for (const ch of id) {
        sum = (sum * 31 + ch.codePointAt(0)!) % 100003;
    }
    return (sum / 100003) * Math.PI * 2;
}

/** 算一次布局。`seedId` 给了就把它钉在中心（聚焦档用）。 */
export function layoutOf(nodes: readonly GraphNode[], edges: readonly GraphEdge[], seedId?: string): GraphLayout {
    const degree = new Map<string, number>();
    for (const edge of edges) {
        degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1);
        degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1);
    }
    const ids = new Set(nodes.map((node) => node.id));
    /* 孤立节点（度数为 0）不参与力导向：它们不受任何引斥力牵引，扔进模拟会被弹到画布尽头。
     * 排在主图下方一行（带自己的名字与色块），既不丢节点也不破坏主图的布局。 */
    const isolated = nodes.filter((node) => (degree.get(node.id) ?? 0) === 0);
    const linked = nodes.filter((node) => (degree.get(node.id) ?? 0) > 0);
    const simNodes: SimNode[] = linked.map((node) => {
        const angle = angleOf(node.id);
        const ring = node.id === seedId ? 0 : 120;
        return { id: node.id, node, x: Math.cos(angle) * ring, y: Math.sin(angle) * ring };
    });
    const simLinks: SimLink[] = edges
        .filter((edge) => ids.has(edge.from) && ids.has(edge.to))
        .map((edge) => ({ source: edge.from, target: edge.to, edge }));
    const count = Math.max(1, simNodes.length);
    const simulation = forceSimulation(simNodes as never[])
        .force(
            'link',
            forceLink(simLinks as never[])
                .id((one: unknown) => (one as SimNode).id)
                .distance(110)
                .strength(0.7)
        )
        .force('charge', forceManyBody().strength(-620))
        .force('center', forceCenter(0, 0))
        .force(
            'collide',
            forceCollide().radius((one: unknown) => radiusOf(degree.get((one as SimNode).id) ?? 0) + 22)
        )
        .stop();
    // 静态图：先 tick 到收敛再停（不跑动画帧）·迭代数与节点数挂钩，几十个点几百次就够。
    const ticks = Math.min(600, 240 + count * 12);
    for (let i = 0; i < ticks; i += 1) {
        simulation.tick();
    }
    simulation.stop();

    let minX = 0;
    let minY = 0;
    let maxX = 0;
    let maxY = 0;
    for (const one of simNodes) {
        minX = Math.min(minX, one.x ?? 0);
        minY = Math.min(minY, one.y ?? 0);
        maxX = Math.max(maxX, one.x ?? 0);
        maxY = Math.max(maxY, one.y ?? 0);
    }
    const pad = 56;
    /* viewBox 的下限贴着画布真实像素（否则 `preserveAspectRatio` 会把小图放大到发糊、字也跟着缩放）。 */
    const width = Math.max(720, maxX - minX + pad * 2);
    let height = Math.max(420, maxY - minY + pad * 2);
    const shift = { x: pad - minX, y: pad - minY };
    const placed = new Map<string, PlacedNode>();
    for (const one of simNodes) {
        placed.set(one.id, {
            node: one.node,
            x: (one.x ?? 0) + shift.x,
            y: (one.y ?? 0) + shift.y,
            radius: radiusOf(degree.get(one.id) ?? 0),
        });
    }
    /* 主图内容不足下限时居中（否则 9 个点全挤在左上角）。 */
    const contentW = maxX - minX + pad * 2;
    const contentH = maxY - minY + pad * 2;
    const center = { x: (width - contentW) / 2, y: Math.max(0, (height - contentH) / 2) };
    for (const [id, one] of placed) {
        placed.set(id, { ...one, x: one.x + center.x, y: one.y + center.y });
    }
    /* 孤立节点接着主图下方排（接内容底边，不接 viewBox 底边——否则小图与孤立行之间空一大块）。 */
    const contentBottom = center.y + contentH;
    const rowTop = Math.min(height, contentBottom + 14);
    isolated.forEach((node, index) => {
        const perRow = Math.max(1, Math.floor((width - pad * 2) / 104));
        const col = index % perRow;
        const row = Math.floor(index / perRow);
        placed.set(node.id, {
            node,
            x: pad + 24 + col * 104,
            y: rowTop + row * 34,
            radius: radiusOf(0),
        });
    });
    height =
        isolated.length === 0
            ? height
            : rowTop + Math.ceil(isolated.length / Math.max(1, Math.floor((width - pad * 2) / 104))) * 34;
    const placedEdges: PlacedEdge[] = [];
    for (const edge of edges) {
        const from = placed.get(edge.from);
        const to = placed.get(edge.to);
        if (from === undefined || to === undefined) {
            continue;
        }
        placedEdges.push({ edge, x1: from.x, y1: from.y, x2: to.x, y2: to.y });
    }
    return { nodes: [...placed.values()], edges: placedEdges, width, height };
}
