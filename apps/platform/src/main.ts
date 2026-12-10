/** 平台启动壳：解析命令行 → 开项目句柄 → 起服务端（§8.5·`--project` 是唯一的根来源）。
 *  使用时机：`node apps/platform/src/main.ts --project D:\\Work\\Git\\novel-platform`（开发期直跑）或 `node dist/server.mjs`（出码后）。
 *  登记件住在平台仓自己的根（负责人 2026-11-29 定）：`--project` 就指平台仓根，书目录由登记里的书目段按绝对路径指。
 *  限制：命令行只认 `--project`／`--port`／`--host`／`--ui-dist`；缺 `--project`＝打印用法并退出码 2（不猜根）。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { openProject, ProjectHandleError } from '@runtime';
import { startServer } from '@server';

const defaultPort = 8766;
const defaultHost = '127.0.0.1';
/** 页面默认能让谁嵌（CSP `frame-ancestors`）：会话侧插件把平台页嵌进 DSH 宿主页的标签里，
 *  而服务只绑回环，所以默认放到本机各端口（宿主 web 界面跑在哪个端口不固定）；写回仍按判 3 的同源守卫（嵌进来也发不了）。
 *  要收紧或放开到别的源：`--frame-ancestors "'self' http://127.0.0.1:5173"`。 */
const defaultFrameAncestors = "'self' http://127.0.0.1:* http://localhost:*";

function flagValue(name: string): string | null {
    const argv = process.argv.slice(2);
    const index = argv.indexOf(name);
    if (index >= 0) {
        return argv[index + 1] ?? null;
    }
    const inline = argv.find((item) => item.startsWith(`${name}=`));
    return inline === undefined ? null : inline.slice(name.length + 1);
}

function usage(): string {
    return [
        '用法：node apps/platform/src/main.ts --project <平台仓根> [--port 8766] [--host 127.0.0.1] [--ui-dist <出码目录>] [--frame-ancestors <能让谁嵌>]',
        '  <平台仓根> 里必须有 `平台登记.json`（登记件住在平台仓自己的根·负责人 2026-11-29 定；缺＝先跑 `node scripts/init-project.mts --platform-home` 生成；旧名 `项目.json` 会自动改名——那名字现在只指每本书自己的自述件）。',
        '  要写的书登记在这一份的书目段里（`dir` 给绝对目录·书可以在仓外）。',
    ].join('\n');
}

/** 版本号只有一个来源＝那份 name 为 `novel-platform` 的 `package.json`：开发仓根、出码后从 `dist/` 跑、
 *  发布包里的 `platform/package.json`（三处都回得到）·只按 name 认·不拿发布 manifest（name＝装载名）与别的 package.json 凑数。 */
function readPlatformVersion(): string {
    const candidates = [
        path.resolve(import.meta.dirname, '..', '..', 'package.json'),
        // 发布包：`platform/dist/server.mjs` 往上两级就是 `platform/`（那里放最小 package.json）。
        path.resolve(import.meta.dirname, '..', 'package.json'),
        path.resolve(process.cwd(), 'package.json'),
    ];
    for (const file of candidates) {
        if (!existsSync(file)) {
            continue;
        }
        const parsed = JSON.parse(readFileSync(file, 'utf8')) as { version?: string; name?: string };
        if (parsed.name === 'novel-platform' && typeof parsed.version === 'string') {
            return parsed.version;
        }
    }
    return '未标注';
}

/** 出码目录＝含 `index.html` 的那一个：开发期直跑（`apps/platform/src`）与出码后（`dist/`）都指得到，不靠猜层数。 */
function findUiDist(explicit: string | null): string {
    const candidates = explicit === null ? [] : [path.resolve(explicit)];
    candidates.push(import.meta.dirname, path.resolve(import.meta.dirname, '..', '..', 'dist'));
    for (const candidate of candidates) {
        if (existsSync(path.join(candidate, 'index.html'))) {
            return candidate;
        }
    }
    throw new Error(`找不到出码目录（没有 index.html）：试过的路径 ${candidates.join('、')}`);
}

/** 平台仓根＝`package.json` 里 name 为 `novel-platform` 的那个目录：契约表里的 `handler` 是仓内相对路径，现场核对要拿它。 */
function findPlatformRoot(): string {
    const candidates = [path.resolve(import.meta.dirname, '..', '..'), process.cwd()];
    for (const dir of candidates) {
        const file = path.join(dir, 'package.json');
        if (!existsSync(file)) {
            continue;
        }
        const parsed = JSON.parse(readFileSync(file, 'utf8')) as { name?: string };
        if (parsed.name === 'novel-platform') {
            return dir;
        }
    }
    return candidates[0] ?? process.cwd();
}

async function main(): Promise<void> {
    const projectArg = flagValue('--project');
    if (projectArg === null || projectArg.length === 0) {
        console.error(usage());
        process.exitCode = 2;
        return;
    }
    const portArg = flagValue('--port');
    const port = portArg === null ? defaultPort : Number(portArg);
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
        console.error(`--port 不是有效端口：${portArg ?? ''}`);
        process.exitCode = 2;
        return;
    }
    const host = flagValue('--host') ?? defaultHost;
    const frameAncestors = flagValue('--frame-ancestors') ?? defaultFrameAncestors;
    const uiDistDirAbs = findUiDist(flagValue('--ui-dist'));

    let handle;
    try {
        handle = openProject(projectArg);
    } catch (error) {
        if (error instanceof ProjectHandleError) {
            console.error(`启动失败：${error.message}`);
            process.exitCode = 1;
            return;
        }
        throw error;
    }
    const instance = await startServer({
        handle,
        platformVersion: readPlatformVersion(),
        platformRootAbs: findPlatformRoot(),
        port,
        host,
        uiDistDirAbs,
        frameAncestors,
    });
    const stop = () => {
        void instance.close().then(() => {
            process.exit(0);
        });
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
}

await main();
