/** 页面取数＝只按契约表的键取端点，入参与返回类型两端同源（§十七 2·把 `pid` 写成 `paraId` 这类错当场编译期标红）。
 *  使用时机：面板与 store 都调 `requestApi('GET /api/project')`；不在页面里手写 URL 与字段名。
 *  限制：错误一律抛 `ApiError`（带状态码与服务端信封文本·界面必显性报错·§11.5）；GET 的 query 走对象，其余走 body。 */
import type { ApiRequestInputOf, ApiRouteKey, ApiResponseOf } from '@contracts';
import { contractOf } from '@contracts';

/** 按契约键发一次请求的错误：带状态码与路由键（界面显性报错用·禁静默·§11.5）·`detail`＝服务端信封里的额外读数（409 的现值指纹等）。 */
export class ApiError extends Error {
    public readonly status: number;

    public readonly routeKey: string;

    public readonly detail: Record<string, unknown>;

    public constructor(status: number, routeKey: string, message: string, detail: Record<string, unknown> = {}) {
        super(`${routeKey} → ${message}`);
        this.name = 'ApiError';
        this.status = status;
        this.routeKey = routeKey;
        this.detail = detail;
    }
}

function queryOf(input: Record<string, unknown>): string {
    const search = new URLSearchParams();
    for (const [name, value] of Object.entries(input)) {
        // 入参类型由契约推导（`z.coerce` 那类的入参可以是 `unknown`）：只有能安全拼进 query 的值才拼。
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            search.set(name, String(value));
        }
    }
    const text = search.toString();
    return text.length === 0 ? '' : `?${text}`;
}

/** 发一次请求并按契约返回类型化结果（GET 带 query·POST 带 body）。 */
export async function requestApi<K extends ApiRouteKey>(
    key: K,
    input?: ApiRequestInputOf<K>
): Promise<ApiResponseOf<K>> {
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
        const envelope: Record<string, unknown> =
            typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
        const message = 'error' in envelope ? String(envelope['error']) : text;
        throw new ApiError(response.status, row.key, message, envelope);
    }
    return parsed as ApiResponseOf<K>;
}
