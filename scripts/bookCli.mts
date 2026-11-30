/** 书侧 StoryGraph CLI 的出码配置（`scripts/build.mts` 的第六条流水线·从那一份拆出：它已到行数软上限）。
 *  使用时机：`npm run build`／`npm run dev` 造产物时 `scripts/build.mts` 取 `bookCliOptionsOf(aliasPlugin)`。
 *  为什么书目录里要一份：AI 创作会话的工作区就是它自己那本书的目录，通常还被限制只能访问本书目录——
 *  平台仓 `tools/` 那种会话里跑不到，于是「查图谱」要先申请越界访问。出码把命令壳与引擎铺进 `dist/tools/`，
 *  建书／启动时再拷进 `<书目录>/tools/`（`packages/server/src/features/book/cliTool.ts`）。
 *  限制：引擎只出四个具名导出（入口 `storygraph-engine-entry.mts`）——`export *` 会把整个 `runtime`
 *        连同写盘管道、扫盘 watcher、写回留痕一起带进来，白白多一百多 KB，也让「CLI 只读」这条边界说不清；
 *        命令壳不经 esbuild（`tools/storygraph.mjs` 原样拷）：它要能被 `node --check` 与人读。 */
import type { BuildOptions, Plugin } from 'esbuild';
import path from 'node:path';

/** 仓库根（`scripts/` 的上一层）。 */
const root = path.resolve(import.meta.dirname, '..');

/** 命令壳（相对仓根·原样拷到 `dist/tools/`）。 */
export const bookCliScript = 'tools/storygraph.mjs';

/** 引擎单件的入口与落点。 */
const bookCliEngineEntry = 'scripts/storygraph-engine-entry.mts';
const bookCliEngineOutfile = 'dist/tools/storygraph-engine.mjs';

/** 第六条流水线的出码选项：引擎单件（自包含·`node:*` 之外无外部依赖）。`charset: 'utf8'` 同其余 Node 侧产物。 */
export function bookCliOptionsOf(aliasPlugin: (external?: readonly string[]) => Plugin): BuildOptions {
    return {
        absWorkingDir: root,
        entryPoints: [bookCliEngineEntry],
        outfile: bookCliEngineOutfile,
        bundle: true,
        format: 'esm',
        platform: 'node',
        target: 'node22',
        external: ['node:*'],
        minify: true,
        charset: 'utf8',
        logLevel: 'warning',
        plugins: [aliasPlugin()],
    };
}
