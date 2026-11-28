/** dsh-novel-creator — 宿主半（ESM·旧 `插件/dsh-novel-creator/index.js` 的行为照搬·只换三处）。
 *  宿主侧只做一件事：**把这本书的平台服务（127.0.0.1:8766）随 dsh 启动自动拉起来**。
 *  启动时探端口 → 没人应答就在平台仓里 `node dist/server.mjs --project "<平台仓根>" --port 8766`，
 *  日志落项目 `tmp/可视化服务.log`；收摊挂在**宿主进程退出**（不是 cordis effect·见 `startService` 里的 A 条）：
 *  dsh 退出时带走自己拉起的子进程（不常驻）；子进程意外退出按 60 秒一次、最多补两次。
 *  换的三处：端口 8765→8766；拉起命令 Python 可视化服务→新平台出码件；探活路径 `/api/designs`（已判不迁）→`/api/health`。
 *  环境变量语义不变：关掉自动拉起 `DSH_PLOTFLOW_NO_AUTOSTART=1`；换项目目录 `DSH_PLOTFLOW_DIR`；换端口 `DSH_PLOTFLOW_PORT`；
 *  另加两个指路用的：平台仓目录 `DSH_PLOTFLOW_PLATFORM`（默认取本插件所在仓的 `dist/server.mjs`）、
 *  CSP `frame-ancestors` 覆盖 `DSH_PLOTFLOW_FRAME_ANCESTORS`（不给就用服务自己的默认）。
 *  浏览器半见 `./client.ts`：注册会话区标签「小说创作平台」（`conversation.view`）＋输入框上方待带入 dock（`conversation.input.dock`）。 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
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

/** 平台服务的项目根（登记件与平台账住的地方·数据件只从它读）：负责人 2026-11-29 定——
 *  `平台登记.json` 住在**平台仓自己的根**（`novel-platform/`），不再埋在创作内容目录里；
 *  书目录由登记里的书目段按绝对路径指（书在仓外也在仓内都行）。
 *  候选顺序：`DSH_PLOTFLOW_DIR`（显式指定·旧名不变）→ 本插件所在的平台仓根。
 *  认 `平台登记.json`（新平台的句柄唯一根来源·旧名 `项目.json` 也认·启动侧会自动改名）。 */
