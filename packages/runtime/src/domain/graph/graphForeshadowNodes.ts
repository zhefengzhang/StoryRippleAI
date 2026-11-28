/** 伏笔节点＝章件 `foreshadow[]` 里的一条折成一个图节点（`type: 'foreshadow'`·id 就是 `F-N`）。
 *  使用时机：`buildGraph` 造完章节点后调一次（从 `buildGraph` 拆出：那一件顶在行数软上限上）。
 *  口径：伏笔是**事件**不是设定，所以带章位（`firstChapter` ＝所属章）——`asOf` 与章节点同一刀切它；
 *        `synopsis` 装内容一句话（详情面板与检索都读它）、`state` 装台账四态；
 *        同 id 已经在图里（试点旧数据自带）就不再建：一个伏笔两个节点＝图上一对撞点。
 *  限制：只造节点与词表，不造边（`foreshadows` 边由 `buildGraph` 按章件那一处统一加）。 */
import type { ChapterDoc, GraphNode } from '@contracts';

/** 一章的词表（`search` 与相关性读它）：章名、片名、各拍 title、cast 名、本章伏笔内容。
 *  按拍名能搜到所在章；按一句伏笔内容能命中它所在章与伏笔节点。 */
export function chapterTermsOf(doc: ChapterDoc): { term: string; kind: 'id' | 'name' | 'beatTitle' | 'actor' }[] {
    const out: { term: string; kind: 'id' | 'name' | 'beatTitle' | 'actor' }[] = [
        { term: doc.chapter, kind: 'id' },
        { term: doc.title, kind: 'name' },
    ];
    for (const scene of doc.scenes) {
        for (const beat of scene.beats) {
            if (beat.title !== '') {
                out.push({ term: beat.title, kind: 'beatTitle' });
            }
        }
    }
    for (const one of doc.cast) {
        out.push({ term: one.name, kind: 'actor' });
    }
    for (const shadow of doc.foreshadow) {
        if (shadow.text !== '') {
            out.push({ term: shadow.text, kind: 'beatTitle' });
        }
    }
    const seen = new Set<string>();
    return out.filter((one) => {
        if (one.term === '' || seen.has(one.term)) {
            return false;
        }
        seen.add(one.term);
        return true;
    });
}

/** 一条伏笔节点＋它的词表（词表只收短标识：编号／内容句／所属章／落哪几拍）。 */
export interface ShadowNode {
    node: GraphNode;
    terms: readonly { term: string; kind: 'id' | 'name' | 'alias' | 'factKey' | 'beatTitle' | 'actor' }[];
}

/** 一章的伏笔 → 节点清单（已在 `known` 里的跳过）。 */
export function shadowNodesOf(doc: ChapterDoc, known: ReadonlySet<string>): ShadowNode[] {
    const out: ShadowNode[] = [];
    for (const shadow of doc.foreshadow) {
        if (known.has(shadow.id)) {
            continue;
        }
        out.push({
            node: {
                id: shadow.id,
                type: 'foreshadow',
                name: shadow.text === '' ? shadow.id : shadow.text,
                firstChapter: doc.chapter,
                synopsis: shadow.text,
                state: shadow.status,
                sourcePath: doc.sourcePath,
                matchedBy: [],
                score: 0,
            },
            terms: [
                { term: shadow.id, kind: 'id' },
                ...(shadow.text === '' ? [] : [{ term: shadow.text, kind: 'name' as const }]),
                { term: doc.chapter, kind: 'actor' as const },
                ...shadow.beats.map((beat) => ({ term: beat, kind: 'beatTitle' as const })),
            ],
        });
    }
    return out;
}
