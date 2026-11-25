/** 端点契约表＝路由、守卫、入参、出参、写哪个数据件、喂哪一片、处理器与用例的唯一登记处（§十七 2·消 H5）。
 *  使用时机：服务端按这张表注册路由（登记了没注册＝`ci:arch` 红）；页面 `requestApi('GET /api/project', …)`
 *            的入参与返回类型由本表两端同时推导（把 `pid` 写成 `paraId` 这类错当场标红·§一 硬伤 5）；
 *            `schemas/` 由本表的 req/res 与数据件 schema 一起生成（`npm run ci:schemas`）。
 *  限制：只登记「新平台已实现」的端点——旧 Python 基线的 48 条是移植清单（`可视化/契约/endpoints.json`），
 *        迁一条在这里加一条，不留纸面契约与实现脱节的空档；
 *        路由键（`GET /api/health`）是数据不是标识符，所以写成行的 `key` 字段、不写成对象键（命名基线只管标识符）；
 *        表体分四份登记（`apiSystemRows`＝平台底座与跨章、`apiChapterRows`＝按章切片与写回、
 *        `apiFactsRows`＝创作事实那几屏的写回口与改动史、`apiGraphRows`＝故事图谱查询），这里只拼表与派生
 *        ——中心文件不随端点增长（§十七 1·H11）。 */
import { z } from 'zod';
import { apiChapterRows } from './apiChapterRows';
import { apiFactsRows } from './apiFactsRows';
import { apiGraphRows } from './apiGraphRows';
import { apiSystemRows } from './apiSystemRows';
import type { EndpointScope, SliceRouteRow } from './apiViews';
import type { SliceKey } from './slices';

const apiRows = [...apiSystemRows, ...apiChapterRows, ...apiFactsRows, ...apiGraphRows];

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

/** 切片→取数端点与其归属范围（判 1）。面板只说「我要这一片」，要不要带 `chapter` 由本表说。 */
export interface SliceSource {
    readonly key: ApiRouteKey;
    readonly scope: EndpointScope;
}

/** 切片→取数端点与范围（由本表派生·§十七 2）。没有取数端点的切片＝null。 */
export function sliceSourceOf(slice: SliceKey): SliceSource | null {
    for (const row of apiRows) {
        if (row.method === 'GET' && row.slices.some((candidate) => candidate === slice)) {
            return { key: row.key, scope: row.scope };
        }
    }
    return null;
}

/** 切片→取数端点（旧入口·由 `sliceSourceOf` 派生·不再单独扫表）。 */
export function routeKeyForSlice(slice: SliceKey): ApiRouteKey | null {
    return sliceSourceOf(slice)?.key ?? null;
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
