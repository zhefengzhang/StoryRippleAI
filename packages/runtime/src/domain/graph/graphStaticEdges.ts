/** 静态边＝不挂在某一章上的关系（负责人 2026-11-27 定：资产档按类加结构化格后，图上要读得出这些关系）。
 *  使用时机：`buildGraph` 建完节点后调一次，把每份事实档的 `relations[]`（静态关系）与 `paths[]`（场景动线）折成边。
 *  口径：`what` 装关系形态或经由（受控词·界面直接显这个词），`mode` 装这一边的约束与视角（`note`）；
 *        两类边都**不带章位**（`chapter: ''`）——它们是设定不是事件，所以不参与 `asOf` 时间切片（切片的过滤在 `buildGraph`）。
 *  限制：两头都必须是图上已有的节点才成边——认不出的名字不造影子节点（与 `acts` 同一口径），
 *        「对方没建档」这一类由 `audit:data` 对账去报，不在这里编节点。 */
import type { FactDoc, GraphEdge } from '@contracts';

/** 把一批事实档的静态关系与动线折成边（按 `add` 交出去·去重与排序由调用侧管）。 */
export function staticEdgesOf(
    docs: readonly FactDoc[],
    known: ReadonlySet<string>,
    add: (edge: GraphEdge) => void
): void {
    for (const doc of docs) {
        if (doc.type === 'ruleset') {
            continue;
        }
        for (const rel of doc.relations) {
            if (rel.to === doc.id || !known.has(rel.to)) {
                continue;
            }
            add({
                type: 'relates',
                from: doc.id,
                to: rel.to,
                what: rel.kind,
                mode: rel.note,
                chapter: '',
                via: '',
                specificity: 0,
            });
        }
        /* 动线：`from`／`to` 两头都要在图上（写了「从大厅到侧门」但侧门没建档＝不造影子节点）。 */
        for (const one of doc.paths) {
            if (one.from === one.to || one.from === '' || !known.has(one.from) || !known.has(one.to)) {
                continue;
            }
            add({
                type: 'flows',
                from: one.from,
                to: one.to,
                what: one.via,
                mode: one.note,
                chapter: '',
                via: '',
                specificity: 0,
            });
        }
    }
}
