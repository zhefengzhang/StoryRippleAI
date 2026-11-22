/** 旧屏与新屏的像素对照尺（负责人 m10051 定：不靠肉眼判断，用脚本量）。
 *  跑法：`npm run ui:diff -- --old <url> --new <url> [--size 1440x900] [--tol 24] [--wait 2500] [--out tmp/uidiff]`
 *  做法：本机 Chrome 无头（独立临时 profile）走 CDP——`Page.navigate` → 等 `load` → 再等 `--wait` 毫秒（数据取回与渲染）
 *  → `Page.captureScreenshot` 按视口出 PNG。为什么不用 `--screenshot --virtual-time-budget`：两个平台都挂着事件流
 *  （SSE 长连接），虚拟时间永远结不了账，Chrome 会挂死（实测 25 秒不退出）。
 *  然后自己解 PNG（`scripts/png-codec.mts`·不引第三方库）→ 逐像素比（通道最大差 ≤ 容差算相同）
 *  → 出：总差异百分比、按 50px 横带的差异分布（差异最大的行段排前）、差异热图 PNG（旧图压暗·差异标红）。
 *  口径：这是布局对照量尺（只截图与比图·不改数据·只在 `tmp/uidiff/` 出图），最终验收仍归负责人真机。 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decodePng, encodePng, type Image } from './png-codec.mts';

const root = path.resolve(import.meta.dirname, '..');

interface Args {
    old: string;
    new: string;
    width: number;
    height: number;
    tol: number;
    wait: number;
    outDir: string;
    /** 取图前要跑的脚本（可多次 `--act`）：用来进子页面／开抽屉／展开目录这种状态态。 */
    acts: string[];
    /** 整屏差异百分比阈值（超过就退出码 1·当闸门用）。 */
    max: number;
    /** 只比一块区域（`x,y,w,h`）：子页面与右栏这种局部对照用·避免整屏百分比把局部差异洗淡。 */
    region: { x: number; y: number; w: number; h: number } | null;
    /** 几何对照的选择器（布局位置与大小比例·负责人 m11009 要求）。 */
    geo: string[];
}

/** 默认选择器表：壳层六块＋工作台＋右栏＋阅读页的关键块（两边同名才能比·对不上本身就是差异）。 */
const defaultGeo = [
    '.top',
    '#tabs',
    '#tools',
    '.brand',
    '.bkbtn',
    '.wrap',
    '#nav',
    '#stage',
    '#airail',
    '#status',
    '.winhead',
    '.chapstrip',
    '.cchip',
    '.dtbar',
    '.dseg',
    '#d-list',
    '.bitem',
    '.ar-h',
    '.ar-list',
    '.nitem',
    '.ar-ai',
    '.rd-bar',
    '.rd-toc',
    '.rd-page',
];

function parseArgs(argv: readonly string[]): Args {
    const get = (name: string, fallback: string): string => {
        const at = argv.indexOf(`--${name}`);
        return at >= 0 ? (argv[at + 1] ?? fallback) : fallback;
    };
    const size = get('size', '1440x900');
    const hit = /^(\d+)x(\d+)$/.exec(size);
    const args: Args = {
        old: get('old', ''),
        new: get('new', ''),
        width: hit?.[1] !== undefined ? Number(hit[1]) : 1440,
        height: hit?.[2] !== undefined ? Number(hit[2]) : 900,
        tol: Number(get('tol', '24')),
        wait: Number(get('wait', '2500')),
        outDir: path.join(root, get('out', 'tmp/uidiff')),
        acts: argv.reduce<string[]>(
            (acc, item, index) => (item === '--act' ? [...acc, argv[index + 1] ?? ''] : acc),
            []
        ),
        max: Number(get('max', '1')),
        region: (() => {
            const hitRegion = /^(\d+),(\d+),(\d+),(\d+)$/.exec(get('region', ''));
            return hitRegion === null
                ? null
                : {
                      x: Number(hitRegion[1]),
                      y: Number(hitRegion[2]),
                      w: Number(hitRegion[3]),
                      h: Number(hitRegion[4]),
                  };
        })(),
        geo: (get('geo', defaultGeo.join('|')) || '')
            .split('|')
            .map((item) => item.trim())
            .filter((item) => item !== ''),
    };
    // `--need` 列出这一态必须存在的元素：状态没打开就会报「个数不同」·不让 `--act` 空点一下静默过去。
    for (const extra of (get('need', '') || '').split('|')) {
        const sel = extra.trim();
        if (sel !== '') {
            args.geo.push(sel);
        }
    }
    if (args.old === '' || args.new === '') {
        throw new Error(
            '要 --old <url> 与 --new <url>（例：--old http://127.0.0.1:8765/studio?w=desk --new http://127.0.0.1:8766/desk）'
        );
    }
    return args;
}

