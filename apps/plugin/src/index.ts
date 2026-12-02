/** dsh-novel-creator — 宿主半（ESM·旧 `插件/dsh-novel-creator/index.js` 的行为照搬·只换三处）。
 *  宿主侧只做一件事：**把这本书的平台服务（127.0.0.1:8766）随 dsh 启动自动拉起来**。
 *  启动时探端口 → 没人应答就 `node <出码目录>/dist/server.mjs --project <登记件住处> --port 8766`，
 *  日志落**登记件住处的** `tmp/可视化服务.log`；收摊挂在**宿主进程退出**（不是 cordis effect·见 `startService` 里的 A 条）：
 *  dsh 退出时带走自己拉起的子进程（不常驻）；子进程意外退出按 60 秒一次、最多补两次。
 *  两种装法都认（负责人 2026-12 定发布形态）：**开发态**＝本仓 `apps/plugin` link 给宿主（登记件在仓根·出码在仓 `dist/`）；
 *  **发布态**＝tgz 装进 profile（出码在包内 `platform/`·登记件与平台账在数据家 `~/.dsh/novel-platform/`·
 *  哪都没有登记件＝首启先跑包内 `init-home.mjs` 在数据家生成一份再起服务；安装目录会被升级抹掉·数据不往那放）。
 *  环境变量语义不变：关掉自动拉起 `DSH_PLOTFLOW_NO_AUTOSTART=1`；换登记件住处 `DSH_PLOTFLOW_DIR`；换端口 `DSH_PLOTFLOW_PORT`；
 *  换出码目录 `DSH_PLOTFLOW_PLATFORM`；CSP `frame-ancestors` 覆盖 `DSH_PLOTFLOW_FRAME_ANCESTORS`（不给就用服务自己的默认）。
 *  浏览器半见 `./client.ts`：只注册会话区标签「小说创作平台」（`conversation.view`）——划选批注那两条槽归独立插件 `dsh-session-comment`。 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** cordis 行上的插件标识。 */
export const name = 'dsh-novel-creator';

/** 宿主半不注入其他服务。 */
export const inject: never[] = [];

const defaultPort = 8766;
const probePath = '/api/health';
const watchMs = 60_000;
const maxRespawn = 2;
/** 心跳：每 45 秒探一次端口。只看自己拉起的子进程退出不够——服务在别处被杀／手动重启／端口被抢都看不见（就是「标签里未连上」那一类）。 */
const heartbeatMs = 45_000;
/** 心跳补起的上限（防着端口被人一直抢着时反复抢）·到数就只报不试。 */
const maxHeartbeatSpawn = 40;

/** 数据家（发布态·负责人 2026-12 定）：`<用户目录>/.dsh/novel-platform/`。
 *  登记件与平台账（`tmp/平台数据·事件·备份`）住这里——插件安装目录（node_modules）升级即被抹，数据不往那放。 */
function dataHomeDir(): string {
    try {
        return path.join(os.homedir(), '.dsh', 'novel-platform');
    } catch {
        return '';
    }
}

/** 这一格里有没有登记件（新平台的句柄唯一根来源·旧名 `项目.json` 也认·启动侧会自动改名）。 */
function hasRegistry(dir: string): boolean {
    if (dir === '') {
        return false;
    }
    try {
        return fs.existsSync(path.join(dir, '平台登记.json')) || fs.existsSync(path.join(dir, '项目.json'));
    } catch {
        return false;
    }
}

/** 本插件往上两级＝开发仓根（发布装进 node_modules 后那一级是 node_modules·没有登记件也没有出码件·候选链自然跳过）。 */
function devRepoRoot(): string {
    const hereRaw = hereDir();
    return hereRaw === '' ? '' : path.resolve(hereRaw, '..', '..');
}

/** 登记件住处：`DSH_PLOTFLOW_DIR`（显式指定·旧名不变）→ 开发仓根（link 开发态·行为照旧）→ 数据家 →
 *  哪都没有＝首启：回数据家并带 `needsInit`，宿主半先跑包内 `init-home.mjs` 生成登记件再起服务。
 *  （负责人 2026-11-29 定：登记件住平台仓自己的根；书目按绝对目录登记·书在仓外仓内都行。） */
