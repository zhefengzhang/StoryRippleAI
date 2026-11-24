/** 静态托管＝出码目录的唯一出口：ETag／304、页面与静态件一律 `no-store`、CSP `frame-ancestors`（§九·§十五 风险 3）。
 *  `no-store` 不只给页面（§4 R）：`no-cache` 是「每次回来验」，弱 etag（size-mtime）粒度不够——同一次改动里
 *  CSS 生效、JS 还是旧的。出码另有版本戳（`scripts/build.mts` 的 `buildStamp`），两道一起上。
 *  使用时机：`Router.dispatch()` 返回 false（不是契约表里的路径）后由 `server.ts` 调用。
 *  限制：只允许 `<出码目录>` 内**该给页面看的那几类**出去（越界＝404·出码目录里还躺着服务端产物·见 `servedFrom`）；
 *        不解释前端路由（多页壳·跳转由页面自己做）。 */
import type { ServerContext } from '@server/context';
import { compressedBody, wantsGzip } from '@server/http/gzipBody';
import { createReadStream, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';

/** 扩展名 → 媒体类型（写成行：`.js` 这样的键不是标识符，命名基线只管代码名字）。 */
const contentTypeRows: readonly { ext: string; type: string }[] = [
    { ext: '.html', type: 'text/html; charset=utf-8' },
    { ext: '.js', type: 'text/javascript; charset=utf-8' },
    { ext: '.mjs', type: 'text/javascript; charset=utf-8' },
    { ext: '.css', type: 'text/css; charset=utf-8' },
    { ext: '.json', type: 'application/json; charset=utf-8' },
    { ext: '.svg', type: 'image/svg+xml' },
    { ext: '.png', type: 'image/png' },
    { ext: '.jpg', type: 'image/jpeg' },
    { ext: '.webp', type: 'image/webp' },
    { ext: '.woff2', type: 'font/woff2' },
    { ext: '.map', type: 'application/json; charset=utf-8' },
];
const contentTypeByExt = new Map<string, string>(contentTypeRows.map((row) => [row.ext, row.type]));

function inside(candidate: string, base: string): boolean {
    const normalizedBase = base.toLowerCase().replace(/[\\/]+$/, '');
    return candidate.toLowerCase().startsWith(normalizedBase + path.sep);
}

/** 页面能用到的出口只有这几类：壳页 `index.html`、`app/**`（页面分包与样式）、`vendor/**`（契约包），
 *  且扩展名在这份名单里。出码目录里其余的（`server.mjs` 与它的 map、任何 `.json`／`.ts`／`.mts`／`.lock`／`.log`）
 *  虽在目录内也不给出口——`inside()` 只判越界，判不了「该不该给页面看」（§4 R）。 */
const servedDirs: readonly string[] = ['app', 'vendor'];
const servedExts: readonly string[] = ['.js', '.css', '.map', '.svg', '.png', '.jpg', '.webp', '.woff2'];

function servedFrom(relFromRoot: string): boolean {
    const parts = relFromRoot.replace(/\\/g, '/').split('/');
    if (parts.length === 1 && parts[0] === 'index.html') {
        return true;
    }
    if (parts.length < 2 || !servedDirs.includes(parts[0] ?? '')) {
        return false;
    }
    return servedExts.includes(path.extname(parts[parts.length - 1] ?? '').toLowerCase());
}

function notFound(res: ServerResponse, ctx: ServerContext, pathname: string): void {
    ctx.logger.warn('静态资源找不到', { path: pathname });
    res.statusCode = 404;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.end(`找不到：${pathname}`);
}

/** 按路径取出码目录里的文件；命中即写响应，未命中＝404（不回落 index.html·免得把拼错的路由当页面）。 */
/** 取文件尺寸与改动时间（不存在或不是文件＝null）。 */
function statOfFile(abs: string): { size: number; mtimeMs: number } | null {
    try {
        const st = statSync(abs);
        return st.isFile() ? { size: st.size, mtimeMs: st.mtimeMs } : null;
    } catch {
        return null;
    }
}

export async function serveStatic(
    htmlDirAbs: string,
    pathname: string,
    req: IncomingMessage,
    res: ServerResponse,
    ctx: ServerContext
): Promise<void> {
    const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let abs = path.resolve(htmlDirAbs, rel);
    if (!inside(abs, htmlDirAbs)) {
        notFound(res, ctx, pathname);
        return;
    }
    let stat = statOfFile(abs);
    // 不带扩展名的路径＝壳的路由（`/prose` 直达那一屏）：回壳页，由页面按路径选面板。
    if (stat === null && path.extname(rel) === '') {
        abs = path.resolve(htmlDirAbs, 'index.html');
        stat = statOfFile(abs);
    }
    if (stat === null) {
        notFound(res, ctx, pathname);
        return;
    }
    if (!servedFrom(path.relative(htmlDirAbs, abs))) {
        notFound(res, ctx, pathname);
        return;
    }
    const size = stat.size;
    const mtimeMs = stat.mtimeMs;
    const etag = `W/"${size.toString(16)}-${Math.round(mtimeMs).toString(16)}"`;
    if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { etag });
        res.end();
        return;
    }
    const ext = path.extname(abs).toLowerCase();
    res.statusCode = 200;
    res.setHeader('content-type', contentTypeByExt.get(ext) ?? 'application/octet-stream');
    res.setHeader('etag', etag);
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-security-policy', `frame-ancestors ${ctx.frameAncestors}`);
    res.setHeader('x-content-type-options', 'nosniff');
    // 文本类静态件（契约包／样式／页面）gzip 后再送：有界缓存·换 bundle 即换键（§十七 5）。
    if (wantsGzip(req.headers['accept-encoding'], ext, size)) {
        try {
            const packed = await compressedBody(abs, size, mtimeMs);
            if (packed !== null) {
                res.setHeader('content-encoding', 'gzip');
                res.setHeader('vary', 'accept-encoding');
                res.setHeader('content-length', packed.length);
                res.end(req.method === 'HEAD' ? undefined : packed);
                return;
            }
        } catch {
            // 压不了就退回原样送（不拿压缩失败报错）。
        }
    }
    res.setHeader('content-length', size);
    if (req.method === 'HEAD') {
        res.end();
        return;
    }
    createReadStream(abs).pipe(res);
}
