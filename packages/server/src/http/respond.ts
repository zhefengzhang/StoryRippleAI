/** 响应写法收口：JSON 信封与错误信封只有这一种格式（§11.5 界面必显性报错·禁静默）。
 *  使用时机：路由、守卫、静态托管都调这里；测试与页面只需认这一种结构。
 *  限制：这里不做业务判断，只负责状态码＋序列化＋缓存头；留痕由调用方（路由/写回管道）负责。 */
import type { ErrorEnvelope } from '@contracts';
import { gzip } from 'node:zlib';
import type { ServerResponse } from 'node:http';

const minGzipBytes = 1024;

/** 错误信封（契约表 `errorEnvelopeSchema` 的形状）。 */
export function errorEnvelope(status: number, message: string): ErrorEnvelope {
    return { ok: false, error: message, status };
}

/** 写一个 JSON 响应（一律 `no-store`：数据件是工作现场，不留中间态）。
 *  客户端接受 gzip 且载荷够大就先压：API 响应每次都变、不进缓存，故用 level 1 换低延迟（约 70 KB 量级约 1 毫秒）。
 *  压缩走异步（D-19）：写回与切片响应都跑在事件循环上，同步 `gzipSync` 会在大载荷上卡住同时 in-flight 的其他请求。
 *  调用侧把 `accept-encoding` 头递进来（不递就原样送）。
 *  **调完 `sendJson` 不得再碰 `res`**（不再改头、不再 write／end）：压缩走异步、在回调里才落笔，两边同时动一个响应就是竞争。
 *  回调开头判 `res.writableEnded` 只是防「已写完又被写」的堆叠，不是允许事后改写。
 *  现调用侧全部在 `sendJson` 后直接 return（`server.ts` 的 404／405、`router.ts` 各分支与 `_failDispatch`、`guards.ts` 的 `checkPageOrigin`）；
 *  SSE 处理器不走这一函数（自己 `writeHead`＋`res.write`）。 */
export function sendJson(res: ServerResponse, status: number, body: unknown, acceptEncoding?: string): void {
    const text = JSON.stringify(body);
    const size = Buffer.byteLength(text);
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    if ((acceptEncoding ?? '').includes('gzip') && size >= minGzipBytes) {
        gzip(text, { level: 1 }, (error, packed) => {
            if (res.writableEnded) {
                return;
            }
            if (error !== null || packed.length >= size) {
                res.setHeader('content-length', size);
                res.end(text);
                return;
            }
            res.setHeader('content-encoding', 'gzip');
            res.setHeader('vary', 'accept-encoding');
            res.setHeader('content-length', packed.length);
            res.end(packed);
        });
        return;
    }
    res.setHeader('content-length', size);
    res.end(text);
}