function projectDir(): { dir: string; needsInit: boolean } {
    const env = process.env.DSH_PLOTFLOW_DIR;
    if (typeof env === 'string' && env !== '' && hasRegistry(env)) {
        return { dir: env, needsInit: false };
    }
    const devRoot = devRepoRoot();
    if (hasRegistry(devRoot)) {
        return { dir: devRoot, needsInit: false };
    }
    const home = dataHomeDir();
    if (hasRegistry(home)) {
        return { dir: home, needsInit: false };
    }
    return { dir: home, needsInit: home !== '' };
}

/** 这一份产物所在的目录。`import.meta.dirname` 不能直接信：宿主经自己的 Loader 载插件时给的 `import.meta` 未必带这个字段（旧那份宿主半根本没用过它），而 `path.resolve(undefined, …)` 一抛，这一行 cordis 就起不来。回落顺序＝`dirname` → `import.meta.url` → 空串。 */
function hereDir(): string {
    const fromMeta = (import.meta as ImportMeta & { dirname?: string }).dirname;
    if (typeof fromMeta === 'string' && fromMeta !== '') {
        return fromMeta;
    }
    try {
        return path.dirname(fileURLToPath(String(import.meta.url ?? '')));
    } catch {
        return '';
    }
}

/** 平台出码目录＝有 `dist/server.mjs` 的那一个：环境变量 → 发布包内 `platform/` → 开发仓根。
 *  写死的 `D:/Work/Git/novel-platform` 兜底已删：外部设备吃包内那一份，开发机吃仓根，其余走 `DSH_PLOTFLOW_PLATFORM`。 */
function platformDir(): string {
    const hereRaw = hereDir();
    const candidates = [
        process.env.DSH_PLOTFLOW_PLATFORM,
        hereRaw === '' ? '' : path.join(hereRaw, 'platform'),
        devRepoRoot(),
    ].filter((item): item is string => typeof item === 'string' && item !== '');
    for (const dir of candidates) {
        try {
            if (fs.existsSync(path.join(dir, 'dist', 'server.mjs'))) {
                return dir;
            }
        } catch {
            /* 下一个候选 */
        }
    }
    return '';
}

/** 模板目录（首启初始化把登记件的 `flowTemplate` 指这里·模板随包走不埋数据家）：包根 `templates/` → 开发仓根 `templates/`。 */
function templatesDir(): string {
    const hereRaw = hereDir();
    const candidates = [
        hereRaw === '' ? '' : path.join(hereRaw, 'templates'),
        hereRaw === '' ? '' : path.join(devRepoRoot(), 'templates'),
    ].filter((item): item is string => typeof item === 'string' && item !== '');
    for (const dir of candidates) {
        try {
            if (fs.existsSync(path.join(dir, '流程模板.json'))) {
                return dir;
            }
        } catch {
            /* 下一个候选 */
        }
    }
    return '';
}

/** 留痕：宿主的 `ctx.logger` 落不进 `dsh-web.log`（量过），所以宿主半每一步都往**登记件住处的** `tmp/插件宿主半.log` 追一行——现场能查、不靠猜（发布态＝数据家·安装目录会被升级抹掉不往那写）。 */
function breadcrumb(home: string, text: string): void {
    try {
        const base = home !== '' ? home : process.cwd();
        const dir = path.join(base, 'tmp');
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, '插件宿主半.log'), new Date().toISOString() + ' ' + text + '\n');
    } catch {
        /* 落不下就算了·不拦正事 */
    }
}

function portAlive(port: number, timeoutMs = 1500): Promise<boolean> {
    return new Promise((resolve) => {
        const request = http.get({ host: '127.0.0.1', port, path: probePath, timeout: timeoutMs }, (response) => {
            response.resume();
            resolve(true);
        });
        request.on('timeout', () => {
            request.destroy();
            resolve(false);
        });
        request.on('error', () => resolve(false));
    });
}

interface CordisContext {
    logger?: {
        info?(message: string, fields?: unknown): void;
        warn?(message: string, fields?: unknown): void;
    };
    effect?(cleanup: () => void, label: string): void;
}

