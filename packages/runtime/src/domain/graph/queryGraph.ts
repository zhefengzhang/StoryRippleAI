/** 图查询的用例层＝把「一次查询请求」折成「一份 graphSlice」（纯函数·无 I/O）。
 *  使用时机：`GET /api/graph`（服务端读盘后调这里）与 `tools/storygraph.mjs`（CLI 读盘后调这里）——
 *            **两边打的是同一份实现**，CLI 只是薄壳，不抄第二份。
 *  限制：本文件不读盘、不碰 DOM；`asOf` 空串＝全书（调用侧负责把用户没带的默认成当前章）；
 *        世界观（`type: 'ruleset'`）不进载荷，只给 `worldview` 指针（边界见 `docs/storygraph-scope.md`）；
 *        空结果必须带 `notes` 说清为什么空（`ok:true` ＋ 空数组会被读成「这一章没人」）。 */
import type { ChapterDoc, FactDoc, GraphMode, GraphRequest, GraphSlice, LegacyEntityDoc } from '@contracts';
import { buildGraph } from './buildGraph';
import type { GraphPath, GraphTerm } from './buildGraph';
import { chapterOrderOf } from './graphCore';
import { assembleExplained } from './graphAssembly';
import { markRelevance } from './graphRelevance';
import { factsByEntityOf, statsOf, visibleFactDocs } from './graphSliceParts';

export interface GraphInputs {
    facts: readonly FactDoc[];
    chapters: readonly ChapterDoc[];
    /** 旧形状的角色档（只出节点身份·出场边从章件 `cast[]` 反推）。缺省＝图里没有角色节点。 */
    characters?: readonly LegacyEntityDoc[];
}

/** `q` 认实体 id、实体名与别名（图里认不出就是空串·由调用侧折成空切片）。 */
function resolveId(index: ReturnType<typeof buildGraph>, byId: ReadonlyMap<string, unknown>, raw: string): string {
    const text = raw.trim();
    if (byId.has(text)) {
        return text;
    }
    const hit = index.search(text).find((node) => byId.has(node.id));
    return hit?.id ?? '';
}

/** 世界观指针（＝规则层档的 `sourcePath`·去重排序）：图不装世界观内容（边界见 `docs/storygraph-scope.md`），
 *  只把「硬约束在哪个文件里」交给读的人，会话据此走 `GET /api/library` 去读。 */
function worldviewOf(facts: readonly FactDoc[]): string {
    const paths = new Set<string>();
    for (const doc of facts) {
        if (doc.type === 'ruleset' && doc.sourcePath !== '') {
            paths.add(doc.sourcePath);
        }
    }
    return [...paths].sort().join('、');
}

/** 图里有哪些章（给「这一章还没转 JSON」那句提示用）。 */
function chapterIdsOf(input: GraphInputs): string[] {
    return input.chapters.filter((doc) => doc.graphPolicy !== 'exclude').map((doc) => doc.chapter);
}

/** 章节件的梗概进事实组：章模式里把 `synopsis.full` 挂到章节点名下（一句话已在节点的 `synopsis` 上）。
 *  这是图里「剧情」的唯一载体：章件的 `scenes`／`cast`／`paras` 不进图。 */
function withSynopsis(
    grouped: GraphSlice['factsByEntity'],
    chapterId: string,
    synopsis: string,
    cites: readonly { chapter: string; line: string; beat: string }[]
): GraphSlice['factsByEntity'] {
    if (synopsis === '') {
        return grouped;
    }
    const head = grouped[chapterId] ?? [];
    const rest: Record<string, GraphSlice['factsByEntity'][string]> = {};
    for (const key of Object.keys(grouped).sort()) {
        if (key !== chapterId) {
            rest[key] = grouped[key]!;
        }
    }
    return {
        [chapterId]: [
            {
                key: '梗概',
                value: synopsis,
                visibility: 'written',
                cites: cites.slice(0, 1),
                matchedBy: [`id:${chapterId}`],
                note: '',
                score: 100,
            },
            ...head,
        ],
        ...rest,
    };
}

/** 剧情拍与台词（截至 `asOf`）：这是「剧情发展」在图里的载体——梗概在节点上、拍在 `beats` 里、台词在 `dialogues` 里。
 *  给了 `onlyChapter` 就只收那一章（章模式），否则收截至 `asOf` 的全部（实体邻域：写手要看得懂前情）。
 *  旧剧情件的 `tension` 不建图，所以这里不带。 */
