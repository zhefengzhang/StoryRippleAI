/** StoryGraph 图引擎＝纯函数建图与查询（无 I/O·无 DOM·§六：这一层只放规则）。
 *  使用时机：`GET /api/graph` 与 `tools/storygraph.mjs` 打的是同一份实现——CLI 只是薄壳。
 *  限制：**只从事实层建节点**（`type === 'ruleset'` 的规则层不建实体·§契约 graphRules）；
 *        邻域展开的预算与算法在 `graphCore`／`graphTraverse`（每跳每父 20、硬上限 400、枢纽只标记不展开）；
 *        `asOf` 是时间切片与防剧透的同一个入口：不带就把全书都给出去，所以调用侧必须传；
 *        它切边（按边的章位）也切事实（按 `cites` 里最早的章位），无章位的条目不参与切片；
 *        本文件只 `import type`（没有运行期依赖），这样裸 node 也能直接跑它作 CLI 的芯。 */
import type { ChapterDoc, FactDoc, GraphEdge, GraphNode, LegacyEntityDoc } from '@contracts';
import { appearsWarning, chapterTextOf } from './graphAudit';
import { chapterOrderOf, edgeKey } from './graphCore';
import { staticEdgesOf } from './graphStaticEdges';
import type { Adjacency, GraphNeighborhood, GraphPath } from './graphTraverse';
import { adjacencyOf, degreesOf, expandNeighborhood } from './graphTraverse';

export type { GraphNeighborhood, GraphPath } from './graphTraverse';

export interface GraphInput {
    facts: readonly FactDoc[];
    chapters: readonly ChapterDoc[];
    /** 旧形状的角色档（只出节点身份·出场边从章件 `cast[]` 反推）。缺省＝没有这一批。 */
    characters?: readonly LegacyEntityDoc[];
}

/** 一个词与其来源（命中它＝知道它是从哪一段词表来的）。 */
export interface GraphTerm {
    term: string;
    /** `id`／`name`／`alias`／`factKey`／`beatTitle`／`actor`。 */
    kind: 'id' | 'name' | 'alias' | 'factKey' | 'beatTitle' | 'actor';
}

export interface GraphIndex {
    nodes: GraphNode[];
    edges: GraphEdge[];
    /** 档与正文对不上的告警（对不上的边带 `suspect: true`·不静默丢）。 */
    warnings: string[];
    /** 时间切片：只留 `chapter <= asOf` 的边（`''` ＝全书）。 */
    asOf(chapter: string): GraphIndex;
    neighbors(id: string, depth: number): GraphNeighborhood;
    shortestPath(from: string, to: string, maxHops: number): GraphPath;
    search(q: string): GraphNode[];
    /** 一个实体的词表（搜过与没搜过都问得到·相关性打分用）。 */
    termsFor(id: string): GraphTerm[];
}

interface GraphParts {
    nodes: GraphNode[];
    edges: GraphEdge[];
    /** 建图时现算的 `appears` 与正文不符告警（随 `asOf` 切片一起带）。 */
    warnings: string[];
    /** 节点 → 别名表（`search` 认别名·别名不进节点形状）。 */
    aliases: Map<string, string[]>;
    /** 节点 → 词表（id／name／alias／fact key／拍 title／拍 actor）。 */
    terms: Map<string, GraphTerm[]>;
}

/** 一份档＋它参与的拍 → 词表：`search` 与相关性都按这份词表判命中（词表激活）。
 *  词表只收 `key`／`title`／`actor` 这类短标识，不收 facts 正文与台词原文——
 *  那两样要能检索是另一件事（term-card 只给坐标），别在这里把整段塞进索引。 */
