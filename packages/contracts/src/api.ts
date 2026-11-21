/** 端点契约表＝路由、守卫、入参、出参、写哪个数据件、喂哪一片、处理器与用例的唯一登记处（§十七 2·消 H5）。
 *  使用时机：服务端按这张表注册路由（登记了没注册＝`ci:arch` 红）；页面 `requestApi('GET /api/project', …)`
 *            的入参与返回类型由本表两端同时推导（把 `pid` 写成 `paraId` 这类错当场标红·§一 硬伤 5）；
 *            `schemas/` 由本表的 req/res 与数据件 schema 一起生成（`npm run ci:schemas`）。
 *  限制：只登记「新平台已实现」的端点——旧 Python 基线的 48 条是移植清单（`可视化/契约/endpoints.json`），
 *        迁一条在这里加一条，不留纸面契约与实现脱节的空档；
 *        路由键（`GET /api/health`）是数据不是标识符，所以写成行的 `key` 字段、不写成对象键（命名基线只管标识符）。 */
import { z } from 'zod';
import {
    chapterListSliceSchema,
    contractTableSliceSchema,
    type EndpointContract,
    healthSliceSchema,
    type SliceRouteRow,
    sliceRoutesSliceSchema,
} from './apiViews';
import { changeEventSchema } from './events';
import { beatsSliceSchema } from './design';
import { chapterNameSchema } from './ids';
import { flowSliceSchema, flowWriteRequestSchema, flowWriteResultSchema } from './flow';
import { stateSliceSchema } from './stateFile';
import { skeletonChoiceWriteRequestSchema, skeletonChoiceWriteResultSchema, skeletonSliceSchema } from './skeletonFile';
import { projectSliceSchema } from './project';
import { proseSliceSchema } from './prose';
import {
    noteCreateRequestSchema,
    noteCreateResultSchema,
    noteDeleteRequestSchema,
    noteDeleteResultSchema,
    noteEditWriteRequestSchema,
    notesSliceSchema,
    noteStatusWriteRequestSchema,
    noteWriteResultSchema,
} from './notes';
import { reviewWriteRequestSchema, reviewWriteResultSchema } from './review';
import type { SliceKey } from './slices';

