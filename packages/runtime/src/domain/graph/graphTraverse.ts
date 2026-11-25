/** 图的邻域展开＝从边表造邻接表、按具体度挑孩子、判枢纽（`buildGraph` 的 `neighbors` 走这一份）。
 *  使用时机：`queryGraph` 的实体邻域；可视化页要的"这个实体一跳/两跳连着谁"。
 *  限制：预算（每跳每父 `topKPerHop`、硬上限 `maxNodes`、枢纽 `hubShare`）在 `graphCore` 里定死，
 *        这里不自己调参；只 `import type` 契约类型，裸 node 也能跑（CLI 的芯）。 */
import type { GraphEdge, GraphNode } from '@contracts';
import { edgeKey, edgeWeight, graphBudget } from './graphCore';

export interface GraphNeighborhood {
    nodes: GraphNode[];
    edges: GraphEdge[];
    /** 被判为枢纽的节点（只标记、不展开下一跳）。 */
    hubs: string[];
    /** 撞到 `maxNodes` 就是 true。 */
    truncated: boolean;
    /** 还有多少没展开（被预算砍掉的孩子数；`truncated` 为 false 时是 0）。 */
    omitted: number;
}

/** 一条链路：`path` 逐节点、`edges` 逐边。 */
export interface GraphPath {
    found: boolean;
    path: string[];
    edges: GraphEdge[];
}

/** 邻接表的一项（无向：`appears_in`／`casts`／`acts` 都要能从两头走到）。 */
export interface AdjacencyEntry {
    edge: GraphEdge;
    other: string;
}

export type Adjacency = ReadonlyMap<string, AdjacencyEntry[]>;

/** 邻接表。 */
export function adjacencyOf(edges: readonly GraphEdge[]): Map<string, AdjacencyEntry[]> {
    const table = new Map<string, AdjacencyEntry[]>();
    const push = (from: string, edge: GraphEdge, other: string): void => {
        const list = table.get(from);
        if (list === undefined) {
            table.set(from, [{ edge, other }]);
        } else {
            list.push({ edge, other });
        }
    };
    for (const edge of edges) {
        push(edge.from, edge, edge.to);
        push(edge.to, edge, edge.from);
    }
    for (const list of table.values()) {
        list.sort((a, b) => edgeKey(a.edge).localeCompare(edgeKey(b.edge)));
    }
    return table;
}

/** 每个节点的度数（不重复计自环；各类边一样算一条）。 */
export function degreesOf(edges: readonly GraphEdge[]): Map<string, number> {
    const degrees = new Map<string, number>();
    for (const edge of edges) {
        degrees.set(edge.from, (degrees.get(edge.from) ?? 0) + (edge.from === edge.to ? 0 : 1));
        degrees.set(edge.to, (degrees.get(edge.to) ?? 0) + (edge.from === edge.to ? 0 : 1));
    }
    return degrees;
}

/** 一个节点上所有边的权重之和（枢纽判据的分母）。 */
export function incidenceWeight(adjacency: Adjacency, id: string): number {
    let total = 0;
    for (const entry of adjacency.get(id) ?? []) {
        total += edgeWeight[entry.edge.type];
    }
    return total;
}

/** 一跳的候选（按 `specificity` 排序·每个父节点只留 `topKPerHop`）。 */
interface HopCandidate {
    edge: GraphEdge;
    other: string;
    specificity: number;
}

function candidatesOf(adjacency: Adjacency, degrees: ReadonlyMap<string, number>, parent: string): HopCandidate[] {
    return (adjacency.get(parent) ?? [])
        .map((entry) => ({
            edge: entry.edge,
            other: entry.other,
            specificity: edgeWeight[entry.edge.type] / Math.max(1, degrees.get(entry.other) ?? 1),
        }))
        .sort((a, b) => b.specificity - a.specificity || edgeKey(a.edge).localeCompare(edgeKey(b.edge)))
        .slice(0, graphBudget.topKPerHop);
}

/** 邻域展开（抽出来只为一件事：把四层循环压到 `max-depth` 之内）。 */
export function expandNeighborhood(
    adjacency: Adjacency,
    degrees: ReadonlyMap<string, number>,
    byId: ReadonlyMap<string, GraphNode>,
    seed: string,
    hops: number
): GraphNeighborhood {
    const pickedNodes = new Map<string, GraphNode>([[seed, byId.get(seed)!]]);
    const pickedEdges = new Map<string, GraphEdge>();
    const hubs = new Set<string>();
    const expanded = new Set<string>();
    let frontier = [seed];
    let truncated = false;
    let omitted = 0;
    for (let hop = 0; hop < hops && frontier.length > 0; hop += 1) {
        const next: string[] = [];
        for (const parent of frontier) {
            // 枢纽只标记不展开：到这一层就不再往它下面走（但它自己已经上屏）。
            if (expanded.has(parent) || (hop > 0 && hubs.has(parent))) {
                continue;
            }
            expanded.add(parent);
            const kept = candidatesOf(adjacency, degrees, parent);
            omitted += (adjacency.get(parent) ?? []).length - kept.length;
            for (const entry of kept) {
                if (pickedNodes.size >= graphBudget.maxNodes) {
                    truncated = true;
                    omitted += 1;
                    continue;
                }
                pickedEdges.set(edgeKey(entry.edge), entry.edge);
                const node = byId.get(entry.other);
                if (node !== undefined && !pickedNodes.has(entry.other)) {
                    pickedNodes.set(entry.other, node);
                    next.push(entry.other);
                }
                // 枢纽判据用「到它的这条边的权重 / 它自己的总权重」——总度数越大越像枢纽。
                const share = edgeWeight[entry.edge.type] / Math.max(1, incidenceWeight(adjacency, entry.other));
                if (share <= graphBudget.hubShare) {
                    hubs.add(entry.other);
                }
            }
        }
        frontier = next;
    }
    return {
        nodes: [...pickedNodes.values()].sort((a, b) => a.id.localeCompare(b.id)),
        edges: [...pickedEdges.values()].sort((a, b) => edgeKey(a).localeCompare(edgeKey(b))),
        hubs: [...hubs].sort(),
        truncated,
        omitted: truncated ? omitted : 0,
    };
}
