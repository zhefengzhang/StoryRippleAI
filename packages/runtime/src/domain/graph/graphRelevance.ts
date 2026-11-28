/** 相关性层＝按词表判"这条载荷为什么被给出来"：给节点／边／事实／拍／台词标 `matchedBy` 与 `score`。
 *  使用时机：`queryGraph` 折完切片、装配之前调一次（装配按这里的分与理由判“说没说清”）。
 *  限制：只读打分，不改结构；命中一律来自词表（id／name／alias／factKey／beatTitle／actor）＋正文含词，
 *        不做语义匹配（本轮不引向量）；`matchedBy` 带来源前缀，调参时看得出是词表哪一段在起作用。
 *        台词另分两路：章模式里“这一章的台词”本身就算命中（`id:<章>`）；其余模式下必须有说话人或正文命中
 *        ——不然问一个实体会把别处的台词全带上来（实测 entity 人族 就带出了虚灵、云岚那三条）。 */
import type { GraphMode, GraphSlice } from '@contracts';
import type { GraphTerm } from './buildGraph';
import { edgeWeight } from './graphCore';

/** 各类命中来源的常量前缀。 */
export const matchKinds = {
    id: 'id',
    name: 'name',
    alias: 'alias',
    factKey: 'factKey',
    beatTitle: 'beatTitle',
    actor: 'actor',
    via: 'via',
    value: 'value',
    syn: 'syn',
    line: 'line',
} as const;

interface TermHit {
    term: string;
    kind: string;
}

/** needle 与一个词表项是否互含（needle 短于 2 时只允许词表项包含 needle，免得单字乱命中）。 */
function hitOf(needle: string, one: GraphTerm): TermHit | null {
    const term = one.term.trim();
    if (term === '' || needle === '') {
        return null;
    }
    const a = term.toLowerCase();
    if (a.includes(needle) || (needle.length >= 2 && needle.includes(a))) {
        return { term, kind: one.kind };
    }
    return null;
}

/** 给切片各类载荷标 `matchedBy`／`score`（边另带 `via` 与 `specificity`）。
 *  `seed`＝本次查询的主体（实体 id 或章名）；空串＝没有主体，只按边具体度给分。 */
