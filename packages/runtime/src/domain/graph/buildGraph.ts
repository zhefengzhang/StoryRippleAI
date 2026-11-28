/** StoryGraph 图引擎＝纯函数建图与查询（无 I/O·无 DOM）。
 *  `GET /api/graph` 与 `tools/storygraph.mjs` 打的是同一份实现；规则层（`ruleset`）不建实体。
 *  `asOf` 是时间切片与防剧透的同一个入口（切边按章位、切事实按 `cites` 最早章位）。 */
import type { ChapterDoc, FactDoc, GraphEdge, GraphNode, LegacyEntityDoc } from '@contracts';
import { appearsWarning, chapterTextOf } from './graphAudit';
import { chapterOrderOf, edgeKey } from './graphCore';
import { shadowNodesOf, chapterTermsOf } from './graphForeshadowNodes';
import { staticEdgesOf } from './graphStaticEdges';
import type { Adjacency, GraphNeighborhood, GraphPath } from './graphTraverse';
import { adjacencyOf, degreesOf, expandNeighborhood } from './graphTraverse';

export type { GraphNeighborhood, GraphPath } from './graphTraverse';

export interface GraphInput {
    facts: readonly FactDoc[];
    chapters: readonly ChapterDoc[];
    /** 旧形状的角色档（只有身份·出场边由章件 `cast[]` 反推）。缺省＝没有这一批。 */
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
    /** 章窗：只看 `fromChapter`（含）到 `toChapter`（含）这一段；`fromChapter` 空串＝只卡上界。 */
    window(fromChapter: string, toChapter: string): GraphIndex;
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

/** 一份档＋它参与的拍 → 词表：`search` 与相关性都按它判命中。只收短标识，不收正文与台词原文。 */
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

/** 建图：实体档 → 节点；`appears`／`acts`／`cast`／`foreshadow` → 边；章件 `synopsis.short` → 章节点一行。
 *  伏笔也建节点（`F-N`·带章位）；拍与台词另走切片载荷，正文段与张力不进图。 */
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
        /* 实体点：没有梗概也没有台账态（那两样只有章与伏笔节点用）。 */
        nodes.push({
            id: doc.id,
            type: doc.type,
            name: doc.name,
            firstChapter: doc.firstChapter,
            synopsis: '',
            state: '',
            sourcePath: doc.sourcePath,
            matchedBy: [],
            score: 0,
        });
        known.add(doc.id);
        aliases.set(doc.id, doc.aliases);
        terms.set(doc.id, termsOf(doc, allBeats));
    }
    /* 旧形状的角色档：只出节点身份（标 `legacyShape`）；出场边由章件 `cast[]` 反推；同 id 以事实档为准。 */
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
            state: '',
            sourcePath: doc.sourcePath,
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
            state: '',
            sourcePath: doc.sourcePath,
            matchedBy: [],
            score: 0,
        });
        chapterIds.add(doc.chapter);
        known.add(doc.chapter);
        /* 伏笔节点（`foreshadow`）：一条一个，id＝`F-N`；带章位（`asOf` 与章节点同一刀）；形状见 `graphForeshadowNodes`。 */
        for (const made of shadowNodesOf(doc, known)) {
            nodes.push(made.node);
            known.add(made.node.id);
            aliases.set(made.node.id, []);
            terms.set(made.node.id, [...made.terms]);
        }
        /* 章节点的词表：章名、片名、拍名、cast 名、本章伏笔内容（见 `chapterTermsOf`）。 */
        terms.set(doc.chapter, chapterTermsOf(doc));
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
    /* 视图与切片都靠一张节点表：先实体、再章、再伏笔，最后过一遍 staticEdgesOf。 */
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
    /* 静态关系与动线：折成不带章位的边——规则在 `graphStaticEdges.ts`。 */
    staticEdgesOf(input.facts, known, add);
    /* 章件 cast 表→`casts` 边：只连已有事实档的实体（不造影子节点）；伏笔边两端都已是节点。 */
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

/** 从一份节点/边表造索引（`asOf`／`window` 再切）。 */
function indexOf(parts: GraphParts): GraphIndex {
    const adjacency: Adjacency = adjacencyOf(parts.edges);
    const degrees = degreesOf(parts.edges);
    const byId = new Map(parts.nodes.map((node) => [node.id, node]));

    /** 切的一刀：`from`（起点，含）与 `to`（截至，含）；`null`＝不卡那一头。认不出的章名不折成 −1（会删光整图）。 */
    const sliceBy = (from: number | null, to: number | null): GraphIndex => {
        const keep = (name: string): boolean => {
            const at = chapterOrderOf(name);
            if (at < 0) {
                return true;
            }
            return (to === null || at <= to) && (from === null || at >= from);
        };
        const kept = parts.edges.filter((edge) => edge.chapter === '' || keep(edge.chapter));
        const keptNodes = parts.nodes.filter((node) =>
            node.type === 'chapter' || node.type === 'foreshadow' ? keep(node.firstChapter) : true
        );
        return indexOf({
            nodes: keptNodes,
            edges: kept,
            warnings: parts.warnings,
            aliases: parts.aliases,
            terms: parts.terms,
        });
    };

    const self: GraphIndex = {
        nodes: parts.nodes,
        edges: parts.edges,
        warnings: parts.warnings,
        /** 截至某一章（含）；章名认不出＝不切，把整张图还给调用方。 */
        asOf: (chapter) => {
            const limit = chapterOrderOf(chapter);
            if (limit === Number.POSITIVE_INFINITY || limit < 0) {
                return self;
            }
            return sliceBy(null, limit);
        },
        /** 章窗：只看「从某章（含）到某章（含）」这一段。`fromChapter` 空串＝只卡上界（与 `asOf` 一致）。
         *  这是“这一章和它前面几章”那个问法的落处：上一章的伏笔与人物状态不丢，更早的也不涌进来。 */
        window: (fromChapter, toChapter) => {
            const upper = chapterOrderOf(toChapter);
            if (upper < 0) {
                return self;
            }
            const lower = fromChapter === '' ? -1 : chapterOrderOf(fromChapter);
            return sliceBy(lower < 0 ? null : lower, upper);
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
        /* 检索面：节点 id／name／别名，加它身上的 fact key 与提到过它的拍 title；不扫正文与台词原文。 */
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
