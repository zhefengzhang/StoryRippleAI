/** StoryGraph 两份数据件的形状＝序章试点（`实验/storygraph-试点/_契约.json`）定下的 v2 契约。
 *  使用时机：`GET /api/asset` 对 json 载体给「过 schema 后的 doc」；`packages/ui/src/common/docView.ts` 按 docType 选渲染器；
 *            `packages/runtime/src/domain/graph/buildGraph.ts` 只读事实层的 entities 与章节件建图。
 *  限制：形状照 `_契约.json` 的 `fields` 一字不改（旧 `sections`／`blocks`／`refs`／`area`／`stance` 一律不在这里出现）；
 *        形状里不得内嵌 transform／custom（`z.toJSONSchema()` 判为不可表示类型·§8.3）；
 *        本文件只定形状，不写渲染、不写图算法。 */
import { z } from 'zod';

/** 事实档的版本。加字段不升版（新字段一律 `default()`）；删字段／改语义／收紧必填才升版。 */
export const storyGraphSchemaVersion = 1;

export const storyGraphVersionSchema = z.number().int().positive().default(storyGraphSchemaVersion);

/** 实体种类（图节点的 `type`）。`ruleset`＝世界观这类规则层：有 facts、不建实体节点。 */
export const factTypes = ['character', 'race', 'faction', 'location', 'item', 'mechanism', 'ruleset'] as const;
export type FactType = (typeof factTypes)[number];

/** 一条事实的可见档（渲染层按它上左边框色：written 无色／author-only 琥珀／to-reveal 紫／undecided 蓝）。 */
export const factVisibilities = ['written', 'author-only', 'to-reveal', 'undecided'] as const;
export type FactVisibility = (typeof factVisibilities)[number];

export const factVisibilitySchema = z.enum(factVisibilities);

/** 出场方式（`appears[].how`）：在场／提及／线索。 */
export const appearKinds = ['onscene', 'mention', 'clue'] as const;
export type AppearKind = (typeof appearKinds)[number];

/** 动作的线型（`acts[].mode`）：实线固证／虚线推测／强调（正文高光那一段）。 */
export const actModes = ['solid', 'dashed', 'accent'] as const;
export type ActMode = (typeof actModes)[number];

/** 引用坐标：章必有，`line` 是章内行区间（`1-10`），`beat` 是拍号（`1.4`）。
 *  事实条目上的 `cites` 同时是**揭示坐标**：图按它最早的章位切事实（`asOf` 那一刀）。 */
export const storyCiteSchema = z.object({
    chapter: z.string().min(1),
    line: z.string().default(''),
    beat: z.string().default(''),
});
export type StoryCite = z.infer<typeof storyCiteSchema>;

/** 实体在某章出现过（`appears_in` 边的来源）。`scene` 是场景 id 的原文（试点里是 `1`）。 */
export const factAppearSchema = z.object({
    chapter: z.string().min(1),
    scene: z.string().default(''),
    how: z.enum(appearKinds).default('clue'),
});
export type FactAppear = z.infer<typeof factAppearSchema>;

/** 实体—实体的一条动作（`acts` 边的来源）。 */
export const factActSchema = z.object({
    chapter: z.string().min(1),
    from: z.string().min(1),
    to: z.string().min(1),
    what: z.string().default(''),
    mode: z.enum(actModes).default('solid'),
});
export type FactAct = z.infer<typeof factActSchema>;

/** 一条硬事实（原 `sections`／`blocks` 里剥壳后的那一句·一条一条）。 */
export const factEntrySchema = z.object({
    key: z.string().min(1),
    value: z.string().default(''),
    visibility: factVisibilitySchema.default('written'),
    cites: z.array(storyCiteSchema).default([]),
});
export type FactEntry = z.infer<typeof factEntrySchema>;