function findChrome(): string {
    const candidates = [
        process.env.CHROME_BIN ?? '',
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    ].filter((item) => item !== '');
    for (const item of candidates) {
        if (existsSync(item)) {
            return item;
        }
    }
    throw new Error('找不到无头浏览器（Chrome/Edge），可设 CHROME_BIN 指向可执行文件');
}

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 等 Chrome 把调试端口写进 profile 下的 DevToolsActivePort（`--remote-debugging-port=0` 让系统挑端口）。 */
async function readDevToolsPort(profile: string): Promise<number> {
    for (let i = 0; i < 60; i += 1) {
        const file = path.join(profile, 'DevToolsActivePort');
        if (existsSync(file)) {
            const first = readFileSync(file, 'utf8').split('\n')[0] ?? '';
            const port = Number(first);
            if (port > 0) {
                return port;
            }
        }
        await delay(100);
    }
    throw new Error('等不到 DevToolsActivePort（Chrome 没起来？）');
}

interface CdpTarget {
    type?: string;
    webSocketDebuggerUrl?: string;
}

interface CdpMessage {
    id?: number;
    method?: string;
    params?: {
        text?: string;
        level?: string;
        source?: string;
        exceptionDetails?: {
            text?: string;
            exception?: { description?: string };
            stackTrace?: { callFrames?: { url?: string; lineNumber?: number; columnNumber?: number }[] };
        };
    };
    result?: { data?: string; result?: { value?: unknown } };
}

/** 页面运行报错采集（负责人 m11099：提交前要过 eslint 与页面报错检测）。
 *  只采集不修代码·也不拿它当「已修好」结论——它只把控制台里的异常与报错变成可查读数。 */
function collectErrors(msg: CdpMessage, into: string[]): void {
    if (msg.method === 'Runtime.exceptionThrown') {
        const detail = msg.params?.exceptionDetails;
        const frame = detail?.stackTrace?.callFrames?.[0];
        // 带上出错位置（文件:行:列）·不然只拿得到一句异常文本、定位不了。
        const where =
            frame?.url !== undefined
                ? ` @${frame.url.split('/').pop()}:${(frame.lineNumber ?? 0) + 1}:${(frame.columnNumber ?? 0) + 1}`
                : '';
        into.push(`未捕获异常：${detail?.exception?.description ?? detail?.text ?? '（无详情）'}${where}`);
        return;
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
        // consoleAPICalled 的 level 在 params.type 里·这里用宽一点的读法。
        const level = msg.params?.level ?? '';
        if (level === 'error' || level === 'warning' || level === 'assert') {
            into.push(`控制台 ${level}：${msg.params?.text ?? '（无文本）'}`);
        }
        return;
    }
    if (msg.method === 'Log.entryAdded') {
        const level = msg.params?.level ?? '';
        if (level === 'error' || level === 'warning') {
            into.push(`页面日志 ${level}：${msg.params?.text ?? '（无文本）'}`);
        }
    }
}

