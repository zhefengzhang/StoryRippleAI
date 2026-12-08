/** 契约表的公共形状与界面读数（端点行的类型、进程与清单类响应、契约表自身的投影）。
 *  使用时机：`api.ts` 的行按这里的 `EndpointContract` 写；界面与闸门读这里的投影形状。
 *  限制：这里只放「与具体路由无关」的形状，路由行本身只在 `api.ts` 登记一处（§十七 2）。 */
import { z } from 'zod';
import { chapterNameSchema } from './ids';
import { sliceKeys, type DataFileKind, type SliceKey } from './slices';

export type HttpMethod = 'GET' | 'POST';

/** 端点归属范围＝按项目还是按章（判 1）。 */
export type EndpointScope = 'project' | 'chapter';

/** `pageOrigin`＝只接受页面同源提交（AI 会话不得冒充负责人写判定与状态）；`rev`＝还要带实体指纹做 409 冲突检查。 */
/** 守卫类型：`none`＝无守卫；`pageOrigin`＝只页面同源；`rev`＝同源之外处理器内再校实体指纹（不符 409）；
 *  `ownerSign`＝只有署「负责人」时才要求页面同源（AI 会话可署自己角色名写回复·旧基线 `_post_api_notes_reply` 同口径）。 */
export type GuardKind = 'none' | 'pageOrigin' | 'rev' | 'ownerSign';

/** 一条端点契约（行）：路由、方法、守卫、入出形状、写哪些数据件、刷哪些切片、处理器在哪个文件、经过哪个用例。 */
export interface EndpointContract {
    /** `GET /api/health` 这样的路由键——页面与服务端都用它取契约。 */
    readonly key: string;
    readonly route: string;
    readonly method: HttpMethod;
    /**
     * 这一行是按项目取数还是按章取数（判 1·D-01／D-02 的根）。
     * `ci:arch` 拿生成物 `schemas/端点-*.request.json` 里有没有 `chapter` 字段对账；
     * `ui/common/store.ts` 据此决定取数要不要带 `chapter`——不把「这片按章」的知识散回各个面板。
     */
    readonly scope: EndpointScope;
    readonly guard: GuardKind;
    /** GET＝query·POST＝body。 */
    readonly req: z.ZodType;
    readonly res: z.ZodType;
    readonly writes: readonly DataFileKind[];
    readonly slices: readonly SliceKey[];
    /** 处理器所在文件（`ci:arch` 核对文件存在·调用链从表里读）。 */
    readonly handler: string;
    /** 经过的用例（`runtime` 入口导出的名字）。 */
    readonly usecase: string;
    readonly note?: string;
}

export const healthSliceSchema = z.object({
    ok: z.literal(true),
    version: z.string(),
    node: z.string(),
    startedAt: z.number().int().nonnegative(),
    uptimeMs: z.number().int().nonnegative(),
    /** 常驻内存读数＝§十七 5 的现场证据入口（只呈读数·不作结论）。 */
    rssBytes: z.number().int().nonnegative(),
    /** 静态件 gzip 缓存读数（有界缓存·§十七 5）：几份、占多少、命中多少。 */
    /** 扫盘 watcher 读数（判 8）：挂了几个登记目录、结算过几条路径（不是监听集大小·启动为 0）、广播了几笔外部改动、吞了几笔自写。 */
    watcher: z.object({
        dirs: z.number().int().nonnegative(),
        settled: z.number().int().nonnegative(),
        external: z.number().int().nonnegative(),
        self: z.number().int().nonnegative(),
        ignored: z.number().int().nonnegative(),
    }),
    staticGzip: z.object({
        entries: z.number().int().nonnegative(),
        bytes: z.number().int().nonnegative(),
        hits: z.number().int().nonnegative(),
        misses: z.number().int().nonnegative(),
        evictions: z.number().int().nonnegative(),
        maxEntries: z.number().int().nonnegative(),
    }),
    /** 数据件解析缓存读数（有界 LRU·§十七 5）：只呈读数·不作结论。 */
    dataCache: z.object({
        entries: z.number().int().nonnegative(),
        bytes: z.number().int().nonnegative(),
        hits: z.number().int().nonnegative(),
        misses: z.number().int().nonnegative(),
        evictions: z.number().int().nonnegative(),
    }),
});
export type HealthSlice = z.infer<typeof healthSliceSchema>;

export const sliceRouteRowSchema = z.object({
    slice: z.enum(sliceKeys),
    route: z.string(),
    method: z.enum(['GET', 'POST']),
});
export type SliceRouteRow = z.infer<typeof sliceRouteRowSchema>;

export const sliceRoutesSliceSchema = z.object({
    ok: z.literal(true),
    slices: z.array(sliceRouteRowSchema),
});
export type SliceRoutesSlice = z.infer<typeof sliceRoutesSliceSchema>;

/** 章名清单切片＝登记里带 `{chapter}` 的数据件在盘上实际有哪些章（页面章选择器读这一片·不写死章号）。 */
export const chapterRowSchema = z.object({
    chapter: chapterNameSchema,
    /** 段数读数（选择器上标出空章·0＝这一章还没有正文）。 */
    paras: z.number().int().nonnegative(),
    /** 章节名（正文件 `title` 那一格·没起名＝空串）。阅读页的页内标题、目录项、上一章／下一章钮都读它。 */
    title: z.string().default(''),
});
export type ChapterRow = z.infer<typeof chapterRowSchema>;

export const chapterListSliceSchema = z.object({
    ok: z.literal(true),
    kind: z.string(),
    chapters: z.array(chapterRowSchema),
});
export type ChapterListSlice = z.infer<typeof chapterListSliceSchema>;

/** 契约行的界面读数（处理器在不在盘上是现场证据·与 `ci:arch` 同一核对项的运行期版）。 */
export const contractRowViewSchema = z.object({
    key: z.string(),
    route: z.string(),
    method: z.enum(['GET', 'POST']),
    guard: z.enum(['none', 'pageOrigin', 'rev', 'ownerSign']),
    writes: z.array(z.string()),
    slices: z.array(z.string()),
    handler: z.string(),
    handlerExists: z.boolean(),
    usecase: z.string(),
    note: z.string(),
});
export type ContractRowView = z.infer<typeof contractRowViewSchema>;

export const contractTableSliceSchema = z.object({
    ok: z.literal(true),
    rows: z.array(contractRowViewSchema),
});
export type ContractTableSlice = z.infer<typeof contractTableSliceSchema>;