/** 一份事实档（一个实体一件）。 */
export const factDocSchema = z.object({
    schemaVersion: storyGraphVersionSchema,
    docType: z.literal('fact').default('fact'),
    /** 稳定标识（不是路径）：`人族`／`仙族`／`法力`。 */
    id: z.string().min(1),
    type: z.enum(factTypes),
    name: z.string().min(1),
    aliases: z.array(z.string()).default([]),
    firstChapter: z.string().default(''),
    visibility: factVisibilitySchema.default('written'),
    appears: z.array(factAppearSchema).default([]),
    acts: z.array(factActSchema).default([]),
    cites: z.array(storyCiteSchema).default([]),
    facts: z.array(factEntrySchema).default([]),
    /** 「未给／未知保护区」剥壳后的问题句（渲染成斜体问号·不进图）。 */
    openQuestions: z.array(z.string()).default([]),
    voice: z.string().default(''),
    limits: z.string().default(''),
    knowledge: z.string().default(''),
    /** 溯源：原 md／原 JSON 的相对路径（JSON 成为唯一真相之后只作溯源）。 */
    sourcePath: z.string().default(''),
    /** 规则层（`type: 'ruleset'`）才用：覆盖的节号与一句说明。 */
    sectionsCovered: z.array(z.string()).default([]),
    note: z.string().default(''),
});
export type FactDoc = z.infer<typeof factDocSchema>;

/** 章节件里的一句台词（旧剧情件 `beats[].dialogue[]` 原样搬·`did` 不带：图不靠它认句）。
 *  台词是剧情数据（人物腔调与互相施话的落点），进图；正文段（`paras`）不进图。 */
export const chapterDialogueSchema = z.object({
    speaker: z.string().min(1),
    to: z.string().default(''),
    manner: z.string().default(''),
    line: z.string().default(''),
});
export type ChapterDialogue = z.infer<typeof chapterDialogueSchema>;

/** 章节件里的一个拍＝剧情单位：出场者＋拍概＋台词。（旧剧情件里的 `tension` 不建图、不进这一层。） */
export const chapterBeatSchema = z.object({
    id: z.string().min(1),
    title: z.string().default(''),
    paraIds: z.array(z.string()).default([]),
    actors: z.array(z.string()).default([]),
    /** 拍概：这一拍在讲什么（旧剧情件 `syn` 原样）。 */
    syn: z.string().default(''),
    dialogue: z.array(chapterDialogueSchema).default([]),
});
export type ChapterBeat = z.infer<typeof chapterBeatSchema>;

/** 章节件里的一个场景（`label` 是人读名，`paraIds` 是段序）。 */
export const chapterSceneSchema = z.object({
    id: z.string().min(1),
    label: z.string().default(''),
    name: z.string().default(''),
    time: z.string().default(''),
    paraIds: z.array(z.string()).default([]),
    beats: z.array(chapterBeatSchema).default([]),
});
export type ChapterScene = z.infer<typeof chapterSceneSchema>;

/** 章节件的出场者（`kind` 与事实档的 `appears[].how` 同一套词）。 */
export const chapterCastSchema = z.object({
    name: z.string().min(1),
    role: z.string().default(''),
    kind: z.enum(appearKinds).default('clue'),
    presentScenes: z.array(z.string()).default([]),
});
export type ChapterCast = z.infer<typeof chapterCastSchema>;

/** 章节件的伏笔（序章为空；状态四档照旧）。 */
export const chapterForeshadowSchema = z.object({
    id: z.string().min(1),
    text: z.string().default(''),
    status: z.enum(['open', 'advanced', 'paid_off', 'abandoned']).default('open'),
    statusText: z.string().default(''),
    beats: z.array(z.string()).default([]),
});
export type ChapterForeshadow = z.infer<typeof chapterForeshadowSchema>;

/** 正文段：`pid` 是段 id（`p1`），`t` 是段原文（契约里的字面就叫 `t`）。 */
export const chapterParaSchema = z.object({
    pid: z.string().min(1),
    t: z.string().default(''),
});
export type ChapterPara = z.infer<typeof chapterParaSchema>;

/** 章节件的梗概（`short` 一句话·进节点；`full` 整章梗概·进章模式的事实）。
 *  旧 `章节创作/第N章剧情.json` 的 `synopsis` 原样搬过来（那里还有 `source`／`sourceFull` 指回梗概 md·不进契约）。 */
export const chapterSynopsisSchema = z.object({
    short: z.string().default(''),
    full: z.string().default(''),
});
export type ChapterSynopsis = z.infer<typeof chapterSynopsisSchema>;

/** 一份章节件（事件层）。进图的只有 `synopsis`（剧情）与 `foreshadow`（伏笔边）；
 *  `scenes`／`cast`／`paras` 是章件结构，不进图（边界见 `docs/storygraph-scope.md`）。 */
