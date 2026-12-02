/** 发布首启初始化的出码配置（`scripts/build.mts` 的第七条流水线·照 `bookCli.mts` 先例拆出：那一份已到行数软上限）。
 *  使用时机：`npm run build`／`npm run dev` 造产物时 `scripts/build.mts` 取 `initHomeOptionsOf(aliasPlugin)`。
 *  为什么要这一份：外部设备只有发布包（没有平台仓、没有 esbuild），插件宿主半首启要在数据家生成 `平台登记.json`——
 *  把 `scripts/init-home.mts` 打成自包含 `dist/init-home.mjs`（`node:*` 之外无依赖），随发布包进 `platform/`。 */
import type { BuildOptions, Plugin } from 'esbuild';
import path from 'node:path';

/** 仓库根（`scripts/` 的上一层）。 */
const root = path.resolve(import.meta.dirname, '..');

/** 初始化入口与落点（发布打包从 `dist/init-home.mjs` 取·放进包内 `platform/init-home.mjs`）。 */
export const initHomeEntry = 'scripts/init-home.mts';
export const initHomeOutfile = 'dist/init-home.mjs';

/** 第七条流水线的出码选项：自包含单件。`charset: 'utf8'` 同其余 Node 侧产物；不压缩（报错行号要能对上·§十四）。 */
export function initHomeOptionsOf(aliasPlugin: (external?: readonly string[]) => Plugin): BuildOptions {
    return {
        absWorkingDir: root,
        entryPoints: [initHomeEntry],
        outfile: initHomeOutfile,
        bundle: true,
        format: 'esm',
        platform: 'node',
        target: 'node22',
        external: ['node:*'],
        charset: 'utf8',
        logLevel: 'warning',
        plugins: [aliasPlugin()],
    };
}
