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
}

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
    };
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
    result?: { data?: string };
}

/** 用 CDP 截一张视口图。 */
async function shoot(url: string, outPng: string, args: Args): Promise<void> {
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
        const listeners = new Map<string, ((params: unknown) => void)[]>();
        ws.addEventListener('message', (event: MessageEvent) => {
            const msg = JSON.parse(String(event.data)) as CdpMessage;
            if (typeof msg.id === 'number') {
                pending.get(msg.id)?.(msg);
                pending.delete(msg.id);
            } else if (typeof msg.method === 'string') {
                for (const handler of listeners.get(msg.method) ?? []) {
                    handler(undefined);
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

const args = parseArgs(process.argv.slice(2));
mkdirSync(args.outDir, { recursive: true });
const tag = `${args.width}x${args.height}`;
const oldPng = path.join(args.outDir, `old-${tag}.png`);
const newPng = path.join(args.outDir, `new-${tag}.png`);
await shoot(args.old, oldPng, args);
await shoot(args.new, newPng, args);
const pct = compare(decodePng(oldPng), decodePng(newPng), args.tol, path.join(args.outDir, `diff-${tag}.png`));
if (pct > args.max) {
    console.log(`✗ 整屏差异 ${pct.toFixed(2)}% 超过阈值 ${args.max}%（这一屏没对平·退出码 1 当闸门用）`);
    process.exitCode = 1;
}