/** 用 CDP 截一张视口图（顺带取几何与页面报错读数）。 */
async function shoot(url: string, outPng: string, args: Args): Promise<{ geo: string | null; errors: string[] }> {
    const profile = mkdtempSync(path.join(os.tmpdir(), 'uidiff-profile-'));
    const proc = spawn(
        findChrome(),
        [
            '--headless=new',
            '--disable-gpu',
            '--hide-scrollbars',
            '--force-device-scale-factor=1',
            `--user-data-dir=${profile}`,
            `--window-size=${args.width},${args.height}`,
            '--remote-debugging-port=0',
            'about:blank',
        ],
        { stdio: 'ignore' }
    );
    try {
        const port = await readDevToolsPort(profile);
        const list: CdpTarget[] = [];
        for (let i = 0; i < 40; i += 1) {
            try {
                const res = await fetch(`http://127.0.0.1:${port}/json/list`);
                list.push(...((await res.json()) as CdpTarget[]));
                break;
            } catch {
                await delay(150);
            }
        }
        const target = list.find((item) => item.type === 'page' && item.webSocketDebuggerUrl !== undefined);
        if (target?.webSocketDebuggerUrl === undefined) {
            throw new Error('Chrome 没给出可调试的 page 目标');
        }
        const ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise<void>((resolve, reject) => {
            ws.addEventListener('open', () => resolve());
            ws.addEventListener('error', () => reject(new Error('CDP 连不上')));
        });
        let seq = 0;
        const pending = new Map<number, (msg: CdpMessage) => void>();
        const listeners = new Map<string, ((msg: CdpMessage) => void)[]>();
        const errors: string[] = [];
        ws.addEventListener('message', (event: MessageEvent) => {
            const msg = JSON.parse(String(event.data)) as CdpMessage;
            if (typeof msg.id === 'number') {
                pending.get(msg.id)?.(msg);
                pending.delete(msg.id);
            } else if (typeof msg.method === 'string') {
                collectErrors(msg, errors);
                for (const handler of listeners.get(msg.method) ?? []) {
                    handler(msg);
                }
            }
        });
        const send = (method: string, params: Record<string, unknown> = {}): Promise<CdpMessage> =>
            new Promise((resolve) => {
                seq += 1;
                pending.set(seq, resolve);
                ws.send(JSON.stringify({ id: seq, method, params }));
            });
        const waitEvent = (name: string): Promise<void> =>
            new Promise((resolve) => {
                listeners.set(name, [...(listeners.get(name) ?? []), () => resolve()]);
            });
        await send('Page.enable');
        await send('Runtime.enable');
        await send('Log.enable');
        await send('Emulation.setDeviceMetricsOverride', {
            width: args.width,
            height: args.height,
            deviceScaleFactor: 1,
            mobile: false,
        });
        const loaded = waitEvent('Page.loadEventFired');
        await send('Page.navigate', { url });
        await loaded;
        await delay(args.wait);
        // 状态态对照：先按 `--act` 把子页面／抽屉／展开态跑出来，再取图（两边同一串动作·不然比的是不同屏）。
        for (const act of args.acts) {
            await send('Runtime.evaluate', { expression: act, awaitPromise: true, returnByValue: true });
            await delay(400);
        }
        let geoJson: string | null = null;
        if (args.geo.length > 0) {
            const res = await send('Runtime.evaluate', { expression: geoScript(args.geo), returnByValue: true });
            const value = res.result?.result?.value;
            geoJson = typeof value === 'string' ? value : null;
        }
        const shot = await send('Page.captureScreenshot', {
            format: 'png',
            captureBeyondViewport: false,
            clip: { x: 0, y: 0, width: args.width, height: args.height, scale: 1 },
        });
        const base64 = shot.result?.data;
        if (base64 === undefined) {
            throw new Error(`截图失败：${url}`);
        }
        writeFileSync(outPng, Buffer.from(base64, 'base64'));
        ws.close();
        return { geo: geoJson, errors };
    } finally {
        proc.kill();
        // Windows 上 Chrome 进程退干净需要一点时间，直接删会 EPERM：给它重试窗口（删不掉也不影响对照结果）。
        await delay(400);
        try {
            rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
        } catch {
            // 临时 profile 没删掉只是占个临时目录·不影响这一轮对照。
        }
    }
}

/** 按区域裁一块（局部对照用）。 */
function crop(img: Image, x: number, y: number, w: number, h: number): Image {
    const out = Buffer.alloc(w * h * 4);
    for (let row = 0; row < h; row += 1) {
        for (let col = 0; col < w; col += 1) {
            const src = ((y + row) * img.width + (x + col)) * 4;
            const dst = (row * w + col) * 4;
            out[dst] = img.data[src] ?? 0;
            out[dst + 1] = img.data[src + 1] ?? 0;
            out[dst + 2] = img.data[src + 2] ?? 0;
            out[dst + 3] = 255;
        }
    }
    return { width: w, height: h, data: out };
}

