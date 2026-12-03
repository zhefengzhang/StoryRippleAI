/** 闸门：各包 `package.json` 的依赖名单（负责人 2026-11-24 改口径：`dependencies` 里声明过的包都放行·版本必须锁死）。
 *  `devDependencies` 仍只留构建与闸门工具（D-22），不让依赖面在开发侧悄悄铺开。
 *  使用时机：`scripts/ci-arch.mts` 调 `checkDependenciesField(findings)`。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** 与 `ci-arch.mts` 的 `Finding` 结构化兼容（两边各自声明·不互相依赖）。 */
export interface DepFinding {
    file: string;
    line: number;
    level: 'error' | 'warn';
    message: string;
}

const repoRoot = path.resolve(import.meta.dirname, '..');

/** 允许出现在 `devDependencies` 的东西：只有构建、闸门与类型工具。 */
const buildTools = new Set([
    'typescript',
    'esbuild',
    'eslint',
    'prettier',
    'npm-run-all',
    /* 样式编译插件（M0 引入）：只供 `scripts/build.mts` 调用，不进任何运行产物。 */
    '@vanilla-extract/esbuild-plugin',
]);

function isBuildTool(name: string): boolean {
    return (
        buildTools.has(name) ||
        name.startsWith('@types/') ||
        name.startsWith('@typescript-eslint/') ||
        name.startsWith('eslint-plugin-')
    );
}

export function checkDependenciesField(findings: DepFinding[]): void {
    for (const pkg of ['contracts', 'runtime', 'server', 'ui', 'app-platform', 'app-plugin']) {
        const dir = pkg.startsWith('app-') ? `apps/${pkg.slice(4)}` : `packages/${pkg}`;
        const fileAbs = path.join(repoRoot, dir, 'package.json');
        if (!existsSync(fileAbs)) {
            continue;
        }
        const parsed = JSON.parse(readFileSync(fileAbs, 'utf8')) as {
            dependencies?: Record<string, string>;
            devDependencies?: Record<string, string>;
        };
        for (const [name, version] of Object.entries(parsed.devDependencies ?? {})) {
            if (!isBuildTool(name)) {
                findings.push({
                    file: fileAbs,
                    line: 1,
                    level: 'error',
                    message: `${dir} 的 devDependencies「${name}」不是构建／闸门工具（开发侧不铺开依赖面·D-22）`,
                });
            } else if (!/^[\d^~][\w.\-|^~<>= ]*$/.test(version)) {
                findings.push({
                    file: fileAbs,
                    line: 1,
                    level: 'warn',
                    message: `${dir} 的 devDependencies「${name}」版本写法认不出：${version}`,
                });
            }
        }
        for (const [name, version] of Object.entries(parsed.dependencies ?? {})) {
            /* 允许清单制：声明过的包都能引，但运行时依赖必须精确版本（`^`／`~` 一律红）。 */
            if (!/^\d+\.\d+\.\d+$/.test(version)) {
                findings.push({
                    file: fileAbs,
                    line: 1,
                    level: 'error',
                    message: `${dir} 的运行时依赖「${name}」版本必须锁死（不用 ^～）：当前「${version}」`,
                });
            }
        }
    }
}
