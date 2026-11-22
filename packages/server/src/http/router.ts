/** 路由注册与派发＝只按契约表（`apiContract`）派发的唯一入口（§十七 2：登记了没实现＝启动即红）。
 *  使用时机：功能域在自己的 `register(router, ctx)` 里挂处理器；`server.ts` 收到请求调 `dispatch()`。
 *  限制：路由、方法、守卫、入参 schema 只从契约表读，这里不再写一份；
 *        出参不在运行期重复校（类型由契约表在编译期保证·省热路径），入参必校（不合契约＝400 并留痕）。 */
import type { ApiRouteKey, EndpointContract, GuardKind } from '@contracts';
import { apiRouteKeys, contractOf } from '@contracts';
import { DataFileMissingError } from '@runtime';
import { ClientRequestError } from '@server/http/errors';
import type { ServerContext } from '@server/context';
import { checkPageOrigin } from '@server/http/guards';
import { errorEnvelope, sendJson } from '@server/http/respond';
import type { IncomingMessage, ServerResponse } from 'node:http';

/** GET 处理器：入参＝已按契约校验的 query；返回对象即响应（同步异步皆可·自己接管响应时返回 `undefined`）。 */
export type GetHandler = (
    query: Record<string, string>,
    req: IncomingMessage,
    res: ServerResponse,
    ctx: ServerContext
) => unknown;

/** POST 处理器：入参＝已按契约校验的 body。 */
export type PostHandler = (
    body: Record<string, unknown>,
    req: IncomingMessage,
    res: ServerResponse,
    ctx: ServerContext
) => unknown;

interface HandlerPair {
    get?: GetHandler | undefined;
    post?: PostHandler | undefined;
}

/** 空处理器对（一次写全两个键·运行期不再新增属性·§十七 6）。 */
function emptyPair(): HandlerPair {
    return { get: undefined, post: undefined };
}

/** 派发层要不要先过页面同源守卫（`ownerSign` 的同源检查在处理器里按署名判·旧基线 `_post_api_notes_reply` 同口径）。 */
function needsPageOrigin(guard: GuardKind): boolean {
    return guard === 'pageOrigin' || guard === 'rev';
}

/** 路由表：键＝契约表的 `key`（`GET /api/health`），值＝该端点的处理器。 */
export class Router {
    private readonly _handlers = new Map<ApiRouteKey, HandlerPair>();

    private readonly _ctx: ServerContext;

    public constructor(ctx: ServerContext) {
        this._ctx = ctx;
    }

    /** 挂 GET 处理器（键必须先在契约表登记）。 */
    public get(key: ApiRouteKey, handler: GetHandler): void {
        this._pairOf(key).get = handler;
    }

    /** 挂 POST 处理器（键必须先在契约表登记）。 */
    public post(key: ApiRouteKey, handler: PostHandler): void {
        this._pairOf(key).post = handler;
    }

    /** 契约表登记了却没挂处理器＝启动即红（一个端点只有一个处理器）。 */
    public assertComplete(): void {
        const missing: string[] = [];
        for (const key of apiRouteKeys) {
            const row = contractOf(key);
            const pair = this._handlers.get(key);
            const wanted = row.method === 'GET' ? pair?.get : pair?.post;
            if (wanted === undefined) {
                missing.push(`${row.method} ${row.route}`);
            }
        }
        if (missing.length > 0) {
            throw new Error(`契约登记的端点缺处理器：${missing.join('、')}`);
        }
    }

    private _pairOf(key: ApiRouteKey): HandlerPair {
        const row = contractOf(key);
        const existing = this._handlers.get(key);
        if (existing !== undefined) {
            throw new Error(`${row.method} ${row.route} 重复注册（一个端点只有一个处理器）`);
        }
        const pair: HandlerPair = emptyPair();
        this._handlers.set(key, pair);
        return pair;
    }