function collectPlot(
    chapters: readonly ChapterDoc[],
    asOf: string,
    onlyChapter = ''
): { beats: GraphSlice['beats']; dialogues: GraphSlice['dialogues'] } {
    const limit = chapterOrderOf(asOf);
    const beats: GraphSlice['beats'] = [];
    const dialogues: GraphSlice['dialogues'] = [];
    for (const doc of chapters) {
        if (doc.graphPolicy === 'exclude') {
            continue;
        }
        if (onlyChapter !== '' && doc.chapter !== onlyChapter) {
            continue;
        }
        if (limit !== Number.POSITIVE_INFINITY && chapterOrderOf(doc.chapter) > limit) {
            continue;
        }
        for (const scene of doc.scenes) {
            for (const beat of scene.beats) {
                beats.push({
                    chapter: doc.chapter,
                    scene: scene.id,
                    id: beat.id,
                    title: beat.title,
                    syn: beat.syn,
                    actors: [...beat.actors],
                    matchedBy: [],
                    score: 0,
                });
                for (const line of beat.dialogue) {
                    dialogues.push({
                        chapter: doc.chapter,
                        beat: beat.id,
                        speaker: line.speaker,
                        to: line.to,
                        manner: line.manner,
                        line: line.line,
                        matchedBy: [],
                        score: 0,
                    });
                }
            }
        }
    }
    return { beats, dialogues };
}

/** 装配收尾：先标相关性（词表命中与分，按模式判台词），再把说不清理由的挡下并记进 `notes`／`stats.omittedBy`。 */
function finalize(slice: GraphSlice, seed: string, termsFor: (id: string) => GraphTerm[], mode: GraphMode): GraphSlice {
    const degrees = new Map<string, number>();
    for (const edge of slice.edges) {
        degrees.set(edge.from, (degrees.get(edge.from) ?? 0) + (edge.from === edge.to ? 0 : 1));
        degrees.set(edge.to, (degrees.get(edge.to) ?? 0) + (edge.from === edge.to ? 0 : 1));
    }
    return assembleExplained(markRelevance(slice, seed, termsFor, degrees, mode), mode);
}