const apiRows = [
    {
        key: 'GET /api/health',
        route: '/api/health',
        method: 'GET',
        guard: 'none',
        req: z.object({}),
        res: healthSliceSchema,
        writes: [],
        slices: [],
        handler: 'packages/server/src/features/system/register.ts',
        usecase: 'systemHealth',
        note: '进程读数（含 rssBytes）·只作现场证据',
    },
    {
        key: 'GET /api/project',
        route: '/api/project',
        method: 'GET',
        guard: 'none',
        req: z.object({}),
        res: projectSliceSchema,
        writes: [],
        slices: ['project'],
        handler: 'packages/server/src/features/project/register.ts',
        usecase: 'projectSlice',
        note: '项目身份＋数据件登记摘要（页面顶栏与自检面）',
    },
    {
        key: 'GET /api/chapters',
        route: '/api/chapters',
        method: 'GET',
        guard: 'none',
        req: z.object({ kind: z.string().default('body') }),
        res: chapterListSliceSchema,
        writes: [],
        slices: ['chapters'],
        handler: 'packages/server/src/features/chapter/register.ts',
        usecase: 'chapterList',
        note: '章名清单由登记与盘上文件对平生成（页面的章选择器不写死章号）',
    },
    {
        key: 'GET /api/beats',
        route: '/api/beats',
        method: 'GET',
        guard: 'none',
        req: z.object({ chapter: chapterNameSchema }),
        res: beatsSliceSchema,
        writes: [],
        slices: ['beats'],
        handler: 'packages/server/src/features/beats/register.ts',
        usecase: 'beatsSlice',
        note: '剧情面切片＝剧情件逐拍 × 验收切面 × 批注计数（拍指纹现算·锁与段同一把尺）',
    },
    {
        key: 'GET /api/prose',
        route: '/api/prose',
        method: 'GET',
        guard: 'none',
        req: z.object({ chapter: chapterNameSchema }),
        res: proseSliceSchema,
        writes: [],
        slices: ['prose'],
        handler: 'packages/server/src/features/prose/register.ts',
        usecase: 'proseSlice',
        note: '正文面切片＝正文件 × 剧情件拍锚 × 验收切面的投影（段指纹现算与件里 `h` 不符即作废）',
    },
    {
        key: 'GET /api/notes',
        route: '/api/notes',
        method: 'GET',
        guard: 'none',
        req: z.object({ chapter: chapterNameSchema }),
        res: notesSliceSchema,
        writes: [],
        slices: ['notes'],
        handler: 'packages/server/src/features/notes/register.ts',
        usecase: 'notesSlice',
        note: '本章批注投影（剧情侧与正文侧合一·`side` 由 target 派生·未收口计数在此算一次）',
    },
    {
        key: 'POST /api/note/status',
        route: '/api/note/status',
        method: 'POST',
        guard: 'rev',
        req: noteStatusWriteRequestSchema,
        res: noteWriteResultSchema,
        writes: ['note'],
        slices: ['notes', 'prose', 'beats', 'check'],
        handler: 'packages/server/src/features/notes/register.ts',
        usecase: 'writeNoteStatus',
        note: '批注状态只由负责人在页面上翻（☐→◐→◇→☑／✗）·带 `rev` 现值指纹·不符即 409（旧基线 `/api/notes/status`）',
    },
    {
        key: 'POST /api/note/edit',
        route: '/api/note/edit',
        method: 'POST',
        guard: 'rev',
        req: noteEditWriteRequestSchema,
        res: noteWriteResultSchema,
        writes: ['note'],
        slices: ['notes', 'prose', 'beats', 'check'],
        handler: 'packages/server/src/features/notes/register.ts',
        usecase: 'writeNoteText',
        note: '批注正文只由负责人在页面上改（AI 会话只在该条下回方案）·正文不得清空（旧基线 `/api/notes/edit`）',
    },
    {
        key: 'POST /api/note',
        route: '/api/note',
        method: 'POST',
        guard: 'pageOrigin',
        req: noteCreateRequestSchema,
        res: noteCreateResultSchema,
        writes: ['note'],
        slices: ['notes', 'prose', 'beats', 'check'],
        handler: 'packages/server/src/features/notes/register.ts',
        usecase: 'createNote',
        note: '新建批注只由负责人在页面上做（旧基线 `/api/notes` 同口径·id＝本章最大值＋1·段类落点要能在正文件里指到）',
    },
    {
        key: 'POST /api/note/delete',
        route: '/api/note/delete',
        method: 'POST',
        guard: 'rev',
        req: noteDeleteRequestSchema,
        res: noteDeleteResultSchema,
        writes: ['note'],
        slices: ['notes', 'prose', 'beats', 'check'],
        handler: 'packages/server/src/features/notes/register.ts',
        usecase: 'deleteNote',
        note: '删一条批注（写前备份·旧基线 `/api/notes/delete` 同口径）',
    },
    {
        key: 'POST /api/review',
        route: '/api/review',
        method: 'POST',
        guard: 'pageOrigin',
        req: reviewWriteRequestSchema,
        res: reviewWriteResultSchema,
        writes: ['review'],
        slices: ['prose', 'beats', 'check'],
        handler: 'packages/server/src/features/review/register.ts',
        usecase: 'writeReviewEntry',
        note: '显式判定写入（`state` 空＝撤销删键）·条目锁现算实体指纹·只页面同源（与旧基线 `set_review` 同一口径）',
    },
    {
        key: 'GET /api/state',
        route: '/api/state',
        method: 'GET',
        guard: 'none',
        req: z.object({ chapter: chapterNameSchema }),
        res: stateSliceSchema,
        writes: [],
        slices: ['state'],
        handler: 'packages/server/src/features/state/register.ts',
        usecase: 'stateSlice',
        note: '状态面切片＝状态件投影（断点令牌·未闭合事项·审查与验收·机械核对·告警·汇总数字只引用 `token`）',
    },
    {
        key: 'GET /api/flow',
        route: '/api/flow',
        method: 'GET',
        guard: 'none',
        req: z.object({ chapter: chapterNameSchema }),
        res: flowSliceSchema,
        writes: [],
        slices: ['flow'],
        handler: 'packages/server/src/features/flow/register.ts',
        usecase: 'flowSlice',
        note: '九步流程切片＝流程件投影（每行事务带实体指纹 `h`·计数在此算一次）',
    },
    {
        key: 'POST /api/flowstep',
        route: '/api/flowstep',
        method: 'POST',
        guard: 'rev',
        req: flowWriteRequestSchema,
        res: flowWriteResultSchema,
        writes: ['flow'],
        slices: ['flow', 'chapters'],
        handler: 'packages/server/src/features/flow/register.ts',
        usecase: 'writeFlowStep',
        note: '翻一条事务状态（只页面同源·`rev` 与现值不符＝409·强写要带 `force` 并进留痕·与旧基线 `set_flowstep` 同一口径）',
    },
    {
        key: 'GET /api/skeleton',
        route: '/api/skeleton',
        method: 'GET',
        guard: 'none',
        req: z.object({ chapter: chapterNameSchema }),
        res: skeletonSliceSchema,
        writes: [],
        slices: ['skeleton'],
        handler: 'packages/server/src/features/skeleton/register.ts',
        usecase: 'skeletonSlice',
        note: '选型评审台读的那一份（候选按旧基线上限归一·含选型留痕与批坐标）',
    },
    {
        key: 'POST /api/skeleton',
        route: '/api/skeleton',
        method: 'POST',
        guard: 'rev',
        req: skeletonChoiceWriteRequestSchema,
        res: skeletonChoiceWriteResultSchema,
        writes: ['skeleton'],
        slices: ['skeleton', 'chapters'],
        handler: 'packages/server/src/features/skeleton/register.ts',
        usecase: 'writeSkeletonChoice',
        note: '选型与撤回只由负责人在页面上做（AI 与脚本不得代写·旧基线 `/api/studio/skeleton` 同口径）',
    },
    {
        key: 'GET /api/contract',
        route: '/api/contract',
        method: 'GET',
        guard: 'none',
        req: z.object({}),
        res: contractTableSliceSchema,
        writes: [],
        slices: [],
        handler: 'packages/server/src/features/system/register.ts',
        usecase: 'contractTable',
        note: '全链路契约表原样外呈（路由·守卫·写哪些件·刷哪些片·处理器在不在盘上·用例）·调用链可读的唯一入口径',
    },
    {
        key: 'GET /api/slices',
        route: '/api/slices',
        method: 'GET',
        guard: 'none',
        req: z.object({}),
        res: sliceRoutesSliceSchema,
        writes: [],
        slices: [],
        handler: 'packages/server/src/features/system/register.ts',
        usecase: 'sliceRoutes',
        note: '切片→端点的对照由本表派生（页面不另写一份表）',
    },
    {
        key: 'GET /api/events',
        route: '/api/events',
        method: 'GET',
        guard: 'none',
        req: z.object({ since: z.coerce.number().int().nonnegative().default(0) }),
        res: z.object({
            ok: z.literal(true),
            seq: z.number().int(),
            gap: z.boolean(),
            events: z.array(changeEventSchema),
        }),
        writes: [],
        slices: [],
        handler: 'packages/server/src/features/feed/register.ts',
        usecase: 'eventsSince',
        note: '断线重连补事件（环形缓冲只留最近 500 条）',
    },
    {
        key: 'GET /api/stream',
        route: '/api/stream',
        method: 'GET',
        guard: 'none',
        req: z.object({}),
        res: changeEventSchema,
        writes: [],
        slices: [],
        handler: 'packages/server/src/features/feed/register.ts',
        usecase: 'subscribeFeed',
        note: 'SSE·每一帧是一个 changeEvent·`req.on(close)` 强制注销订阅',
    },
] as const satisfies readonly EndpointContract[];

