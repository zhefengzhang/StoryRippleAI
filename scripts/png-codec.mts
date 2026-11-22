/** 最小 PNG 编解码（不引第三方库）：给像素对照尺用（`ui-pixel-diff.mts`）。
 *  只支持 8 位非隔行的 RGBA/RGB/灰度（Chrome 无头截图就是这一类）；解码按五类滤波逐行反算。 */
import { readFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';

export interface Image {
    width: number;
    height: number;
    /** RGBA·行主序。 */
    data: Buffer;
}

export function decodePng(absPath: string): Image {
    const buf = readFileSync(absPath);
    if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
        throw new Error(`不是 PNG：${absPath}`);
    }
    let at = 8;
    let width = 0;
    let height = 0;
    let depth = 0;
    let color = 0;
    let interlace = 0;
    const idat: Buffer[] = [];
    while (at + 8 <= buf.length) {
        const len = buf.readUInt32BE(at);
        const type = buf.subarray(at + 4, at + 8).toString('ascii');
        const body = buf.subarray(at + 8, at + 8 + len);
        if (type === 'IHDR') {
            width = body.readUInt32BE(0);
            height = body.readUInt32BE(4);
            depth = body[8] ?? 8;
            color = body[9] ?? 6;
            interlace = body[12] ?? 0;
        } else if (type === 'IDAT') {
            idat.push(Buffer.from(body));
        } else if (type === 'IEND') {
            break;
        }
        at += 8 + len + 4;
    }
    if (depth !== 8 || interlace !== 0) {
        throw new Error(`只支持 8 位非隔行 PNG（实为 depth=${depth} interlace=${interlace}）`);
    }
    const channels = color === 6 ? 4 : color === 2 ? 3 : color === 0 ? 1 : color === 4 ? 2 : 0;
    if (channels === 0) {
        throw new Error(`不支持的颜色类型 ${color}`);
    }
    const raw = inflateSync(Buffer.concat(idat));
    const stride = width * channels;
    const out = Buffer.alloc(width * height * 4);
    const prev = Buffer.alloc(stride);
    const line = Buffer.alloc(stride);
    let pos = 0;
    const paeth = (a: number, b: number, c: number): number => {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    };
    for (let y = 0; y < height; y += 1) {
        const filter = raw[pos] ?? 0;
        pos += 1;
        raw.copy(line, 0, pos, pos + stride);
        pos += stride;
        for (let x = 0; x < stride; x += 1) {
            const a = x >= channels ? (line[x - channels] ?? 0) : 0;
            const b = prev[x] ?? 0;
            const c = x >= channels ? (prev[x - channels] ?? 0) : 0;
            const v = line[x] ?? 0;
            let value = v;
            if (filter === 1) {
                value = v + a;
            } else if (filter === 2) {
                value = v + b;
            } else if (filter === 3) {
                value = v + ((a + b) >> 1);
            } else if (filter === 4) {
                value = v + paeth(a, b, c);
            }
            line[x] = value & 0xff;
        }
        line.copy(prev);
        for (let x = 0; x < width; x += 1) {
            const src = x * channels;
            const dst = (y * width + x) * 4;
            if (channels >= 3) {
                out[dst] = line[src] ?? 0;
                out[dst + 1] = line[src + 1] ?? 0;
                out[dst + 2] = line[src + 2] ?? 0;
                out[dst + 3] = channels === 4 ? (line[src + 3] ?? 255) : 255;
            } else {
                const g = line[src] ?? 0;
                const alpha = channels === 2 ? (line[src + 1] ?? 255) : 255;
                out[dst] = g;
                out[dst + 1] = g;
                out[dst + 2] = g;
                out[dst + 3] = alpha;
            }
        }
    }
    return { width, height, data: out };
}

const crcTable: number[] = [];
for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
    let c = 0xffffffff;
    for (const byte of buf) {
        c = (crcTable[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Buffer): Buffer {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), body])), 0);
    return Buffer.concat([head, body, crc]);
}

export function encodePng(image: Image): Buffer {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(image.width, 0);
    ihdr.writeUInt32BE(image.height, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    const stride = image.width * 4;
    const raw = Buffer.alloc((stride + 1) * image.height);
    for (let y = 0; y < image.height; y += 1) {
        raw[y * (stride + 1)] = 0;
        image.data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
    }
    return Buffer.concat([
        Buffer.from('89504e470d0a1a0a', 'hex'),
        chunk('IHDR', ihdr),
        chunk('IDAT', deflateSync(raw, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}
