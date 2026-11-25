/** 页面取数＝只按契约表的键取端点，入参与返回类型两端同源（§十七 2·把 `pid` 写成 `paraId` 这类错当场编译期标红）。
 *  使用时机：面板取一片走 `store.load`（由契约决定要不要带 `chapter`·判 1）；直接写回走 `requestApi('POST /api/…', body)`；
 *            不在页面里手写 URL 与字段名。
 *  限制：错误一律抛 `ApiError`（带状态码与服务端信封文本·界面必显性报错·§11.5）；GET 的 query 走对象，其余走 body。 */
import type { ApiRequestInputOf, ApiRouteKey, ApiResponseOf } from '@contracts';
import { contractOf } from '@contracts';

/** 按契约键发一次请求的错误：带状态码与路由键（界面显性报错用·禁静默·§11.5）·`detail`＝服务端信封里的额外读数（409 的现值指纹等）。 */
export class ApiError extends Error {
    public readonly status: number;

    public readonly routeKey: string;

    public readonly detail: Record<string, unknown>;

    public constructor(status: number, routeKey: string, message: string, detail: Record<string, unknown> = {}) {
        // 屏上只演服务端原话（§5 第 14 条：界面不摆端点名这类实现字眼）；
        // 路由键留在 `routeKey` 属性上——控制台与网络面板里照旧查得到是哪一笔。
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.routeKey = routeKey;
        this.detail = detail;
    }
}

function queryOf(input: Record<string, unknown>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(input)) {
        // 入参类型由契约推导（`z.coerce` 那类的入参可以是 `unknown`）：只有能安全拼进 query 的值才拼。
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            out[name] = String(value);
        }
    }
    return out;
}

/** 按契约路由键取一次 GET（`store` 用·判 1）：键与 query 都由契约表来，编译期不做逐键入参校形——
 *  服务端按契约校（缺 `chapter` 回 400），`ci:arch` 再把端点行的 `scope` 与生成物里的 `properties.chapter` 对账。 */
export async function requestGetByRoute(key: ApiRouteKey, query: Record<string, string> = {}): Promise<unknown> {
    const row = contractOf(key);
    const search = new URLSearchParams();
    for (const [name, value] of Object.entries(query)) {
        search.set(name, value);
    }
    const text = search.toString();
    const url = text.length === 0 ? row.route : `${row.route}?${text}`;
    return sendRequest(url, 'GET', row.key);
}

/** 发一次请求并按契约返回类型化结果（GET 带 query·POST 带 body）。 */
export async function requestApi<K extends ApiRouteKey>(
    key: K,
    input?: ApiRequestInputOf<K>
): Promise<ApiResponseOf<K>> {
    const row = contractOf(key);
    let url: string = row.route;
    const method: 'GET' | 'POST' = row.method;
    let body: string | undefined;
    if (row.method === 'GET') {
        const search = new URLSearchParams(queryOf(input ?? {}));
        const text = search.toString();
        url = text.length === 0 ? row.route : `${row.route}?${text}`;
    } else {
        body = JSON.stringify(input ?? {});
    }
    return (await sendRequest(url, method, row.key, body)) as ApiResponseOf<K>;
}

/** 共用的一次往返：同源凭据、no-store 由服务端给，这里只把非 2xx 折成 `ApiError`。 */
async function sendRequest(url: string, method: 'GET' | 'POST', routeKey: string, body?: string): Promise<unknown> {
    const init: RequestInit = { method, credentials: 'same-origin' };
    if (body !== undefined) {
        init.headers = [['content-type', 'application/json']];
        init.body = body;
    }
    const response = await fetch(url, init);
    const text = await response.text();
    const parsed: unknown = text.length === 0 ? {} : JSON.parse(text);
    if (!response.ok) {
        const envelope: Record<string, unknown> =
            typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
        const message = 'error' in envelope ? String(envelope['error']) : text;
        throw new ApiError(response.status, routeKey, message, envelope);
    }
    return parsed;
}