function termsOf(doc: FactDoc, beats: { title: string; syn: string; actors: string[] }[]): GraphTerm[] {
    const out: GraphTerm[] = [
        { term: doc.id, kind: 'id' },
        { term: doc.name, kind: 'name' },
    ];
    for (const alias of doc.aliases) {
        out.push({ term: alias, kind: 'alias' });
    }
    for (const fact of doc.facts) {
        out.push({ term: fact.key, kind: 'factKey' });
    }
    for (const beat of beats) {
        /* 只有这一拍真牵到这个实体（出场者／拍名／拍概里提到它）才把拍名挂进它的词表——
         * 否则每张拍的标题会挂到每个实体身上（实测：搜「虚面」会命中祷告）。 */
        const involved =
            beat.actors.includes(doc.id) ||
            (beat.title !== '' && (beat.title.includes(doc.id) || doc.aliases.some((a) => beat.title.includes(a)))) ||
            (beat.syn !== '' && (beat.syn.includes(doc.id) || doc.aliases.some((a) => beat.syn.includes(a))));
        if (!involved) {
            continue;
        }
        if (beat.title !== '') {
            out.push({ term: beat.title, kind: 'beatTitle' });
        }
        out.push({ term: doc.id, kind: 'actor' });
    }
    const seen = new Set<string>();
    return out.filter((one) => {
        const key = `${one.kind}\u0000${one.term}`;
        if (one.term === '' || seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    });
}

/** 建图：事实档的实体 → 节点；`appears`／`acts`／章节件的 `cast`（`casts` 边）与 `foreshadow`（边）→ 边；
 *  章节件的 `synopsis.short` → 章节点一行。剧情拍与台词另走切片载荷（`beats`／`dialogues`）；
 *  正文段（`paras`）与张力（`tension`）不进图。 */
function partsOf(input: GraphInput): GraphParts {
    const nodes: GraphNode[] = [];
    const aliases = new Map<string, string[]>();
    const terms = new Map<string, GraphTerm[]>();
    const known = new Set<string>();
    /* 先把所有拍出表来（词表要认「哪些拍的标题／出场者提到过这个实体」）。 */
    const allBeats: { title: string; syn: string; actors: string[] }[] = [];
    for (const doc of input.chapters) {
        for (const scene of doc.scenes) {
            for (const beat of scene.beats) {
                allBeats.push({ title: beat.title, syn: beat.syn, actors: beat.actors });
            }
        }
    }
    for (const doc of input.facts) {
        if (doc.type === 'ruleset') {
            continue;
        }
        /* `ruleset` 已在上面排掉：留下的都是图里的节点种类（`docType` 不会把它排成实体）。
         * 实体点没有梗概（`synopsis` 只有章节点用）——给空串，不把字段省掉。 */
        nodes.push({
            id: doc.id,
            type: doc.type,
            name: doc.name,
            firstChapter: doc.firstChapter,
            synopsis: '',
            matchedBy: [],
            score: 0,
        });
        known.add(doc.id);
        aliases.set(doc.id, doc.aliases);
        terms.set(doc.id, termsOf(doc, allBeats));
    }
    /* 旧形状的角色档：只出节点身份（`legacyShape: true` 标一下·它没有 facts／appears）。
     *  同一 id 若 `pilotRoot/facts` 已经有了就以事实档那份为准（上面先建·这里跳过）：别出两个同名节点。
     *  出场边不在这里写：章件 `cast[]` 那一段照 `known` 反推，角色一进 `known` 就成形。 */
    for (const doc of input.characters ?? []) {
        if (known.has(doc.id)) {
            continue;
        }
        nodes.push({
            id: doc.id,
            type: doc.type,
            name: doc.name,
            firstChapter: doc.firstChapter,
            synopsis: '',
            matchedBy: [],
            score: 0,
            legacyShape: true,
        });
        known.add(doc.id);
        aliases.set(doc.id, doc.aliases);
        terms.set(doc.id, [
            { term: doc.id, kind: 'id' },
            { term: doc.name, kind: 'name' },
            ...doc.aliases.map((alias): GraphTerm => ({ term: alias, kind: 'alias' })),
        ]);
    }
    const chapterIds = new Set<string>();
    const chapterTexts = new Map<string, string | null>();
    for (const doc of input.chapters) {
        if (doc.graphPolicy === 'exclude') {
            continue;
        }
        chapterTexts.set(doc.chapter, chapterTextOf(doc));
        nodes.push({
            id: doc.chapter,
            type: 'chapter',
            name: doc.title === '' ? doc.chapter : doc.title,
            firstChapter: doc.chapter,
            synopsis: doc.synopsis.short,
            matchedBy: [],
            score: 0,
        });
        chapterIds.add(doc.chapter);
        known.add(doc.chapter);
        /* 章节点的词表：它自己的章名＋片名（`title`）＋各拍的 title＋cast 表里的名字。
         *  这样按一个拍名去搜（如「恶鬼现身」）能命中它所在的章。 */
        const chapterTerms: GraphTerm[] = [
            { term: doc.chapter, kind: 'id' },
            { term: doc.title, kind: 'name' },
        ];
        for (const scene of doc.scenes) {
            for (const beat of scene.beats) {
                if (beat.title !== '') {
                    chapterTerms.push({ term: beat.title, kind: 'beatTitle' });
                }
            }
        }
        for (const one of doc.cast) {
            chapterTerms.push({ term: one.name, kind: 'actor' });
        }
        const seenTerm = new Set<string>();
        terms.set(
            doc.chapter,
            chapterTerms.filter((one) => {
                if (one.term === '' || seenTerm.has(one.term)) {
                    return false;
                }
                seenTerm.add(one.term);
                return true;
            })
        );
    }
    const edges: GraphEdge[] = [];
    const warnings: string[] = [];
    const seen = new Set<string>();
    const add = (edge: GraphEdge): void => {
        const key = edgeKey(edge);
        if (seen.has(key)) {
            return;
        }
        seen.add(key);
        edges.push(edge);
    };
    for (const doc of input.facts) {
        if (doc.type === 'ruleset') {
            continue;
        }
        for (const appear of doc.appears) {
            if (!chapterIds.has(appear.chapter)) {
                continue;
            }
            const warning = appearsWarning(doc, appear, chapterTexts.get(appear.chapter) ?? null);
            add({
                type: 'appears_in',
                from: doc.id,
                to: appear.chapter,
                what: appear.how,
                mode: '',
                chapter: appear.chapter,
                via: '',
                specificity: 0,
                ...(warning === null ? {} : { suspect: true }),
            });
            if (warning !== null) {
                warnings.push(warning);
            }
        }
        for (const act of doc.acts) {
            const from = known.has(act.from) ? act.from : '';
            const to = known.has(act.to) ? act.to : '';
            if (from === '' || to === '') {
                continue;
            }
            add({
                type: 'acts',
                from,
                to,
                what: act.what,
                mode: act.mode,
                chapter: act.chapter,
                via: '',
                specificity: 0,
            });
        }
    }
    /* 静态关系与动线（`relations[]`／`paths[]`）：折成不带章位的边——规则在 `graphStaticEdges.ts`（这一件顶在行数软上限上）。 */
    staticEdgesOf(input.facts, known, add);
    /* 章件 cast 表→`casts` 边（实体—章）：只连已有事实档的实体（与 `acts` 同一口径：
     * 认不出的名字不造影子节点，那些名字留在 `beats[].actors` 里供人读）。 */
    for (const doc of input.chapters) {
        if (doc.graphPolicy === 'exclude') {
            continue;
        }
        for (const one of doc.cast) {
            if (!known.has(one.name)) {
                continue;
            }
            add({
                type: 'casts',
                from: one.name,
                to: doc.chapter,
                what: one.kind,
                mode: one.presentScenes.join('、'),
                chapter: doc.chapter,
                via: '',
                specificity: 0,
            });
        }
        for (const shadow of doc.foreshadow) {
            add({
                type: 'foreshadows',
                from: doc.chapter,
                to: shadow.id,
                what: shadow.text,
                mode: shadow.status,
                chapter: doc.chapter,
                via: '',
                specificity: 0,
            });
        }
    }
    edges.sort((a, b) => edgeKey(a).localeCompare(edgeKey(b)));
    warnings.sort();
    return { nodes, edges, warnings, aliases, terms };
}

/** 从一份节点/边表造索引（`asOf` 用它自己那一份再切）。 */
function indexOf(parts: GraphParts): GraphIndex {
    const adjacency: Adjacency = adjacencyOf(parts.edges);
    const degrees = degreesOf(parts.edges);
    const byId = new Map(parts.nodes.map((node) => [node.id, node]));

    const self: GraphIndex = {
        nodes: parts.nodes,
        edges: parts.edges,
        warnings: parts.warnings,
        asOf: (chapter) => {
            const limit = chapterOrderOf(chapter);
            if (limit === Number.POSITIVE_INFINITY) {
                return self;
            }
            // 静态关系与动线边不带章位（`chapter: ''`）：它们是设定不是事件，时间切片不动它们。
            const kept = parts.edges.filter((edge) => edge.chapter === '' || chapterOrderOf(edge.chapter) <= limit);
            const keptNodes = parts.nodes.filter((node) =>
                node.type === 'chapter' ? chapterOrderOf(node.id) <= limit : true
            );
            return indexOf({
                nodes: keptNodes,
                edges: kept,
                warnings: parts.warnings,
                aliases: parts.aliases,
                terms: parts.terms,
            });
        },
        neighbors: (id, depth) => {
            const hops = Math.max(1, Math.min(2, Math.trunc(depth)));
            if (!byId.has(id)) {
                return { nodes: [], edges: [], hubs: [], truncated: false, omitted: 0 };
            }
            return expandNeighborhood(adjacency, degrees, byId, id, hops);
        },
        shortestPath: (from, to, maxHops) => {
            const limit = Math.max(1, Math.min(8, Math.trunc(maxHops)));
            if (!byId.has(from) || !byId.has(to)) {
                return { found: false, path: [], edges: [] };
            }
            // 无向 BFS：`acts` 的 from/to 只是「谁对谁做」，链路查询两边都该走得通。
            const prev = new Map<string, { node: string; edge: GraphEdge }>();
            const visited = new Set<string>([from]);
            let frontier = [from];
            for (let hop = 0; hop < limit && frontier.length > 0 && !visited.has(to); hop += 1) {
                const next: string[] = [];
                for (const parent of frontier) {
                    for (const entry of adjacency.get(parent) ?? []) {
                        if (visited.has(entry.other)) {
                            continue;
                        }
                        visited.add(entry.other);
                        prev.set(entry.other, { node: parent, edge: entry.edge });
                        next.push(entry.other);
                    }
                }
                frontier = next;
            }
            if (!visited.has(to)) {
                return { found: false, path: [], edges: [] };
            }
            const path: string[] = [to];
            const edges: GraphEdge[] = [];
            let cursor = to;
            while (cursor !== from) {
                const step = prev.get(cursor);
                if (step === undefined) {
                    return { found: false, path: [], edges: [] };
                }
                edges.push(step.edge);
                path.push(step.node);
                cursor = step.node;
            }
            path.reverse();
            edges.reverse();
            return { found: true, path, edges };
        },
        /* 词表激活的检索面：节点 id／name／别名，加上它身上的 fact key 与提到过它的拍 title。
         *  只认短标识，不扫 facts 正文与台词原文（那是 term-card 的坐标活·见 `docs/storygraph-focus-plan.md` S2）。 */
        search: (q) => {
            const needle = q.trim().toLowerCase();
            if (needle === '') {
                return [];
            }
            return parts.nodes.filter((node) => {
                if (node.id.toLowerCase().includes(needle) || node.name.toLowerCase().includes(needle)) {
                    return true;
                }
                if ((parts.aliases.get(node.id) ?? []).some((one) => one.toLowerCase().includes(needle))) {
                    return true;
                }
                return (parts.terms.get(node.id) ?? []).some((one) => one.term.toLowerCase().includes(needle));
            });
        },
        termsFor: (id) => parts.terms.get(id) ?? [],
    };
    return self;
}

/** 建图入口。 */
export function buildGraph(input: GraphInput): GraphIndex {
    return indexOf(partsOf(input));
}