export type ApiRouteKey = (typeof apiRows)[number]['key'];
type ApiRowOf<K extends ApiRouteKey> = Extract<(typeof apiRows)[number], { key: K }>;
export type ApiRequestOf<K extends ApiRouteKey> = z.infer<ApiRowOf<K>['req']>;
/** 调用方该写的入参类型（带默认值的字段在这里是可选·`z.infer` 那份是校完之后的现值）。 */
export type ApiRequestInputOf<K extends ApiRouteKey> = z.input<ApiRowOf<K>['req']>;
export type ApiResponseOf<K extends ApiRouteKey> = z.infer<ApiRowOf<K>['res']>;

export const apiRowsByRoute: readonly (typeof apiRows)[number][] = apiRows;
export const apiRouteKeys: readonly ApiRouteKey[] = apiRows.map((row) => row.key);

const rowByKey = new Map<ApiRouteKey, (typeof apiRows)[number]>(apiRows.map((row) => [row.key, row]));

/** 按路由键取契约（服务端注册与页面 `requestApi` 读同一张表）。 */
export function contractOf<K extends ApiRouteKey>(key: K): ApiRowOf<K> {
    const row = rowByKey.get(key);
    if (row === undefined) {
        throw new Error(`契约表里没有这条路由：${key}`);
    }
    return row as ApiRowOf<K>;
}

/** 切片→端点对照由本表派生（数据驱动·页面与服务端读同一份·§十七 2）。 */
export function sliceRouteRows(): readonly SliceRouteRow[] {
    const rows: SliceRouteRow[] = [];
    for (const entry of apiRows) {
        if (entry.method !== 'GET') {
            continue;
        }
        for (const slice of entry.slices) {
            rows.push({ slice, route: entry.route, method: entry.method });
        }
    }
    return rows;
}

/** 切片→取数端点（由本表派生·页面 store 据此取数·§十七 2）。没有取数端点的切片＝null（面板自己判要不要取）。 */
export function routeKeyForSlice(slice: SliceKey): ApiRouteKey | null {
    for (const row of apiRows) {
        if (row.method === 'GET' && row.slices.some((candidate) => candidate === slice)) {
            return row.key;
        }
    }
    return null;
}

/** 错误响应＝统一信封（界面必显性报错·禁静默·§11.5）。 */
export const errorEnvelopeSchema = z.object({
    ok: z.literal(false),
    error: z.string().min(1),
    status: z.number().int().optional(),
    /** 409 带上服务端的现值指纹（页面据此提醒「这一格在别处被改过」）。 */
    now: z.string().optional(),
});
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;
