/** 页面同源守卫＝写回与判定类端点的门（只接受页面本身提交·AI 会话不得冒充负责人·与旧基线同一口径）。
 *  使用时机：契约表里 `guard: 'pageOrigin'` 或 `'rev'` 的端点在派发前过这里。
 *  限制（判 3）：启动时算好的允许源名单是凭据·**不信 `Host` 头**（那是客户端写的·
 *        旧写法 `origin === 'http://' + host` 只要脚本带两个匹配的假头就能过）；
 *        协议从 socket 或 `x-forwarded-proto` 推·不写死 http；
 *        拒绝必留痕＋日志（禁静默·§九）。 */
import type { ServerContext } from '@server/context';
import { errorEnvelope, sendJson } from '@server/http/respond';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Socket } from 'node:net';

/** 页面用的协议：本机直连看 socket（`http` 的 socket 没有 `encrypted` 这个属性·按 TLS 套接字形状判），
 *  经反向代理看 `x-forwarded-proto`。 */
function pageScheme(req: IncomingMessage): 'http' | 'https' {
    const forwarded = req.headers['x-forwarded-proto'];
    if (typeof forwarded === 'string' && forwarded.split(',')[0]?.trim() === 'https') {
        return 'https';
    }
    const secure = (req.socket as Socket & { encrypted?: boolean }).encrypted === true;
    return secure ? 'https' : 'http';
}

/** 这一笔是不是页面同源提交（判 3·三段判）：
 *  ① `sec-fetch-site` 说这是跨站＝直接拒；
 *  ② 有 `Origin` 就要落在启动时算出的允许源名单里（协议也要对）；
 *  ③ 只有 `Referer` 时同样比对；两个都没有＝不带页面信号的脚本·一律拒。
 *  说明：`sec-fetch-site: same-origin` 只当旁证、不单独放行——脚本能随手写这个头·单独放行反而把门松了。 */
export function isPageOrigin(req: IncomingMessage, allowedOrigins: readonly string[]): boolean {
    const site = req.headers['sec-fetch-site'];
    if (typeof site === 'string' && site !== 'same-origin' && site !== 'none') {
        return false;
    }
    const scheme = pageScheme(req);
    if (
        !matchesOrigin(req.headers.origin, allowedOrigins, scheme) &&
        !matchesReferer(req.headers.referer, allowedOrigins, scheme)
    ) {
        return false;
    }
    return true;
}

/** `Origin` 头：有就要在名单里；没有（脚本）＝不算页面信号。 */
function matchesOrigin(value: string | undefined, allowedOrigins: readonly string[], scheme: string): boolean {
    if (typeof value !== 'string' || value === '') {
        return false;
    }
    return originInList(value, allowedOrigins, scheme);
}

/** `Referer` 头：只有它时同样比对（浏览器同源 POST 必带 `Origin`·只带 Referer 的是导航类请求）。 */
function matchesReferer(value: string | undefined, allowedOrigins: readonly string[], scheme: string): boolean {
    if (typeof value !== 'string' || value === '') {
        return false;
    }
    return originInList(value, allowedOrigins, scheme);
}

function originInList(value: string, allowedOrigins: readonly string[], scheme: string): boolean {
    try {
        const parsed = new URL(value);
        return parsed.protocol === `${scheme}:` && allowedOrigins.includes(parsed.origin);
    } catch {
        return false;
    }
}

/** 不是页面同源＝写 403 信封并返回 true（调用方据此结束派发）。 */
export function checkPageOrigin(req: IncomingMessage, res: ServerResponse, ctx: ServerContext): boolean {
    if (isPageOrigin(req, ctx.allowedOrigins)) {
        return false;
    }
    const fields = {
        path: req.url ?? '',
        origin: typeof req.headers.origin === 'string' ? req.headers.origin : '',
        secFetchSite: typeof req.headers['sec-fetch-site'] === 'string' ? req.headers['sec-fetch-site'] : '',
    };
    ctx.logger.warn('非页面同源提交被拒', fields);
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: `${req.method ?? 'GET'} ${(req.url ?? '').split('?')[0] ?? ''}`,
        ok: false,
        status: 403,
        error: '非页面同源',
        inputs: fields,
    });
    sendJson(
        res,
        403,
        errorEnvelope(403, '只接受页面同源提交（判定与状态只能由负责人在页面上改·不带页面信号的脚本一律拒）'),
        req.headers['accept-encoding']
    );
    return true;
}