function projectDir(): string {
    const candidates = [process.env.DSH_PLOTFLOW_DIR, platformDir()].filter(
        (item): item is string => typeof item === 'string' && item !== ''
    );
    for (const dir of candidates) {
        try {
            if (fs.existsSync(path.join(dir, '平台登记.json')) || fs.existsSync(path.join(dir, '项目.json'))) {
                return dir;
            }
        } catch {
            /* 下一个候选 */
        }
    }
    return '';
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

/** 平台仓根＝有 `dist/server.mjs` 的那一个：环境变量 → 本插件所在仓往上两级 → 写死的默认。 */
function platformDir(): string {
    const hereRaw = hereDir();
    const here = hereRaw === '' ? '' : path.resolve(hereRaw, '..', '..');
    const candidates = [process.env.DSH_PLOTFLOW_PLATFORM, here, 'D:/Work/Git/novel-platform'].filter(
        (item): item is string => typeof item === 'string' && item !== ''
    );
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

/** 留痕：宿主的 `ctx.logger` 落不进 `dsh-web.log`（量过），所以宿主半每一步都往平台仓 `tmp/插件宿主半.log` 追一行——现场能查、不靠猜。 */
function breadcrumb(platform: string, text: string): void {
    try {
        const base = platform !== '' ? platform : process.cwd();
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
        breadcrumb(platformDir(), '宿主半抛了：' + message);
    }
}

function startService(ctx: CordisContext): void {
    breadcrumb(
        platformDir(),
        'apply 进来了（execPath=' + process.execPath + '·cwd=' + process.cwd() + '·hereDir=' + hereDir() + '）'
    );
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
    let child: ReturnType<typeof spawn> | null = null;
    let respawn = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    if (process.env.DSH_PLOTFLOW_NO_AUTOSTART === '1') {
        info('自动拉起平台服务已关（DSH_PLOTFLOW_NO_AUTOSTART=1）');
        return;
    }
    const dir = projectDir();
    if (dir === '') {
        warn(
            '找不到平台登记件（`平台登记.json`）——先跑 `node scripts/init-project.mts --platform-home`，或用 DSH_PLOTFLOW_DIR 指定登记件所在的目录，没自动起服务'
        );
        return;
    }
    const platform = platformDir();
    if (platform === '') {
        warn(
            '找不到新平台的出码件（`dist/server.mjs`），没自动起服务；先 `npm run build`，或用 DSH_PLOTFLOW_PLATFORM 指定平台仓目录'
        );
        return;
    }
    const port = Number(process.env.DSH_PLOTFLOW_PORT || defaultPort);
    const entry = path.join(platform, 'dist', 'server.mjs');
    const logFile = path.join(platform, 'tmp', '可视化服务.log');
    breadcrumb(platform, `apply 已跑（execPath=${process.execPath}·项目=${dir}·平台=${platform}·端口=${port}）`);

    const start = async (why: string): Promise<void> => {
        breadcrumb(platform, `start 进来了（因 ${why}）`);
        const alive = await portAlive(port);
        breadcrumb(platform, `探端口 ${port} → ${alive ? '有人应答' : '没人应答'}（因 ${why}）`);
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
        const args = [entry, '--project', dir, '--port', String(port)];
        const frameAncestors = process.env.DSH_PLOTFLOW_FRAME_ANCESTORS;
        if (typeof frameAncestors === 'string' && frameAncestors !== '') {
            args.push('--frame-ancestors', frameAncestors);
        }
        try {
            child = spawn(process.execPath, args, { cwd: platform, stdio: ['ignore', fd, fd], windowsHide: true });
        } catch (error) {
            warn('起服务失败：' + (error instanceof Error ? error.message : String(error)));
            breadcrumb(platform, `起服务失败：${error instanceof Error ? error.message : String(error)}`);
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
        breadcrumb(platform, `已拉起 pid=${child.pid}·因 ${why}`);
    };

    // A（负责人 2026-11-24）：**同步**探端口并拉起，不再挂 300 ms 定时器。
    // 为什么必须同步：宿主这一行的 `ctx.effect` 在 apply 之后 1 ms 内就被收掉（`tmp/插件宿主半.log` 实测：
    // `apply 已跑` 紧接一行就是 `effect 收掉了…child=无`），300 ms 定时器与 45 秒心跳都活不到点，
    // 服务从来没被自动拉起过——每次重启 dsh 都得手工起。
    breadcrumb(platform, 'apply 当场进 start（不再等 300 ms）');
    void start('自动拉起').catch((error: unknown) => {
        breadcrumb(
            platform,
            'start 抛了：' + (error instanceof Error ? (error.stack ?? error.message) : String(error))
        );
    });

    // 心跳：每 45 秒探一次。服务在别处被杀／自己重启／换了端口都靠这一句补回来（只看子进程退出看不见）。
    let heartbeatBeats = 0;
    const heartbeat = setInterval(() => {
        void (async () => {
            breadcrumb(platform, `心跳一跳（child=${child === null ? '无' : String(child.pid)}）`);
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
            breadcrumb(platform, `心跳：端口 ${port} 没人应答·补起 ${heartbeatBeats}/${maxHeartbeatSpawn}`);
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
                platform,
                'effect 收掉了（只留痕·不收子进程·收摊挂在进程退出）·child=' +
                    (child === null ? '无' : String(child.pid))
            );
        }, 'dsh-novel-creator: 平台服务定时器');
    } catch {
        /* 没有 effect 面就靠进程退出收 */
    }
}