export function markRelevance(
    slice: GraphSlice,
    seed: string,
    termsFor: (id: string) => GraphTerm[],
    degrees: Map<string, number>,
    mode: GraphMode,
    windowChapters: ReadonlySet<string> = new Set<string>()
): GraphSlice {
    const needle = seed.trim().toLowerCase();
    const seedTerms = seed === '' ? [] : termsFor(seed);
    const seedHits = seedTerms
        .map((one) => hitOf(needle, one))
        .filter((one): one is TermHit => one !== null)
        .slice(0, 4);
    const seedWords = seedTerms.filter((one) => one.kind === 'id' || one.kind === 'name' || one.kind === 'alias');

    const nodes = slice.nodes.map((node) => {
        if (node.id === seed) {
            return { ...node, matchedBy: [`id:${node.id}`], score: 100 };
        }
        const via = slice.edges
            .filter((edge) => edge.from === seed || edge.to === seed)
            .filter((edge) => edge.from === node.id || edge.to === node.id)
            .map((edge) => `via:${edge.type}`);
        const own =
            needle === ''
                ? []
                : termsFor(node.id)
                      .map((one) => hitOf(needle, one))
                      .filter((one): one is TermHit => one !== null);
        const matched = [...new Set([...own.map((one) => `${one.kind}:${one.term}`), ...via])].slice(0, 4);
        return { ...node, matchedBy: matched, score: via.length > 0 ? 70 : own.length > 0 ? 40 : 0 };
    });

    const edges = slice.edges.map((edge) => {
        const touching = edge.from === seed || edge.to === seed;
        const other = edge.from === seed ? edge.to : edge.from;
        const degree = Math.max(1, degrees.get(touching ? other : edge.to) ?? 1);
        return {
            ...edge,
            via: touching ? seed : '',
            specificity: Number((edgeWeight[edge.type] / degree).toFixed(3)),
        };
    });

    const factsByEntity: GraphSlice['factsByEntity'] = {};
    for (const [entityId, list] of Object.entries(slice.factsByEntity)) {
        /* 实体与种子的关系：它自己＝种子；它的节点带 `via:`＝一跳相关；否则只是顺带看到的。 */
        const node = nodes.find((one) => one.id === entityId);
        const viaSeed = node !== undefined && node.matchedBy.some((tag) => tag.startsWith('via:'));
        const aboutSeed =
            node !== undefined &&
            node.matchedBy.some((tag) => tag.startsWith('id:') || tag.startsWith('alias:') || tag.startsWith('name:'));
        factsByEntity[entityId] = list.map((fact) => {
            const hits: string[] = [];
            if (entityId === seed) {
                hits.push(`id:${entityId}`);
            }
            const keyHit = needle !== '' && fact.key.toLowerCase().includes(needle);
            const valueHit = needle.length >= 2 && fact.value.toLowerCase().includes(needle);
            if (keyHit) {
                hits.push(`factKey:${fact.key}`);
            }
            if (valueHit) {
                hits.push('value:正文含词');
            }
            /* 邻域实体与章内出场者：它们的事实带“为什么在这一片里”（`via:acts`／`via:appears_in`），
             * 这样“顺带看到的”不会被误读成“命中”；同时章模式靠它把整章事实留下来。 */
            if (entityId !== seed && viaSeed && node !== undefined) {
                hits.push(...node.matchedBy.filter((tag) => tag.startsWith('via:')));
            }
            for (const one of seedHits) {
                if (one.kind === 'factKey' || one.kind === 'beatTitle' || one.kind === 'actor') {
                    continue;
                }
                if (entityId === seed) {
                    hits.push(`${one.kind}:${one.term}`);
                } else if (keyHit || valueHit) {
                    /* 别家实体：只有这条事实的键或正文里真出现了种子的词，才记这个来源。 */
                    hits.push(`${one.kind}:${one.term}`);
                }
            }
            const score =
                (entityId === seed ? 100 : viaSeed ? 55 : 15) +
                (keyHit ? 25 : 0) +
                (valueHit ? 10 : 0) +
                (entityId !== seed && aboutSeed ? 25 : 0);
            return { ...fact, matchedBy: [...new Set(hits)].slice(0, 4), score };
        });
    }

    const beats = slice.beats.map((beat) => {
        const hits: string[] = [];
        if (beat.chapter === seed) {
            hits.push(`id:${beat.chapter}`);
        }
        /* 章窗模式：“它落在我要看的那几章里”就是它的理由（与章模式 `id:<章>` 同构）。
         * 不给这个理由，窗口里的拍会被装载门槛当成“说不清为什么是它”全挡掉，只剩章节节点。 */
        if (windowChapters.has(beat.chapter)) {
            hits.push(`id:${beat.chapter}`);
        }
        for (const actor of beat.actors) {
            if (actor === seed) {
                hits.push(`actor:${actor}`);
                continue;
            }
            if (needle === '') {
                continue;
            }
            /* 只拿“这个出场者的名字”（id／name／alias）去撞种子。词表里还有 `beatTitle:` 与 `factKey:` 那些
             * 指向别处的词条，拿它们匹配就会出错：上一版把「人族」词表里的 `beatTitle:魔族入侵与诅咒` 当名字用，
             * 于是问世系族时整个序章的拍都带着 `actor:魔族入侵与诅咒` 进来了。 */
            for (const one of termsFor(actor)) {
                if (one.kind !== 'id' && one.kind !== 'name' && one.kind !== 'alias') {
                    continue;
                }
                const hit = hitOf(needle, one);
                if (hit !== null) {
                    hits.push(`${hit.kind}:${hit.term}`);
                }
            }
        }
        /* 种子自己的词（id／name／alias）出现在这一拍的标题或拍概里：
         * 让「魔族入侵与诅咒」（拍概里有「恶鬼」）这类拍也能被鬼族认出来。按命中词的来源标记，不写 `actor:`。 */
        const textHit = seedWords.find((one) => beat.title.includes(one.term) || beat.syn.includes(one.term));
        if (textHit !== undefined) {
            hits.push(`${textHit.kind}:${textHit.term}`);
        }
        const titleHit = needle !== '' && beat.title !== '' && beat.title.toLowerCase().includes(needle);
        const synHit = needle.length >= 2 && beat.syn.toLowerCase().includes(needle);
        if (titleHit) {
            hits.push(`beatTitle:${beat.title}`);
        }
        if (synHit) {
            hits.push('syn:拍概含词');
        }
        /* 伏笔种子：它（章件 `foreshadow[].beats`）落在哪几拍就在哪几拍上命中。
         * 词表里那几个 `beatTitle:` 词条装的是拍号（`1.1`），而拍号不是拍名，不能拿标题去撞。 */
        if (seedTerms.some((one) => one.kind === 'beatTitle' && one.term === beat.id)) {
            hits.push(`beatTitle:${beat.title === '' ? beat.id : beat.title}`);
        }
        const own = beat.chapter === seed;
        /* “这一拍真牵到了种子”的几种来源：出场者就是种子、出场者的名字撞上种子、拍文字里出现了种子的名字、
         * 或者种子是伏笔而这一拍就是它落的那一拍。 */
        const fromSeed = hits.some(
            (one) =>
                one.startsWith('actor:') ||
                one.startsWith('name:') ||
                one.startsWith('alias:') ||
                (one.startsWith('beatTitle:') &&
                    seedTerms.some((term) => term.kind === 'beatTitle' && term.term === beat.id))
        );
        const score = (own ? 60 : 0) + (fromSeed ? 45 : 0) + (titleHit ? 25 : 0) + (synHit ? 10 : 0);
        return { ...beat, matchedBy: [...new Set(hits)].slice(0, 4), score };
    });

    const dialogues = slice.dialogues.map((one) => {
        const hits: string[] = [];
        /* 章模式：这一章的台词不用再找理由（`id:` 与节点／事实同一个记法）；
         * 其他模式（含搜到章节点）：认不出命中就是无关，交给装配层挤掉。 */
        if (mode === 'chapter' && one.chapter === seed) {
            hits.push(`id:${one.chapter}`);
        }
        /* 章窗：这几章里的台词不用再找理由（与上面拍同一条口径）。 */
        if (windowChapters.has(one.chapter)) {
            hits.push(`id:${one.chapter}`);
        }
        if (one.speaker === seed) {
            hits.push(`actor:${one.speaker}`);
        }
        if (needle.length >= 2 && one.line.toLowerCase().includes(needle)) {
            hits.push('line:台词含词');
        }
        return { ...one, matchedBy: hits, score: hits.length > 0 ? 60 : 0 };
    });

    return { ...slice, nodes, edges, factsByEntity, beats, dialogues };
}