/** 宿主半入口：这一段里任何一步抛出来都会带走这一行 cordis（连带浏览器半那一行也出不来·标签条里就没入口了），所以整段包住·只留痕不往外抛。 */
export function apply(ctx: CordisContext): void {
    try {
        startService(ctx);
    } catch (error) {
        const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
        try {
            console.warn('dsh-novel-creator: 宿主半抛了（标签与嵌页不受这一条影响）：' + message);
        } catch {
            /* 没 console 环境就算了 */
        }
        breadcrumb(projectDir().dir, '宿主半抛了：' + message);
    }
}

function startService(ctx: CordisContext): void {
    const info = (message: string): void => {
        try {
            ctx?.logger?.info?.('dsh-novel-creator: ' + message);
        } catch {
            /* 无 logger */
        }
    };
    const warn = (message: string): void => {
        try {
            ctx?.logger?.warn?.('dsh-novel-creator: ' + message);
        } catch {
            /* 无 logger */
        }
    };
    if (process.env.DSH_PLOTFLOW_NO_AUTOSTART === '1') {
        info('自动拉起平台服务已关（DSH_PLOTFLOW_NO_AUTOSTART=1）');
        return;
    }
    const platform = platformDir();
    const project = projectDir();
    const home = project.dir;
    if (home === '') {
        warn(
            '哪都没有平台登记件（`平台登记.json`），数据家也定不出来（拿不到用户目录）——用 DSH_PLOTFLOW_DIR 指定登记件所在的目录，没自动起服务'
        );
        return;
    }
    breadcrumb(
        home,
        'apply 进来了（execPath=' + process.execPath + '·cwd=' + process.cwd() + '·hereDir=' + hereDir() + '）'
    );
    let child: ReturnType<typeof spawn> | null = null;
    let respawn = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    if (platform === '') {
        warn(
            '找不到新平台的出码件（`dist/server.mjs`），没自动起服务；开发仓先 `npm run build`，或用 DSH_PLOTFLOW_PLATFORM 指定出码目录'
        );
        return;
    }
    // 首启（发布态）：哪都没有登记件 → 先跑包内 `init-home.mjs` 在数据家生成一份（书目从空开始·建书走页面「新建作品」）。
    if (project.needsInit) {
        const initEntry = path.join(platform, 'init-home.mjs');
        const templates = templatesDir();
        if (!fs.existsSync(initEntry) || templates === '') {
            warn(
                '哪都没有登记件，首启初始化也凑不齐（缺 `init-home.mjs` 或缺 `templates/流程模板.json`）——手工补一份：`node <init-home.mjs> --home <数据家> --templates <模板目录>`，或用 DSH_PLOTFLOW_DIR 指到已有登记件的目录，没自动起服务'
            );
            return;
        }
        breadcrumb(home, `首启：跑 init-home（--home ${home} --templates ${templates}）`);
        const init = spawnSync(process.execPath, [initEntry, '--home', home, '--templates', templates], {
            cwd: platform,
            windowsHide: true,
            encoding: 'utf8',
        });
        if (init.status !== 0) {
            let why = `退出码 ${String(init.status)}`;
            if (init.error !== undefined) {
                why = String(init.error);
            } else if (typeof init.stderr === 'string' && init.stderr.trim() !== '') {
                why = init.stderr.trim();
            }
            warn('首启初始化没成：' + why + '，没自动起服务');
            breadcrumb(home, 'init-home 没成：' + why);
            return;
        }
        info('首启：已在数据家生成平台登记件 ' + path.join(home, '平台登记.json'));
    }
    const port = Number(process.env.DSH_PLOTFLOW_PORT || defaultPort);
    const entry = path.join(platform, 'dist', 'server.mjs');
    const logFile = path.join(home, 'tmp', '可视化服务.log');
    breadcrumb(home, `apply 已跑（execPath=${process.execPath}·项目=${home}·平台=${platform}·端口=${port}）`);

    const start = async (why: string): Promise<void> => {
        breadcrumb(home, `start 进来了（因 ${why}）`);
        const alive = await portAlive(port);
        breadcrumb(home, `探端口 ${port} → ${alive ? '有人应答' : '没人应答'}（因 ${why}）`);
        if (alive) {
            info(`端口 ${port} 已有人应答（别处起过），不重复拉起`);
            return;
        }
        let fd: number | 'ignore' = 'ignore';
        try {
            fd = fs.openSync(logFile, 'a');
        } catch {
            /* 落 ignore */
        }
        const args = [entry, '--project', home, '--port', String(port)];
        const frameAncestors = process.env.DSH_PLOTFLOW_FRAME_ANCESTORS;
        if (typeof frameAncestors === 'string' && frameAncestors !== '') {
            args.push('--frame-ancestors', frameAncestors);
        }
        try {
            child = spawn(process.execPath, args, { cwd: platform, stdio: ['ignore', fd, fd], windowsHide: true });
        } catch (error) {
            warn('起服务失败：' + (error instanceof Error ? error.message : String(error)));
            breadcrumb(home, `起服务失败：${error instanceof Error ? error.message : String(error)}`);
            return;
        }
        child.on('error', (error: Error) => warn('平台服务进程出错：' + (error?.message ?? error)));
        child.on('exit', (code) => {
            info(`平台服务退出（code=${code}·因 ${why}）`);
            child = null;
            if (why === '自动拉起' && respawn < maxRespawn) {
                respawn += 1;
                timers.push(setTimeout(() => void start('自动补起 ' + respawn + '/' + maxRespawn), watchMs));
            }
        });
        info(`已自动拉起平台服务 pid=${child.pid}·http://127.0.0.1:${port}/desk（日志 ${logFile}）`);
        breadcrumb(home, `已拉起 pid=${child.pid}·因 ${why}`);
    };

    // A（负责人 2026-11-24）：**同步**探端口并拉起，不再挂 300 ms 定时器。
    // 为什么必须同步：宿主这一行的 `ctx.effect` 在 apply 之后 1 ms 内就被收掉（`tmp/插件宿主半.log` 实测：
    // `apply 已跑` 紧接一行就是 `effect 收掉了…child=无`），300 ms 定时器与 45 秒心跳都活不到点，
    // 服务从来没被自动拉起过——每次重启 dsh 都得手工起。
    breadcrumb(home, 'apply 当场进 start（不再等 300 ms）');
    void start('自动拉起').catch((error: unknown) => {
        breadcrumb(home, 'start 抛了：' + (error instanceof Error ? (error.stack ?? error.message) : String(error)));
    });

    // 心跳：每 45 秒探一次。服务在别处被杀／自己重启／换了端口都靠这一句补回来（只看子进程退出看不见）。
    let heartbeatBeats = 0;
    const heartbeat = setInterval(() => {
        void (async () => {
            breadcrumb(home, `心跳一跳（child=${child === null ? '无' : String(child.pid)}）`);
            if (child !== null) {
                return;
            }
            if (await portAlive(port)) {
                return;
            }
            if (heartbeatBeats >= maxHeartbeatSpawn) {
                return;
            }
            heartbeatBeats += 1;
            breadcrumb(home, `心跳：端口 ${port} 没人应答·补起 ${heartbeatBeats}/${maxHeartbeatSpawn}`);
            await start('心跳补起 ' + heartbeatBeats + '/' + maxHeartbeatSpawn);
        })();
    }, heartbeatMs);

    // 收摊挂到**进程退出**，不挂 cordis `ctx.effect`：effect 在 apply 后 1 ms 就被收（上面那条实测），
    // 挂在它上面＝「刚起来就把刚拉起的进程掐死」。服务仍不常驻——dsh 退出时这一行照样带走自己拉的那一个。
    const stop = (): void => {
        try {
            clearInterval(heartbeat);
        } catch {
            /* 已停 */
        }
        for (const timer of timers) {
            try {
                clearTimeout(timer);
            } catch {
                /* 已清 */
            }
        }
        try {
            child?.kill();
        } catch {
            /* 已退 */
        }
    };
    process.once('exit', stop);
    // 不抢 SIGINT／SIGTERM：那是宿主自己的退出路径（插件里挂信号会拦住它默认的收尾）。
    try {
        // effect 只留一行痕：这里不清心跳、不杀子进程（清了就把刚起的服务掐死·也丢了「服务在别处被杀就补回来」那条心跳）。
        ctx?.effect?.(() => {
            breadcrumb(
                home,
                'effect 收掉了（只留痕·不收子进程·收摊挂在进程退出）·child=' +
                    (child === null ? '无' : String(child.pid))
            );
        }, 'dsh-novel-creator: 平台服务定时器');
    } catch {
        /* 没有 effect 面就靠进程退出收 */
    }
}
