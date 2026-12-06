/** CDP 截图的核心件：起一次无头 Chrome、连续导航多屏、每屏等稳定后截一张图并取几何。
 *
 *  为什么抽成独立件：`scripts/ui-baseline.mts`（基线与对照）与将来其它「整批屏量一遍」的工具都要这一套，
 *  各抄一遍只会越抄越不一样。这里只做「拿图」，不比图、不落盘（落哪由调用方定）。
 *
 *  使用时机：`import { shootPlans } from './cdpShots.mts';`
 *  限制：只 Windows 实测（Chrome/Edge 路径写死）；截图前会注入一条禁动画的样式并在页面里等静止
 *  （资产屏是虚拟列表＋异步分页，不等就会拍到「长到一半」的一帧——实测抖动源）。
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const chromeCandidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];

export function findChrome(): string {
    for (const candidate of chromeCandidates) {
        if (existsSync(candidate)) {
            return candidate;
        }
    }
    throw new Error('找不到无头浏览器（Chrome/Edge），可设 CHROME_BIN 指向可执行文件');
}

export function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 等 Chrome 把调试端口写进 profile 下的 DevToolsActivePort。 */
async function readDevToolsPort(profile: string): Promise<number> {
    const file = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100; i += 1) {
        if (existsSync(file)) {
            const port = Number((readFileSync(file, 'utf8').split('\n')[0] ?? '').trim());
            if (Number.isInteger(port) && port > 0) {
                return port;
            }
        }
        await delay(100);
    }
    throw new Error('等不到 DevToolsActivePort（Chrome 没起来？）');
}

export interface CdpMessage {
    id?: number;
    method?: string;
    params?: Record<string, unknown>;
    result?: Record<string, unknown>;
}

export interface ShootPlanItem {
    readonly name: string;
    readonly url: string;
    readonly w: number;
    readonly h: number;
    /** 截图前要在页面里跑的一段动作脚本（可选）：用来采「点开抽屉／起批注框／触发跳转」这类
     *  交互态——光按 URL 截屏盖不到它们（负责人 2026-12-06 认可补这一条）。
     *  写法是一个可求值的表达式（如 `(() => { … })()`）·执行时机在 settle 之前、导航之后。
     *  注意：动作脚本不得写数据（基线要可重复）·也不得依赖类名字面量（M5-4 后类名是哈希·
     *  要按不换的 id／data-* 属性定位）。 */
    readonly action?: string | undefined;
}

export interface Shot {
    readonly name: string;
    readonly png: Buffer;
    readonly geo: string;
    readonly errors: readonly string[];
}

/** 取几何的脚本：每个选择器量一个矩形（找不到就记 `found:false`）。 */
export function geoScript(selectors: readonly string[]): string {
    return `JSON.stringify(${JSON.stringify(selectors)}.map((sel) => {
        const node = document.querySelector(sel);
        if (node === null) return { sel, found: false };
        const box = node.getBoundingClientRect();
        return { sel, found: true, x: Math.round(box.x), y: Math.round(box.y),
                 w: Math.round(box.width), h: Math.round(box.height) };
    }))`;
}

/** 截图前把页面「静下来」：禁动画／过渡、等网络空闲、等 DOM 指纹不变。
 *  为什么需要：资产屏是虚拟列表＋异步分页（滚到底自动 `loadMore`），刚 `load` 完那一瞬列表还在长；
 *  直接截图会拍到「长到一半」的一帧，同一屏两次拍出不同像素（实测自比自有 0.003%—0.13% 的抖动）。 */
/** 把本机态定到对照集的默认：右栏展开、曲线带收起（面与章由 url 定·不在这里改）。
 *  默认取的是存对照集时的那一态（`tmp/m5/act-e` 是在右栏展开下截的）·不是「收起更干净」那种偏好·
 *  定错方向就每一屏都差（实测把默认定成收起后·批注屏反而差 1.0%–1.6%）。需要收起栅的动作屏
 *  （`desk-railoff`）自己在动作里收·幂等。走真实钮而不是直接写 localStorage：两者的副作用不一样
 *  （点钮会走重画与观察器）。 */
export const resetStateScript = `(async () => {
    const wait = (ms) => new Promise((x) => setTimeout(x, ms));
    const railBtn = document.getElementById('ai-btn');
    if (railBtn !== null && document.body.dataset.rail !== 'on') {
        railBtn.click();
        await wait(600);
    }
    const curveBtn = document.getElementById('d-curve');
    if (curveBtn !== null && document.body.dataset.curve === 'on') {
        curveBtn.click();
        await wait(400);
    }
    return JSON.stringify({ rail: document.body.dataset.rail, curve: document.body.dataset.curve });
})()`;

export const settleScript = `(async () => {
    const style = document.createElement('style');
    style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';
    document.head.append(style);

    const inflight = () => (performance.getEntriesByType('resource') ?? []).filter((rec) => rec.responseEnd === 0).length;
    for (let i = 0; i < 40; i += 1) {
        await new Promise((r) => setTimeout(r, 150));
        if (inflight() === 0) break;
    }

    const snap = () => document.querySelectorAll('*').length + ':' + document.body.scrollHeight + ':' + document.body.innerHTML.length;
    let last = '';
    let stable = 0;
    for (let i = 0; i < 60; i += 1) {
        await new Promise((r) => setTimeout(r, 120));
        const now = snap();
        if (now === last) {
            stable += 1;
            if (stable >= 4) return 'stable';
        } else {
            stable = 0;
            last = now;
        }
    }
    return 'timeout';
})()`;

