/** 内容指纹＝与旧 Python 基线同一把尺子：sha1 的 UTF-8 字节摘要取前 12 位（`platform_data.digest`／`text_digest`）。
 *  使用时机：验收条目锁实体指纹（写时锁·读时比·改字即作废）、写回守卫的 `rev`、资产索引行指纹。
 *  限制：纯 JS 实现（不用 `node:crypto`）——页面侧也要能算同一个指纹，环境无关（§五 铁律）；
 *        对象走 `canonicalJson`（键排序＋Python 风格分隔符），保证两把尺子对同一实体算出同一个值。 */

import { toContentHash, type ContentHash } from '@contracts';

const hexPairs: string[] = [];
for (let i = 0; i < 256; i++) {
    hexPairs.push(i.toString(16).padStart(2, '0'));
}

const words = new Uint32Array(80);

/** 四轮轮函数（SHA-1 标准分段）。拆出来只为把单函数复杂度压回闸门线内·热路径由 V8 内联。 */
function roundFunction(t: number, b: number, c: number, d: number): number {
    if (t < 20) {
        return (b & c) | (~b & d);
    }
    if (t < 40) {
        return b ^ c ^ d;
    }
    if (t < 60) {
        return (b & c) | (b & d) | (c & d);
    }
    return b ^ c ^ d;
}

/** 四段的常量表。 */
function roundConstant(t: number): number {
    if (t < 20) {
        return 0x5a827999;
    }
    if (t < 40) {
        return 0x6ed9eba1;
    }
    if (t < 60) {
        return 0x8f1bbcdc;
    }
    return 0xca62c1d6;
}

function sha1Bytes(bytes: Uint8Array): string {
    const bitLen = bytes.length * 8;
    const blocks = Math.floor((bytes.length + 8) / 64) + 1;
    const padded = new Uint8Array(blocks * 64);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    const tail = padded.length - 8;
    view.setUint32(tail, Math.floor(bitLen / 0x100000000));
    view.setUint32(tail + 4, bitLen >>> 0);

    let h0 = 0x67452301;
    let h1 = 0xefcdab89;
    let h2 = 0x98badcfe;
    let h3 = 0x10325476;
    let h4 = 0xc3d2e1f0;

    for (let chunk = 0; chunk < padded.length; chunk += 64) {
        for (let t = 0; t < 16; t++) {
            words[t] = view.getUint32(chunk + t * 4);
        }
        for (let t = 16; t < 80; t++) {
            const s = (words[t - 3] ?? 0) ^ (words[t - 8] ?? 0) ^ (words[t - 14] ?? 0) ^ (words[t - 16] ?? 0);
            words[t] = ((s << 1) | (s >>> 31)) >>> 0;
        }
        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        for (let t = 0; t < 80; t++) {
            const temp =
                (((a << 5) | (a >>> 27)) + roundFunction(t, b, c, d) + e + roundConstant(t) + (words[t] ?? 0)) >>> 0;
            e = d;
            d = c;
            c = ((b << 30) | (b >>> 2)) >>> 0;
            b = a;
            a = temp;
        }
        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
    }

    const out: string[] = [
        hexPairs[h0 >>> 24]!,
        hexPairs[(h0 >>> 16) & 0xff]!,
        hexPairs[(h0 >>> 8) & 0xff]!,
        hexPairs[h0 & 0xff]!,
    ];
    for (const h of [h1, h2, h3, h4]) {
        out.push(hexPairs[h >>> 24]!, hexPairs[(h >>> 16) & 0xff]!, hexPairs[(h >>> 8) & 0xff]!, hexPairs[h & 0xff]!);
    }
    return out.join('');
}

/** 文本指纹＝sha1 十六进制的前 12 位（与旧 `text_digest` 同一把尺）。 */
export function sha1Hex12(text: string): string {
    return sha1Bytes(new TextEncoder().encode(text)).slice(0, 12);
}

/** 与 `json.dumps(x, ensure_ascii=False, sort_keys=True)` 同形（键排序·分隔符 `", "`／`": "`）。 */
export function canonicalJson(value: unknown): string {
    if (value === null) {
        return 'null';
    }
    if (Array.isArray(value)) {
        const parts: string[] = [];
        for (const item of value) {
            parts.push(canonicalJson(item));
        }
        return '[' + parts.join(', ') + ']';
    }
    const type = typeof value;
    if (type === 'string') {
        return JSON.stringify(value);
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    if (type === 'object') {
        const source = value as Record<string, unknown>;
        const keys = Object.keys(source).sort();
        const parts: string[] = [];
        for (const key of keys) {
            parts.push(JSON.stringify(key) + ': ' + canonicalJson(source[key]));
        }
        return '{' + parts.join(', ') + '}';
    }
    return 'null';
}

/** 实体内容指纹（12 位·写回守卫与变更流共用一份算法）。出口处颁品牌（§8.3）。 */
export function digest(value: unknown): ContentHash {
    return toContentHash(sha1Hex12(typeof value === 'string' ? value : canonicalJson(value)))!;
}
