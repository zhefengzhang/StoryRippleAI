/** 响应写法收口：JSON 信封与错误信封只有这一种格式（§11.5 界面必显性报错·禁静默）。
 *  使用时机：路由、守卫、静态托管都调这里；测试与页面只需认这一种结构。
 *  限制：这里不做业务判断，只负责状态码＋序列化＋缓存头；留痕由调用方（路由/写回管道）负责。 */
import type { ErrorEnvelope } from '@contracts';
import type { ServerResponse } from 'node:http';

/** 错误信封（契约表 `errorEnvelopeSchema` 的形状）。 */
export function errorEnvelope(status: number, message: string): ErrorEnvelope {
    return { ok: false, error: message, status };
}

/** 写一个 JSON 响应（一律 `no-store`：数据件是工作现场，不留中间态）。 */
export function sendJson(res: ServerResponse, status: number, body: unknown): void {
    const text = JSON.stringify(body);
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-length', Buffer.byteLength(text));
    res.end(text);
}