/** 一次会话里连续截多屏（浏览器只冷启一次）。 */
export async function shootPlans(
    plan: readonly ShootPlanItem[],
    options: { wait: number; geo: readonly string[] }
): Promise<Shot[]> {
    // profile 根目录要先建出来：`os.tmpdir()` 会被调用侧的 TMPDIR 指到仓内（如
    // `npm run ci:schemas` 那套 `TMPDIR=./tmp/citmp`），那一层不存在时 mkdtempSync 直接抛错·
    // 报的是 `Command failed: node scripts/ui-baseline.mts …`·看上去像像素回归其实是环境坑。
    const tmpRoot = path.join(os.tmpdir(), 'uicdp');
    mkdirSync(tmpRoot, { recursive: true });
    const profile = mkdtempSync(path.join(tmpRoot, 'profile-'));
    const proc = spawn(
        findChrome(),
        [
            '--headless=new',
            '--disable-gpu',
            '--hide-scrollbars',
            '--force-device-scale-factor=1',
            `--user-data-dir=${profile}`,
            '--remote-debugging-port=0',
            'about:blank',
        ],
        { stdio: 'ignore' }
    );
    const out: Shot[] = [];
    try {
        const port = await readDevToolsPort(profile);
        let target: { webSocketDebuggerUrl?: string } | undefined;
        for (let i = 0; i < 40 && target === undefined; i += 1) {
            try {
                const res = await fetch(`http://127.0.0.1:${port}/json/list`);
                const list = (await res.json()) as { type: string; webSocketDebuggerUrl?: string }[];
                target = list.find((item) => item.type === 'page' && item.webSocketDebuggerUrl !== undefined);
            } catch {
                await delay(150);
            }
        }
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
        let errors: string[] = [];
        ws.addEventListener('message', (event: MessageEvent) => {
            const msg = JSON.parse(String(event.data)) as CdpMessage;
            if (typeof msg.id === 'number') {
                pending.get(msg.id)?.(msg);
                pending.delete(msg.id);
                return;
            }
            if (typeof msg.method !== 'string') {
                return;
            }
            if (msg.method === 'Runtime.exceptionThrown') {
                errors.push(`页面异常：${JSON.stringify(msg.params ?? {}).slice(0, 200)}`);
            }
            if (msg.method === 'Log.entryAdded') {
                const level = String((msg.params as { level?: string } | undefined)?.level ?? '');
                if (level === 'error') {
                    const text = String((msg.params as { text?: string } | undefined)?.text ?? '');
                    errors.push(`页面日志 error：${text.slice(0, 200)}`);
                }
            }
            for (const handler of listeners.get(msg.method) ?? []) {
                handler(msg);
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
        await send('Network.enable');
        for (const item of plan) {
            errors = [];
            await send('Emulation.setDeviceMetricsOverride', {
                width: item.w,
                height: item.h,
                deviceScaleFactor: 1,
                mobile: false,
            });
            const loaded = waitEvent('Page.loadEventFired');
            await send('Page.navigate', { url: item.url });
            await loaded;
            await delay(options.wait);
            // 进页先把本机态定到基线默认：右栏开合、曲线带开关这类都存本机 localStorage·
            // 跑过任何开过栏的探针（或上一屏的动作自己开了栅）后续全变——不定住就会拿陈态当对照（实测差 8%）。
            // 需要开栅的动作屏（`desk-atpanel`／`desk-skillpanel`）自己在动作里开·这一道只定默认。
            await send('Runtime.evaluate', { expression: resetStateScript, awaitPromise: true, returnByValue: true });
            await delay(400);
            if (item.action !== undefined && item.action !== '') {
                // 先静下来再跑动作：否则动画与异步分页会把动作扑空（点不到要点的元素）。
                await send('Runtime.evaluate', { expression: settleScript, awaitPromise: true, returnByValue: true });
                await send('Runtime.evaluate', { expression: item.action, awaitPromise: true, returnByValue: true });
            }
            await send('Runtime.evaluate', { expression: settleScript, awaitPromise: true, returnByValue: true });
            const geoRes = await send('Runtime.evaluate', {
                expression: geoScript(options.geo),
                returnByValue: true,
            });
            const geoValue = (geoRes.result?.result as { value?: unknown } | undefined)?.value;
            const geo = typeof geoValue === 'string' ? geoValue : '[]';
            const shot = await send('Page.captureScreenshot', {
                format: 'png',
                captureBeyondViewport: false,
                clip: { x: 0, y: 0, width: item.w, height: item.h, scale: 1 },
            });
            const base64 = (shot.result as { data?: string } | undefined)?.data;
            if (base64 === undefined) {
                throw new Error(`截图失败：${item.url}`);
            }
            out.push({ name: item.name, png: Buffer.from(base64, 'base64'), geo, errors: [...errors] });
        }
        ws.close();
        return out;
    } finally {
        proc.kill();
        await delay(400);
        try {
            rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
        } catch {
            // 临时 profile 没删掉只是占个临时目录。
        }
    }
}