/** 逐像素比：通道最大差 > 容差算不同；同时出横带分布与热图。 */
function compare(oldImg: Image, newImg: Image, tol: number, heatPath: string): number {
    const width = Math.max(oldImg.width, newImg.width);
    const height = Math.max(oldImg.height, newImg.height);
    if (oldImg.width !== newImg.width || oldImg.height !== newImg.height) {
        console.log(
            `注意：两张尺寸不同（旧 ${oldImg.width}x${oldImg.height}·新 ${newImg.width}x${newImg.height}）·按大的比·缺的按空白算`
        );
    }
    const heat = Buffer.alloc(width * height * 4);
    const bandRows = 50;
    const bandCols = 120;
    const diffInBand: number[] = [];
    const totalInBand: number[] = [];
    const diffInCol: number[] = [];
    const totalInCol: number[] = [];
    let diff = 0;
    for (let y = 0; y < height; y += 1) {
        const band = Math.floor(y / bandRows);
        diffInBand[band] = diffInBand[band] ?? 0;
        totalInBand[band] = totalInBand[band] ?? 0;
        for (let x = 0; x < width; x += 1) {
            const dst = (y * width + x) * 4;
            const readAt = (img: Image): number[] => {
                if (x >= img.width || y >= img.height) {
                    return [0, 0, 0];
                }
                const at = (y * img.width + x) * 4;
                return [img.data[at] ?? 0, img.data[at + 1] ?? 0, img.data[at + 2] ?? 0];
            };
            const a = readAt(oldImg);
            const b = readAt(newImg);
            const delta = Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!), Math.abs(a[2]! - b[2]!));
            totalInBand[band] = (totalInBand[band] ?? 0) + 1;
            const colBand = Math.floor(x / bandCols);
            totalInCol[colBand] = (totalInCol[colBand] ?? 0) + 1;
            if (delta > tol) {
                diff += 1;
                diffInBand[band] = (diffInBand[band] ?? 0) + 1;
                diffInCol[colBand] = (diffInCol[colBand] ?? 0) + 1;
                heat[dst] = 232;
                heat[dst + 1] = 58;
                heat[dst + 2] = 48;
                heat[dst + 3] = 255;
            } else {
                const dim = Math.round(((a[0]! + a[1]! + a[2]!) / 3) * 0.35);
                heat[dst] = dim;
                heat[dst + 1] = dim;
                heat[dst + 2] = dim;
                heat[dst + 3] = 255;
            }
        }
    }
    writeFileSync(heatPath, encodePng({ width, height, data: heat }));
    const total = width * height;
    console.log(
        `对照 ${width}x${height} · 容差 ${tol} · 差异 ${diff}/${total} = ${((diff / total) * 100).toFixed(2)}%`
    );
    const ranked = diffInBand
        .map((count, index) => ({ index, count, pct: ((count ?? 0) / (totalInBand[index] ?? 1)) * 100 }))
        .filter((row) => row.count > 0)
        .sort((x, y) => y.pct - x.pct)
        .slice(0, 12);
    console.log(`差异最集中的行段（每段 ${bandRows}px）：`);
    for (const row of ranked) {
        const bar = '#'.repeat(Math.min(40, Math.round(row.pct / 2.5)));
        console.log(
            `  行 ${String(row.index * bandRows).padStart(4)}-${String((row.index + 1) * bandRows - 1).padStart(4)} ${row.pct
                .toFixed(1)
                .padStart(5)}% ${bar}`
        );
    }
    const hot = ranked.filter((row) => row.pct > 1);
    console.log(
        `行段超 1% 的段数：${hot.length}${hot.length > 0 ? `（超的段：${hot.map((row) => `${row.index * bandRows}-${(row.index + 1) * bandRows - 1}`).join(' ')}）` : ''}`
    );
    console.log(`热图（旧图压暗·差异标红）：${heatPath}`);
    const cols = diffInCol
        .map((count, index) => ({ index, count: count ?? 0, pct: ((count ?? 0) / (totalInCol[index] ?? 1)) * 100 }))
        .filter((row) => row.count > 0)
        .sort((x, y) => y.pct - x.pct)
        .slice(0, 8);
    console.log(`差异最集中的竖段（每段 ${bandCols}px·左右位置在哪一块一看就知道）：`);
    for (const row of cols) {
        const bar = '#'.repeat(Math.min(40, Math.round(row.pct / 2.5)));
        console.log(
            `  列 ${String(row.index * bandCols).padStart(4)}-${String((row.index + 1) * bandCols - 1).padStart(4)} ${row.pct
                .toFixed(1)
                .padStart(5)}% ${bar}`
        );
    }
    return (diff / total) * 100;
}

/** 在页面里取每个选择器的盒子与字体／颜色（位置用视口坐标·整数）。 */
function geoScript(selectors: readonly string[]): string {
    return `(() => {
        const out = {};
        for (const sel of ${JSON.stringify(selectors)}) {
            out[sel] = Array.from(document.querySelectorAll(sel)).slice(0, 24).map((el) => {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, color: cs.color, bg: cs.backgroundColor };
            });
        }
        return JSON.stringify(out);
    })()`;
}