    /** 派发一个请求；返回 false＝路径不在契约表里（交给静态托管）。 */
    public async dispatch(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
        const method = req.method ?? 'GET';
        const key = findKey(method, pathname);
        if (key === null) {
            return false;
        }
        const row = contractOf(key);
        const pair = this._handlers.get(key);
        const getHandler = pair?.get;
        const postHandler = pair?.post;
        if (needsPageOrigin(row.guard) && checkPageOrigin(req, res, this._ctx)) {
            return true;
        }
        if (getHandler !== undefined) {
            const query = parseQuery(req, row, res);
            if (query === null) {
                return true;
            }
            let out: unknown;
            try {
                out = await getHandler(query, req, res, this._ctx);
            } catch (error) {
                this._failDispatch(req, res, row, pathname, error);
                return true;
            }
            if (out !== undefined) {
                sendJson(res, 200, out, req.headers['accept-encoding']);
            }
            return true;
        }
        if (postHandler === undefined) {
            sendJson(
                res,
                500,
                errorEnvelope(500, `${row.method} ${row.route} 没挂处理器`),
                req.headers['accept-encoding']
            );
            return true;
        }
        let body: unknown;
        try {
            body = await readBody(req);
        } catch (error) {
            this._failDispatch(req, res, row, pathname, error);
            return true;
        }
        const parsed = row.req.safeParse(body);
        if (!parsed.success) {
            const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
            this._ctx.logger.warn('入参不合契约', { key: row.key, detail });
            sendJson(res, 400, errorEnvelope(400, `入参不合契约：${detail}`), req.headers['accept-encoding']);
            return true;
        }
        let outPost: unknown;
        try {
            outPost = await postHandler(parsed.data, req, res, this._ctx);
        } catch (error) {
            this._failDispatch(req, res, row, pathname, error);
            return true;
        }
        if (outPost !== undefined) {
            sendJson(res, 200, outPost, req.headers['accept-encoding']);
        }
        return true;
    }

    /** 处理器抛错的处置：按类型折状态码＋留痕＋回信封（D-13）。
     *  `try` 只包 `await`：发送、解析、静态头都不在里面——否则发送自身出错会被当成处理器失败，
     *  再发一次信封（一个响应写两遍）。 */
    private _failDispatch(
        req: IncomingMessage,
        res: ServerResponse,
        row: EndpointContract,
        pathname: string,
        error: unknown
    ): void {
        const message = error instanceof Error ? error.message : String(error);
        // 登记里的数据件不在盘上＝404（章号不存在这类「请求本身没问题、数据没有」）；
        // 处理器自报的客户端错误＝它给的状态码（400/409）；其余＝500。
        const status =
            error instanceof ClientRequestError ? error.status : error instanceof DataFileMissingError ? 404 : 500;
        const extra = error instanceof ClientRequestError ? (error.detail ?? {}) : {};
        this._ctx.logger.error('端点处理失败', { key: row.key, path: pathname, error: message });
        void this._ctx.journal.append({
            at: new Date().toISOString(),
            route: row.key,
            ok: false,
            status,
            error: message,
        });
        sendJson(res, status, { ...errorEnvelope(status, message), ...extra }, req.headers['accept-encoding']);
    }
}

function findKey(method: string, pathname: string): ApiRouteKey | null {
    const key = `${method} ${pathname}`;
    for (const candidate of apiRouteKeys) {
        if (candidate === key) {
            return candidate;
        }
    }
    return null;
}

function parseQuery(req: IncomingMessage, row: EndpointContract, res: ServerResponse): Record<string, string> | null {
    const index = (req.url ?? '').indexOf('?');
    const search = new URLSearchParams(index < 0 ? '' : (req.url ?? '').slice(index + 1));
    const flat: Record<string, string> = {};
    for (const [name, value] of search.entries()) {
        flat[name] = value;
    }
    const parsed = row.req.safeParse(flat);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        sendJson(res, 400, errorEnvelope(400, `查询参数不合契约：${detail}`), req.headers['accept-encoding']);
        return null;
    }
    const data = parsed.data as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(data)) {
        out[name] = String(value);
    }
    return out;
}

/** 请求体体积上限（判 7）：这是全库唯一「客户端说要多少内存就给多少」的一处——
 *  其余每处都上了 `BoundedLru`。最大的一件数据件是 74 KB·这里留两个数量级余量。 */
const maxBodyBytes = 8 * 1024 * 1024;

async function readBody(req: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    let received = 0;
    for await (const chunk of req) {
        const piece = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string);
        received += piece.length;
        if (received > maxBodyBytes) {
            req.destroy();
            throw new ClientRequestError(
                413,
                `请求体超过 ${Math.floor(maxBodyBytes / (1024 * 1024))} MB 上限（写回口不接这么大体·已断流）`
            );
        }
        chunks.push(piece);
    }
    const text = Buffer.concat(chunks).toString('utf8');
    if (text.length === 0) {
        return {};
    }
    return JSON.parse(text);
}
