/** 静态文本件的 gzip 压缩（带一道有界缓存·§十七 5）。
 *  为什么要有：页面一次要拉契约包（交付模式 410 KB）＋样式＋页面本体，本地回环也是真读真写；
 *  压完只走约四分之一（410 KB → 约 110 KB），首帧等待跟着降。
 *  使用时机：`serveStatic()` 里判断客户端接不接受 gzip。
 *  限制：只压文本类（`.js`／`.mjs`／`.css`／`.html`／`.json`／`.svg`），小于 1024 字节不压（压了反而大）；
 *        缓存键＝`绝对路径:字节:修改时刻`——换 bundle 即换键，不会端出旧压缩件；缓存按条数与字节双限（先到为准）。 */
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { BoundedLru } from '@runtime';

const gzipAsync = promisify(gzip);

const compressibleRows: readonly { ext: string }[] = [
    { ext: '.js' },
    { ext: '.mjs' },
    { ext: '.css' },
    { ext: '.html' },
    { ext: '.json' },
    { ext: '.svg' },
];
const compressibleExt = new Set(compressibleRows.map((row) => row.ext));
const minCompressBytes = 1024;
const cache = new BoundedLru<Buffer>({
    maxEntries: 24,
    maxBytes: 4 * 1024 * 1024,
    bytesOf: (buf: Buffer): number => buf.length,
});

/** 这一份值不值得压（客户端接受＋文本类＋够大）。 */
export function wantsGzip(acceptEncoding: string | undefined, ext: string, size: number): boolean {
    return (acceptEncoding ?? '').includes('gzip') && compressibleExt.has(ext) && size >= minCompressBytes;
}

/** 取这一份的压缩体（命中缓存直接给）；压了不划算就回 `null`（调用侧退回原样送）。 */
export async function compressedBody(abs: string, size: number, mtimeMs: number): Promise<Buffer | null> {
    const key = `${abs}:${size}:${Math.round(mtimeMs)}`;
    const hit = cache.get(key);
    if (hit !== undefined) {
        return hit;
    }
    const raw = await readFile(abs);
    const packed = await gzipAsync(raw, { level: 6 });
    if (packed.length >= raw.length) {
        return null;
    }
    cache.set(key, packed);
    return packed;
}

/** 体检读数：缓存里几份、占多少字节、命中／逐出多少（自检面呈的是读数·不是结论）。 */
export function gzipCacheStats(): {
    entries: number;
    bytes: number;
    hits: number;
    misses: number;
    evictions: number;
    maxEntries: number;
} {
    return { ...cache.stats(), maxEntries: 24 };
}