export const chapterDocSchema = z.object({
    schemaVersion: storyGraphVersionSchema,
    docType: z.literal('chapter').default('chapter'),
    docId: z.string().min(1),
    chapter: z.string().min(1),
    title: z.string().default(''),
    synopsis: chapterSynopsisSchema.default({ short: '', full: '' }),
    lifecycle: z.enum(['draft', 'canonical']).default('draft'),
    graphPolicy: z.enum(['include', 'exclude']).default('include'),
    scenes: z.array(chapterSceneSchema).default([]),
    cast: z.array(chapterCastSchema).default([]),
    foreshadow: z.array(chapterForeshadowSchema).default([]),
    cites: z.array(storyCiteSchema).default([]),
    paras: z.array(chapterParaSchema).default([]),
});
export type ChapterDoc = z.infer<typeof chapterDocSchema>;

/** 事实档里可以按条／按段改的名单：两个数组＋三段自由文本（腔调／边界／知情）。
 *  数组认 `index`；三段文本只有一段，`index` 忽略、给 `-1`。 */
export const factDocLists = ['facts', 'openQuestions', 'voice', 'limits', 'knowledge'] as const;
export type FactDocList = (typeof factDocLists)[number];

/** 三段自由文本（渲成一节小标题 + 一段话）。 */
export const factDocTextFields = ['voice', 'limits', 'knowledge'] as const;
export type FactDocTextField = (typeof factDocTextFields)[number];

/** 按条写（一条一实体，与判 2 同一口径：`rev` ＝ `GET /api/asset` 给的那份全文指纹）。
 *  `index` 是这一条在名单里的下标（`-1` ＝新增到末尾）；`delete` 就只认 `index`。
 *  写的是 JSON 里的那一条，不是整份重写：别的条连字节都不动。 */
