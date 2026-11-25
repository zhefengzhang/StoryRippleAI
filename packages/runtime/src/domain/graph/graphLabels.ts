/** 切片载荷的人读标签＝记账与报错里"被挤掉的是哪一条"的名字来源（一处命名，装配层与相关性层共用）。
 *  使用时机：`graphAssembly` 写 `notes`、`graphRelevance` 排名字。
 *  限制：只拼标签，不做判断；标签要短——它们会进 `notes`，而 `notes` 本身也占载荷。 */
import type { GraphEdge, GraphFact, GraphNode, GraphSlice } from '@contracts';

export type SliceBeat = GraphSlice['beats'][number];
export type SliceDialogue = GraphSlice['dialogues'][number];
export type SliceEdge = GraphEdge;
export type SliceNode = GraphNode;

export function labelOfFact(entityId: string, fact: GraphFact): string {
    return `${entityId}·${fact.key}`;
}

export function labelOfBeat(beat: SliceBeat): string {
    return `${beat.chapter} 拍${beat.id} ${beat.title}`;
}

export function labelOfDialogue(one: SliceDialogue): string {
    return `${one.chapter} ${one.beat} ${one.speaker}`;
}

export function labelOfEdge(edge: SliceEdge): string {
    return `${edge.from}-${edge.what || edge.type}->${edge.to}`;
}

export function labelOfNode(node: SliceNode): string {
    return node.id;
}