interface GeoBox {
    x: number;
    y: number;
    w: number;
    h: number;
    fs: string;
    color: string;
    bg: string;
}

type GeoMap = Record<string, GeoBox[]>;

/** 几何对照：同一个选择器在两边的个数、位置、宽高、字号、颜色逐项比·对不上就点名。 */
function compareGeo(oldJson: string | null, newJson: string | null, selectors: readonly string[]): number {
    if (oldJson === null || newJson === null) {
        console.log('几何对照：两边没取到几何数据（跳过）');
        return 0;
    }
    const a = JSON.parse(oldJson) as GeoMap;
    const b = JSON.parse(newJson) as GeoMap;
    let bad = 0;
    for (const sel of selectors) {
        const la = a[sel] ?? [];
        const lb = b[sel] ?? [];
        if (la.length === 0 && lb.length === 0) {
            console.log(`  - ${sel}：两边都没有这个元素（选择器不存在·这一项比不了）`);
            bad += 1;
            continue;
        }
        if (la.length !== lb.length) {
            console.log(`  ✗ ${sel}：个数不同 旧 ${la.length} / 新 ${lb.length}`);
            bad += 1;
            continue;
        }
        const n = Math.min(la.length, 6);
        for (let i = 0; i < n; i += 1) {
            const x = la[i]!;
            const y = lb[i]!;
            const dx = y.x - x.x;
            const dy = y.y - x.y;
            const dw = y.w - x.w;
            const dh = y.h - x.h;
            const wpct = x.w > 0 ? (Math.abs(dw) / x.w) * 100 : Math.abs(dw);
            if (Math.abs(dx) > 2 || Math.abs(dy) > 2 || wpct > 2 || x.fs !== y.fs || x.color !== y.color) {
                console.log(
                    `  ✗ ${sel}[${i}] 位移 ${dx},${dy} · 宽差 ${dw}px(${wpct.toFixed(1)}%) · 高差 ${dh}px · 字号 ${x.fs}/${y.fs} · 色 ${x.color}/${y.color}`
                );
                bad += 1;
            }
        }
    }
    console.log(`几何对照（位置与大小比例）：不符 ${bad} 处`);
    return bad;
}

/** 两边页面的控制台读数（新侧有报错＝不合格·旧侧只呈读数）。 */
function reportErrors(oldErrors: readonly string[], newErrors: readonly string[]): void {
    console.log(`页面运行报错：旧 ${oldErrors.length} 条 · 新 ${newErrors.length} 条`);
    const sides: readonly (readonly [string, readonly string[]])[] = [
        ['旧', oldErrors],
        ['新', newErrors],
    ];
    for (const [side, list] of sides) {
        for (const line of list.slice(0, 6)) {
            console.log(`  ${side} · ${line}`);
        }
    }
}

const args = parseArgs(process.argv.slice(2));
mkdirSync(args.outDir, { recursive: true });
const tag = `${args.width}x${args.height}`;
const oldPng = path.join(args.outDir, `old-${tag}.png`);
const newPng = path.join(args.outDir, `new-${tag}.png`);
const oldShoot = await shoot(args.old, oldPng, args);
const newShoot = await shoot(args.new, newPng, args);
const oldImgRaw = decodePng(oldPng);
const newImgRaw = decodePng(newPng);
const box = args.region ?? {
    x: 0,
    y: 0,
    w: Math.min(oldImgRaw.width, newImgRaw.width),
    h: Math.min(oldImgRaw.height, newImgRaw.height),
};
const pct = compare(
    crop(oldImgRaw, box.x, box.y, box.w, box.h),
    crop(newImgRaw, box.x, box.y, box.w, box.h),
    args.tol,
    path.join(args.outDir, `diff-${tag}.png`)
);
const geoBad = compareGeo(oldShoot.geo, newShoot.geo, args.geo);
reportErrors(oldShoot.errors, newShoot.errors);
if (pct > args.max || geoBad > 0 || newShoot.errors.length > 0) {
    console.log(
        `✗ 这一屏没对平：整屏差异 ${pct.toFixed(2)}%（阈值 ${args.max}%）·几何不符 ${geoBad} 处·新侧运行报错 ${newShoot.errors.length} 条（退出码 1 当闸门用）`
    );
    process.exitCode = 1;
}
