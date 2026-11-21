/** 页面取数＝只按契约表的键取端点，入参与返回类型两端同源（§十七 2·把 `pid` 写成 `paraId` 这类错当场编译期标红）。
 *  使用时机：面板与 store 都调 `requestApi('GET /api/project')`；不在页面里手写 URL 与字段名。
 *  限制：错误一律抛 `ApiError`（带状态码与服务端信封文本·界面必显性报错·§11.5）；GET 的 query 走对象，其余走 body。 */
import type { ApiRequestOf, ApiResponseOf, ApiRouteKey } from '@contracts';
import { contractOf } from '@contracts';

/** 按契约键发一次请求的错误：带状态码与路由键（界面显性报错用·禁静默·§11.5）。 */
export class ApiError extends Error {
    public readonly status: number;

    public readonly routeKey: string;

    public constructor(status: number, routeKey: string, message: string) {
        super(`${routeKey} → ${message}`);
        this.name = 'ApiError';
        this.status = status;
        this.routeKey = routeKey;
    }
}

function queryOf(input: Record<string, string | number | boolean | undefined>): string {
    const search = new URLSearchParams();
    for (const [name, value] of Object.entries(input)) {
        if (value !== undefined) {
            search.set(name, String(value));
        }
    }
    const text = search.toString();
    return text.length === 0 ? '' : `?${text}`;
}

/** 发一次请求并按契约返回类型化结果（GET 带 query·POST 带 body）。 */
export async function requestApi<K extends ApiRouteKey>(key: K, input?: ApiRequestOf<K>): Promise<ApiResponseOf<K>> {
    const row = contractOf(key);
    const method = row.method;
    let url = row.route;
    const init: RequestInit = { method, headers: {}, credentials: 'same-origin' };
    if (method === 'GET') {
        url += queryOf(input ?? {});
    } else {
        init.headers = [['content-type', 'application/json']];
        init.body = JSON.stringify(input ?? {});
    }
    const response = await fetch(url, init);
    const text = await response.text();
    const parsed: unknown = text.length === 0 ? {} : JSON.parse(text);
    if (!response.ok) {
        const message =
            typeof parsed === 'object' && parsed !== null && 'error' in parsed ? String(parsed.error) : text;
        throw new ApiError(response.status, row.key, message);
    }
    return parsed as ApiResponseOf<K>;
}