export const factDocWriteRequestSchema = z.object({
    path: z.string().min(1),
    list: z.enum(factDocLists),
    index: z.number().int().min(-1),
    op: z.enum(['update', 'delete']).default('update'),
    /** `update` 时至少给一样：`key`／`value`／`visibility`（facts）、`text`（openQuestions）。 */
    patch: z
        .object({
            key: z.string().optional(),
            value: z.string().optional(),
            visibility: factVisibilitySchema.optional(),
            text: z.string().optional(),
        })
        .default({}),
    /** 只对三段文本有意义：`voice`／`limits`／`knowledge` 整段换成这一句（空串＝清空）。 */
    text: z.string().optional(),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type FactDocWriteRequest = z.infer<typeof factDocWriteRequestSchema>;

export const factDocWriteResultSchema = z.object({
    ok: z.literal(true),
    path: z.string(),
    list: z.enum(factDocLists),
    index: z.number().int(),
    /** 写完之后整份的新指纹（页面据此接着改下一条）。 */
    rev: z.string(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type FactDocWriteResult = z.infer<typeof factDocWriteResultSchema>;

/** 载体判读：一份 json 资产档是事实档还是章节件（都不是＝旧 `assetDocSchema` 那一批·按原样显示）。 */
export function docTypeOf(raw: unknown): 'fact' | 'chapter' | null {
    if (typeof raw !== 'object' || raw === null) {
        return null;
    }
    const docType = (raw as { docType?: unknown }).docType;
    return docType === 'fact' ? 'fact' : docType === 'chapter' ? 'chapter' : null;
}

/** 图查询的五种模式：实体邻域／某一章全部事实／两实体最短路／按名字搜／图规模自检。 */
export const graphModes = ['entity', 'chapter', 'path', 'search', 'stats'] as const;
export type GraphMode = (typeof graphModes)[number];

/** 可见范围：`written`（默认·写正文的会话看不到作者侧）／`all`（负责人查设定时用）。 */
export const graphVisibilities = ['written', 'all'] as const;
export type GraphVisibility = (typeof graphVisibilities)[number];

/** 图查询入参。`asOf` 是时间切片与防剧透的同一个入口：不带就把全书都给出去；
 *  它切边（按边的章位）也切事实（按 `cites` 里最早的章位）——没带章位的事实不参与切片。
 *  载荷大小不靠参数调：装配层只问“这条说得清为什么是它”，说得清的全给，说不清的挡下并记账。 */
export const graphRequestSchema = z.object({
    mode: z.enum(graphModes).default('entity'),
    /** entity／chapter／path 的起点（实体 id 或章名）；search 的查询词。 */
    q: z.string().default(''),
    /** path 模式的终点。 */
    to: z.string().default(''),
    /** 章名（`序章`／`第12章`）；空串＝全书（只有 `stats` 与 `search` 允许空）。 */
    asOf: z.string().default(''),
    /** 邻域跳数：1 或 2（实测 2 跳会炸到 135 档，硬上限拦在 `maxNodes`）。 */
    depth: z.coerce.number().int().min(1).max(2).default(1),
    includeVisibility: z.enum(graphVisibilities).default('written'),
});
export type GraphRequest = z.infer<typeof graphRequestSchema>;

/** 世界观（`type: 'ruleset'`）的公理**不在图载荷里**（负责人 2026-11-25 定·边界见 `docs/storygraph-scope.md`）：
 *  它是文档不是结构，读侧走文库那一屏（`GET /api/library`），图只给 `worldview` 那个指针。 */

/** 节点种类（实体五类＋机制＋章；规则层 `ruleset` 不建节点，所以不在图的受控词里）。 */
export const graphNodeTypes = ['character', 'race', 'faction', 'location', 'item', 'mechanism', 'chapter'] as const;
export type GraphNodeType = (typeof graphNodeTypes)[number];

/** 旧形状资产档（`assetDocSchema` 那一批：顶层是 `lib`／`area`／`sections`）进图时的最小身份：
 *  没有 `facts`／`appears`，所以只出节点身份，出场边由章件的 `cast[]` 反推（`sections` 不转 facts）。 */
export const legacyEntitySchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    type: z.enum(graphNodeTypes),
    aliases: z.array(z.string()).default([]),
    firstChapter: z.string().default(''),
    sourcePath: z.string().default(''),
});
export type LegacyEntityDoc = z.infer<typeof legacyEntitySchema>;

/** 一个图节点：实体档的 `{id,type,name}` ＋ 章节件的 `{chapter, synopsis.short}`。
 *  `matchedBy`／`score`＝这个节点为什么被给出来（种子自身／哪条边连过来）与有多相关（装载按它排序）。 */
export const graphNodeSchema = z.object({
    id: z.string().min(1),
    type: z.enum(graphNodeTypes),
    name: z.string(),
    firstChapter: z.string().default(''),
    /** 章节点的梗概一句话（实体点为空串）：图里「剧情」就靠这一行带着。 */
    synopsis: z.string().default(''),
    matchedBy: z.array(z.string()).default([]),
    score: z.number().int().nonnegative().default(0),
    /** 这一档是旧形状（只有身份与出场边）：标一下，读的人才明白它为什么没事实。 */
    legacyShape: z.boolean().optional(),
});
export type GraphNode = z.infer<typeof graphNodeSchema>;

/** 一条图边：`appears_in`（实体—章·事实档）／`casts`（实体—章·章件 cast 表）／`acts`（实体—实体）／`foreshadows`（章—伏笔）。
 *  `via`＝这条边是从哪个种子端点连过来的（空＝本次查询不是按实体展开的）；`specificity`＝边权/目标度数（已有的具体度判据）。 */
export const graphEdgeSchema = z.object({
    type: z.enum(['appears_in', 'casts', 'acts', 'foreshadows']),
    from: z.string().min(1),
    to: z.string().min(1),
    what: z.string().default(''),
    mode: z.string().default(''),
    chapter: z.string().default(''),
    via: z.string().default(''),
    specificity: z.number().nonnegative().default(0),
    /** 这条边与正文对不上（`appears` 声明的实体名在该章正文里找不到）：照旧返回、不静默丢弃，
     *  但同一处进 `warnings`。缺省＝不疑。 */
    suspect: z.boolean().optional(),
});
export type GraphEdge = z.infer<typeof graphEdgeSchema>;

/** 返回的 facts：按 `includeVisibility` 筛过的那些，**按实体分组**（`factsByEntity.仙族 = [...]`）。
 *  分组而不是一个扁平数组：扁平的每一条都要重复 `id`，而且 AI 读的时候容易把人族的「无灵根」当成仙族的。
 *  键序＝种子在前（你问的那个实体排第一），其余按 id 排。
 *  `matchedBy`＝这条为什么被给出来（命中了种子的哪个词·带来源）；`score`＝相关性分（去重排序与装载门槛看它）。 */
export const graphFactSchema = z.object({
    key: z.string().min(1),
    value: z.string().default(''),
    visibility: factVisibilitySchema,
    cites: z.array(storyCiteSchema).default([]),
    /** 命中来源：`id:鬼族`／`alias:恶鬼`／`factKey:序章·诅咒的产物`／`beatTitle:恶鬼现身`／`actor:鬼族`。空＝没命中。 */
    matchedBy: z.array(z.string()).default([]),
    score: z.number().int().nonnegative().default(0),
});
export type GraphFact = z.infer<typeof graphFactSchema>;

/** 一条链路：`hops` 逐跳（每跳一条边），`length` ＝跳数。 */
export const graphRouteSchema = z.object({
    from: z.string().min(1),
    to: z.string().min(1),
    length: z.number().int().nonnegative(),
    hops: z.array(graphEdgeSchema),
});
export type GraphRoute = z.infer<typeof graphRouteSchema>;

/** 图规模读数（自检面用·不是验收结论）。`omittedBy`＝说不清理由而挡下的各类条数
 *  （只给总数会被读成「没那么多」，列名字与分类才是可查证据）。 */
export const graphStatsSchema = z.object({
    nodeCount: z.number().int().nonnegative(),
    edgeCount: z.number().int().nonnegative(),
    returned: z.number().int().nonnegative(),
    omitted: z.number().int().nonnegative(),
    byType: z.record(z.string(), z.number().int().nonnegative()),
    omittedBy: z.record(z.string(), z.number().int().nonnegative()).default({}),
});
export type GraphStats = z.infer<typeof graphStatsSchema>;

/** 一次图查询的完整返回（`GET /api/graph` 与 CLI 打的是同一份）。
 *  `notes`＝给读的人看的一句说明（空切片为什么空、你问的名字对不上哪个实体）——
 *  没有它，`ok:true` ＋ 空数组会被读成「这一章没人」，那是错结论。 */
export const graphSliceSchema = z.object({
    ok: z.boolean(),
    asOf: z.string(),
    nodes: z.array(graphNodeSchema),
    edges: z.array(graphEdgeSchema),
    factsByEntity: z.record(z.string(), z.array(graphFactSchema)),
    routes: z.array(graphRouteSchema),
    hubs: z.array(z.string()),
    truncated: z.boolean(),
    notes: z.array(z.string()),
    /** 数据质量告警（与 `notes` 分开：`notes` 解释这次查询为什么这样折，`warnings` 是**档与正文对不上**）。
     *  对不上的那条边照旧给、并带 `suspect: true`；CLI 有告警时在 stderr 打一行，不污染 stdout 的 JSON。 */
    warnings: z.array(z.string()).default([]),
    stats: graphStatsSchema,
    /** 剧情拍（截至 `asOf`）：`chapter` 是落点章名。这是「剧情发展」在图里的载体：
     *  拍＝剧情单位、`syn` 是拍概，台词另走 `dialogues`（旧剧情件的 `tension` 不建图）。
     *  `matchedBy`／`score` 同事实：这条拍为什么被给出来、有多相关。 */
    beats: z.array(
        z.object({
            chapter: z.string(),
            scene: z.string().default(''),
            id: z.string(),
            title: z.string().default(''),
            syn: z.string().default(''),
            actors: z.array(z.string()).default([]),
            matchedBy: z.array(z.string()).default([]),
            score: z.number().int().nonnegative().default(0),
        })
    ),
    /** 台词（截至 `asOf`）：`beat` 是它挂在哪一拍上。`matchedBy`／`score` 同事实与拍。 */
    dialogues: z.array(
        z.object({
            chapter: z.string(),
            beat: z.string().default(''),
            speaker: z.string(),
            to: z.string().default(''),
            manner: z.string().default(''),
            line: z.string(),
            matchedBy: z.array(z.string()).default([]),
            score: z.number().int().nonnegative().default(0),
        })
    ),
    /** 世界观档的路径（＝`facts` 里 `type: 'ruleset'` 那份的 `sourcePath`·去重排序）：
     *  图不装世界观内容，但要说清硬约束在哪个文件里，会话据此去文库读，不必猜。空串＝这份项目没有规则层档。 */
    worldview: z.string().default(''),
});
export type GraphSlice = z.infer<typeof graphSliceSchema>;
