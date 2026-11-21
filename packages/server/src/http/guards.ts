/** 页面同源守卫＝写回与判定类端点的门（只接受页面本身提交·AI 会话不得冒充负责人·与旧基线同一口径）。
 *  使用时机：契约表里 `guard: 'pageOrigin'` 或 `'rev'` 的端点在派发前过这里。
 *  限制：本地服务只走 http，同源判定按 `Origin` 对 `http://<host>`；无 `Origin` 时看 `Referer`；
 *        两个都没有＝不带页面信号的脚本（curl／会话里的请求）·一律拒（旧基线 `_from_page` 同口径：
 *        要看到页面信号才算·不然这道门只能拦住乱写的浏览器、拦不住本地脚本）；
 *        拒绝必留痕＋日志（禁静默·§九）。 */
import type { ServerContext } from '@server/context';
import { errorEnvelope, sendJson } from '@server/http/respond';
import type { IncomingMessage, ServerResponse } from 'node:http';

/** 这一笔是不是页面同源提交（要带页面信号：同源 `Origin` 或同源 `Referer`）。 */
export function isPageOrigin(req: IncomingMessage): boolean {
    const host = req.headers.host;
    if (typeof host !== 'string' || host.length === 0) {
        return false;
    }
    const sameOrigin = `http://${host}`;
    const origin = req.headers.origin;
    if (typeof origin === 'string') {
        return origin === sameOrigin;
    }
    const referer = req.headers.referer;
    if (typeof referer === 'string' && referer !== '') {
        try {
            return new URL(referer).origin === sameOrigin;
        } catch {
            return false;
        }
    }
    // 无 `Origin` 也无 `Referer`：浏览器同源 POST 必带 `Origin`，不带页面信号的只可能是脚本。
    return false;
}

/** 不是页面同源＝写 403 信封并返回 true（调用方据此结束派发）。 */
export function checkPageOrigin(req: IncomingMessage, res: ServerResponse, ctx: ServerContext): boolean {
    if (isPageOrigin(req)) {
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