/** 一次查询折成切片。 */
export function queryGraph(input: GraphInputs, request: GraphRequest): GraphSlice {
    const scoped = visibleFactDocs(input.facts, request.includeVisibility);
    const index = buildGraph({ facts: scoped, chapters: input.chapters, characters: input.characters ?? [] });
    const termsFor = (id: string): GraphTerm[] => (id === '' ? [] : index.termsFor(id));
    const sliced = request.asOf === '' ? index : index.asOf(request.asOf);
    const byId = new Map(sliced.nodes.map((node) => [node.id, node]));
    const worldview = worldviewOf(scoped);
    /* 章名认不出（`chapterOrderOf` 折 -1）时切片会退成「只留无章位的」：那不是空图，是拿错了章名，
     *  不报出来就会被读成「这一章啥都没有」。 */
    const asOfUnparsed = request.asOf !== '' && chapterOrderOf(request.asOf) === -1;
    const notes: string[] = [];
    if (asOfUnparsed) {
        notes.push(`章名「${request.asOf}」认不出（只认 序章／第N章）：时间切片与防剧透都没生效`);
    }
    const empty = {
        ok: true,
        asOf: request.asOf,
        nodes: [] as GraphSlice['nodes'],
        edges: [] as GraphSlice['edges'],
        factsByEntity: {} as GraphSlice['factsByEntity'],
        routes: [] as GraphSlice['routes'],
        hubs: [] as string[],
        truncated: false,
        notes: [] as string[],
        /* 数据质量告警跟着走（不靠 asOf 也不靠模式）：假边在哪都是假边，人得看见。 */
        warnings: index.warnings,
        worldview,
        beats: [] as GraphSlice['beats'],
        dialogues: [] as GraphSlice['dialogues'],
    };

    if (request.mode === 'stats') {
        return {
            ...empty,
            stats: statsOf(sliced, 0, 0),
            notes: notes.concat([`全图 ${sliced.nodes.length} 节点／${sliced.edges.length} 边`]),
        };
    }

    if (request.mode === 'search') {
        const nodes = index.search(request.q).filter((node) => byId.has(node.id));
        const ids = new Set(nodes.map((node) => node.id));
        if (nodes.length === 0) {
            notes.push(`没搜到「${request.q}」（认实体 id、名字、别名，也认它身上的 fact key 与提到过它的拍 title）`);
        }
        return finalize(
            {
                ...empty,
                nodes,
                edges: sliced.edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to)),
                /* 命中节点身上的事实照给（搜到名字就该看到它的事实）；世界观不在这（规则层不是节点）。 */
                factsByEntity: factsByEntityOf(scoped, request.includeVisibility, '', ids, request.asOf),
                stats: statsOf(sliced, nodes.length, 0),
                notes,
            },
            nodes[0]?.id ?? '',
            termsFor,
            request.mode
        );
    }

    if (request.mode === 'path') {
        const from = resolveId(index, byId, request.q);
        const to = resolveId(index, byId, request.to);
        if (from === '') {
            notes.push(`起点「${request.q}」不在图里`);
        }
        if (to === '') {
            notes.push(`终点「${request.to}」不在图里`);
        }
        const route: GraphPath =
            from === '' || to === '' ? { found: false, path: [], edges: [] } : sliced.shortestPath(from, to, 4);
        if (from !== '' && to !== '' && !route.found) {
            notes.push(`${from} 与 ${to} 之间 4 跳内没有链路`);
        }
        const ids = new Set(route.path);
        for (const edge of route.edges) {
            ids.add(edge.from);
            ids.add(edge.to);
        }
        const nodes = [...ids]
            .map((id) => byId.get(id))
            .filter((node): node is NonNullable<typeof node> => node !== undefined)
            .sort((a, b) => a.id.localeCompare(b.id));
        return finalize(
            {
                ...empty,
                nodes,
                edges: sliced.edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to)),
                routes: route.found ? [{ from, to, length: route.edges.length, hops: route.edges }] : [],
                stats: statsOf(sliced, nodes.length, 0),
                notes,
            },
            from,
            termsFor,
            request.mode
        );
    }

    const seed = resolveId(index, byId, request.q);
    if (seed === '') {
        const known = chapterIdsOf(input);
        if (request.mode === 'chapter') {
            notes.push(
                known.length === 0
                    ? '这份项目还没有转成 JSON 的章（试点仅序章）'
                    : `这一章还没转成 JSON；图里目前只有：${known.join('、')}`
            );
        } else {
            notes.push(`「${request.q}」不在图里（认实体 id、名字、别名，也认它身上的 fact key 与提到过它的拍 title）`);
        }
        return finalize(
            {
                ...empty,
                factsByEntity: factsByEntityOf(scoped, request.includeVisibility, '', new Set<string>(), request.asOf),
                stats: statsOf(sliced, 0, 0),
                notes,
            },
            '',
            termsFor,
            request.mode
        );
    }

    if (request.mode === 'chapter') {
        /* 章模式＝「这一章的全部」，不是邻域：章—实体是 `appears_in`，实体—实体是 `acts`，
         * 两者都得在内才算「这一章的事实与出场」（走 1 跳邻域会只剩 4 条 appears_in、5 条 acts 全丢）。
         * 所以直接给截至 `asOf` 的整份切片；宿主的章节点在这里只是入口坐标。 */
        const cast = new Set<string>();
        for (const edge of sliced.edges) {
            /* 本章出场者：事实档的 `appears_in` 以与本章的 `casts` 边（章件 cast 表）都算。 */
            if ((edge.type === 'appears_in' || edge.type === 'casts') && edge.to === seed) {
                cast.add(edge.from);
            }
        }
        const grouped = factsByEntityOf(scoped, request.includeVisibility, seed, cast, request.asOf);
        const chapterDoc = input.chapters.find((doc) => doc.chapter === seed);
        const withPlot = withSynopsis(grouped, seed, chapterDoc?.synopsis.full ?? '', chapterDoc?.cites ?? []);
        const plot = collectPlot(input.chapters, seed, seed);
        return finalize(
            {
                ...empty,
                nodes: sliced.nodes,
                edges: sliced.edges,
                factsByEntity: withPlot,
                beats: plot.beats,
                dialogues: plot.dialogues,
                stats: statsOf(sliced, sliced.nodes.length, 0),
                notes: notes.concat(
                    worldview === ''
                        ? []
                        : [`世界观（ruleset）不在图载荷里：去文库读 ${worldview}（按节取；整份走文库那一屏）`]
                ),
            },
            seed,
            termsFor,
            request.mode
        );
    }

    const near = sliced.neighbors(seed, request.depth);
    const ids = new Set(near.nodes.map((node) => node.id));
    if (near.truncated) {
        notes.push(`邻域被预算截断：还有 ${near.omitted} 个没展开（每跳每父 20、硬上限 400）`);
    }
    if (near.hubs.length > 0) {
        notes.push(`枢纽只标记未展开：${near.hubs.join('、')}`);
    }
    if (worldview !== '') {
        notes.push(`世界观（ruleset）不在图载荷里：去文库读 ${worldview}（按节取；整份走文库那一屏）`);
    }
    return finalize(
        {
            ...empty,
            nodes: near.nodes,
            edges: near.edges,
            /* 邻域里所有实体的事实，按实体分组、种子排第一：问「仙族」时先看到仙族自己的 6 条，
             * 再看邻域里的人族／圣族——扁平的 26 条读起来分不清是谁的。 */
            factsByEntity: factsByEntityOf(scoped, request.includeVisibility, seed, ids, request.asOf),
            ...collectPlot(input.chapters, request.asOf),
            hubs: near.hubs,
            truncated: near.truncated,
            stats: statsOf(sliced, near.nodes.length, near.omitted),
            notes,
        },
        seed,
        termsFor,
        request.mode
    );
}
