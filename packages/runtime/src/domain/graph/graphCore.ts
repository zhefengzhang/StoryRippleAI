/** 图的最小公共件＝边类型／稳定排序键／章名先后／揭示坐标／邻域预算／边权重（`buildGraph` 与 `graphTraverse` 共用）。
 *  使用时机：建图与图查询都从这里取同一套判据；放这一份是为了让两侧互不 import（不成环）。
 *  限制：只放常量与纯函数，不碰 DOM、不读盘。 */
import type { GraphEdge, StoryCite } from '@contracts';

/** 邻域展开的预算（调研定下·别自己调）。 */
export const graphBudget = {
    /** 每跳每个父节点只留这么多个最强的孩子。 */
    topKPerHop: 20,
    /** 硬上限：撞到这个数就是 `truncated = true`（`depth` 只管形状，真正的边界在这）。 */
    maxNodes: 400,
    /** 枢纽判据：到达它的那条边占它总度数的比例 ≤ 这个值 → 判为枢纽（不展开下一跳）。 */
    hubShare: 0.01,
} as const;

/** 边的权重（`specificity = 权重 / 目标节点度数`：越具体的边排越前，接到大节点的边排越后）。 */
export const edgeWeight: Record<GraphEdge['type'], number> = {
    acts: 3,
    /** 静态关系（上下级／成员／持有／位于）与动作同权重：两者都是实体之间的直接连线，
     *  区别只在关系不带章位（不参与时间切片）。 */
    relates: 3,
    foreshadows: 2,
    casts: 2,
    /** 场景动线：比出场强（它是设定·不是某一章里碰巧在场）。 */
    flows: 2,
    appears_in: 1,
};

/** 边的稳定排序键（同样输入同样输出：不靠 Map/Set 的插入顺序）。 */
export function edgeKey(edge: GraphEdge): string {
    return [edge.type, edge.from, edge.to, edge.what, edge.chapter].join('\u0000');
}

/** 序章一类没有编号的章位（`第0章` 也算）；`番外`／`第12章·下` 这种带后缀的写法不认（调用侧会进 `notes`）。 */
const prologueNames = new Set(['序章', '楔子', '引言', '第0章']);

/** 章名的先后：`序章`／`第0章` 排在 `第1章` 之前；认不出＝-1（这种章名不参与切片比较，按「最早」处理）。 */
export function chapterOrderOf(name: string): number {
    if (name === '') {
        return Number.POSITIVE_INFINITY;
    }
    if (prologueNames.has(name)) {
        return 0;
    }
    const digits = /^第(\d+)章$/.exec(name)?.[1];
    return digits === undefined ? -1 : Number(digits);
}

/** 一条事实最早落在哪一章（`cites` 里最早的章位）：没有章位＝-1（不参与时间切片）。
 *  这一份是防剧透的事实那一半：`asOf` 到得了章位就切，到不了的一律给（写手会话拿全部旧底）。 */
export function revealOrderOf(cites: readonly StoryCite[]): number {
    let order = -1;
    for (const one of cites) {
        const at = chapterOrderOf(one.chapter);
        if (at >= 0 && (order === -1 || at < order)) {
            order = at;
        }
    }
    return order;
}
