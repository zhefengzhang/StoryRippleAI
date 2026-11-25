/** 图切片的三块零件＝「按可见范围挑 facts（按实体分组）」「挑档」「规模读数」（`queryGraph` 与可视化页共用）。
 *  使用时机：`queryGraph.ts` 折切片时调；将来别的读口要同一份筛法也从这里取。
 *  限制：纯函数，不读盘；`written` 只留 `written`（作者侧与待揭示都不进写正文那一侧）；
 *        防剧透的另一半在 `asOf`：按 `cites` 最早的章位切事实，没章位的条目不参与切片。 */
import type { FactDoc, GraphRequest, GraphSlice } from '@contracts';
import type { GraphIndex } from './buildGraph';
import { chapterOrderOf, revealOrderOf } from './graphCore';

/** 图规模读数（`mode: 'stats'` 的那一块）。`omittedBy`＝说不清理由被挡下的各类条数（由 `graphAssembly` 填）。 */
export function statsOf(
    index: GraphIndex,
    returned: number,
    omitted: number,
    omittedBy: Record<string, number> = {}
): GraphSlice['stats'] {
    const byType: Record<string, number> = {};
    for (const node of index.nodes) {
        byType[node.type] = (node.type in byType ? byType[node.type]! : 0) + 1;
    }
    return {
        nodeCount: index.nodes.length,
        edgeCount: index.edges.length,
        returned,
        omitted,
        byType,
        omittedBy,
    };
}

/** 事实档里按可见范围挑出来的 facts，**按实体分组**（键＝实体 id）。
 *  分组而不是扁平数组：扁平的每一条都要重复 `id`，而且读的人容易把人族的「无灵根」当成仙族的。
 *  `first` 给了就把它排第一个（你问的那个实体在最前面，其余按 id 排）。
 *  `asOf` 给了就顺手切时间：`cites` 最早的章位晚于它的条目不进这一片（防剧透的事实那一半）。 */
export function factsByEntityOf(
    facts: readonly FactDoc[],
    include: GraphRequest['includeVisibility'],
    first = '',
    only?: ReadonlySet<string>,
    asOf = ''
): GraphSlice['factsByEntity'] {
    const groups: GraphSlice['factsByEntity'] = {};
    const limit = chapterOrderOf(asOf);
    for (const doc of facts) {
        if (only !== undefined && !only.has(doc.id)) {
            continue;
        }
        const entries = doc.facts
            .filter((entry) => include === 'all' || entry.visibility === 'written')
            .filter((entry) => {
                if (limit === Number.POSITIVE_INFINITY) {
                    return true;
                }
                const at = revealOrderOf(entry.cites);
                return at === -1 || at <= limit;
            })
            .map((entry) => ({
                key: entry.key,
                value: entry.value,
                visibility: entry.visibility,
                note: entry.note,
                cites: entry.cites,
                // 命中理由与分由 `graphAssembly.markRelevance` 填；这里只给中性初值。
                matchedBy: [],
                score: 0,
            }));
        if (entries.length > 0) {
            groups[doc.id] = entries;
        }
    }
    if (first === '' || groups[first] === undefined) {
        return groups;
    }
    const ordered: GraphSlice['factsByEntity'] = { [first]: groups[first] };
    for (const key of Object.keys(groups).sort()) {
        if (key !== first && groups[key] !== undefined) {
            ordered[key] = groups[key];
        }
    }
    return ordered;
}

/** 事实档里被可见范围挡住的实体（`author-only` 的档不进写正文那一侧的图）。 */
export function visibleFactDocs(facts: readonly FactDoc[], include: GraphRequest['includeVisibility']): FactDoc[] {
    if (include === 'all') {
        return [...facts];
    }
    return facts.filter((doc) => doc.visibility !== 'author-only');
}
