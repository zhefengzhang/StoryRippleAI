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

/** 与 `json.dumps(x, ensure_ascii=False, sort_keys=True)` 同形（键按码点排序·分隔符 `", "`／`": "`·
 *  值为 `undefined` 的键跳过·数字按 Python `repr` 写法）。
 *  三处分叉都是现场难查的那种：两侧指纹不一致只会表现为「每笔写回都 409」·所以宁可在这一处一次改齐。
 *  一处已知不对齐（也改不了）：`1.0`、`1e16` 这类**整值的浮点**在 `JSON.parse` 那一步就和 `1` 合成同一个
 *  Number·信息已丢·只能渲染成 `1`；Python 侧会写 `1.0`／`1e+16`。以这一把尺为准的闸门在数据侧：
 *  登记件里不许出现浮点字面量（`npm run audit:data` 报）。孤立代理对（截断的 emoji）不做同尺——
 *  那种件本身不是合法 UTF-8·炸在 `JSON.parse`（数据件损坏）比炸在指纹分叉好查。 */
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
    if (typeof value === 'number') {
        return pyNumber(value);
    }
    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }
    if (type === 'object') {
        const source = value as Record<string, unknown>;
        const keys: string[] = [];
        for (const key of Object.keys(source)) {
            // zod 的 `z.object` 会把缺省字段显式写成 `undefined`·Python 侧那份数据里根本没这个键。
            if (source[key] !== undefined) {
                keys.push(key);
            }
        }
        keys.sort(compareKeysByCodePoint);
        const parts: string[] = [];
        for (const key of keys) {
            parts.push(JSON.stringify(key) + ': ' + canonicalJson(source[key]));
        }
        return '{' + parts.join(', ') + '}';
    }
    return 'null';
}

/** Python `repr` 的数字写法：整数原样；非整数按 Python 的选形规则（指数 < -4 或 >= 16 走科字计数·
 *  指数补足两位：`1e-05`、`1.5e-07`、`1e+21`·不是 JS 的 `0.00001`、`1.5e-7`）；`-0` 回 `-0.0`。
 *  说明：JSON 里的 `1.0` 与 `1` 在 JS 侧都是整数 1、分不出来（`1e16` 这类也一样）——
 *  所以登记件里禁浮点（`npm run audit:data` 会拦·判 4 的两手：这一处尽量同尺＋闸门不让它出现）。 */
function pyNumber(value: number): string {
    if (Object.is(value, -0)) {
        return '-0.0';
    }
    if (Number.isInteger(value)) {
        return String(value);
    }
    const scientific = value.toExponential();
    const parts = scientific.split('e');
    const powerText = parts[1] ?? '0';
    const power = Number(powerText);
    if (power < -4 || power >= 16) {
        const negative = powerText.startsWith('-');
        const digits = (negative ? powerText.slice(1) : powerText).padStart(2, '0');
        return `${parts[0]}e${negative ? '-' : '+'}${digits}`;
    }
    return String(value);
}

/** 按码点逐点比（Python `sort_keys` 就是码点序）；JS 默认按 UTF-16 码元比·遇到屏外字符（带代理对）会排不一样。
 *  不拆数组·直接按索引走·这是热路径（每段每拍都要算指纹）。 */
function compareKeysByCodePoint(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    let ia = 0;
    let ib = 0;
    while (ia < a.length && ib < b.length) {
        const ca = a.codePointAt(ia) ?? 0;
        const cb = b.codePointAt(ib) ?? 0;
        if (ca !== cb) {
            return ca < cb ? -1 : 1;
        }
        ia += ca > 0xffff ? 2 : 1;
        ib += cb > 0xffff ? 2 : 1;
    }
    return a.length - ia - (b.length - ib);
}

/** 实体内容指纹（12 位·写回守卫与变更流共用一份算法）。出口处颁品牌（§8.3）。 */
export function digest(value: unknown): ContentHash {
    const text = sha1Hex12(typeof value === 'string' ? value : canonicalJson(value));
    const branded = toContentHash(text);
    if (branded === null) {
        // 不该发生：`sha1Hex12` 固定回 12 位小写十六进制。真回 null＝算法或正则被改坏，
        // 抛错比拿 `!` 静默之接更安全（D-25·指纹分叉的表现是「每笔写回都 409」）。
        throw new Error(`指纹不合形状：${text}`);
    }
    return branded;
}
