/** 出码＝三条流水线（§十）：① `contracts` 连 zod 打成单文件 vendor；② 页面按切片分包、`@contracts` 走 importmap；
 *  ③ 服务端＋`runtime` 打成单文件 ESM（`node:*` 保持 external）。
 *  使用时机：`npm run build`（一次）／`npm run dev`（watch）。产物只进 `dist/`（生成物·不进版本库、不进 `ci:arch` 扫描）。
 *  限制：不压缩、不做 hash 文件名（本地工具·改动即刷新）；HTML 与 CSS 原样拷贝（改样式＝重新拷贝·watch 里每次重建都拷）。 */
import { build, context, type Metafile, type PluginBuild } from 'esbuild';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');

/** 工作区别名 → 源码目录与具名入口（tsconfig 的 `paths` 同一张表·§7.1·§7.4）。 */
const aliasRows: readonly { find: string; dir: string; entry: string }[] = [
    { find: '@contracts', dir: 'packages/contracts/src', entry: 'contracts.ts' },
    { find: '@runtime', dir: 'packages/runtime/src', entry: 'runtime.ts' },
    { find: '@server', dir: 'packages/server/src', entry: 'server.ts' },
    { find: '@ui', dir: 'packages/ui/src', entry: 'ui.ts' },
];

function escapeForRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveSource(candidate: string, entryFile: string): string {
    const bare = candidate.replace(/\\/g, '/');
    const leaf = path.posix.basename(bare);
    const candidates = [
        `${bare}.ts`,
        `${bare}.mts`,
        `${bare}.js`,
        path.posix.join(bare, `${leaf}.ts`),
        path.posix.join(bare, entryFile),
    ];
    for (const candidatePath of candidates) {
        if (existsSync(candidatePath)) {
            return candidatePath;
        }
    }
    throw new Error(`出码解析不到模块：${candidate}`);
}

function aliasPlugin(external: readonly string[] = []): { name: string; setup(build: PluginBuild): void } {
    return {
        name: 'workspace-alias',
        setup(builder: PluginBuild) {
            for (const row of aliasRows) {
                if (external.includes(row.find)) {
                    continue;
                }
                builder.onResolve({ filter: new RegExp(`^${escapeForRegExp(row.find)}($|/)`) }, (args) => {
                    const rest = args.path.slice(row.find.length).replace(/^\//, '');
                    const base = path.join(root, row.dir);
                    return { path: resolveSource(rest.length === 0 ? base : path.join(base, rest), row.entry) };
                });
            }
        },
    };
}

const staticRows: readonly { from: string; to: string }[] = [
    { from: 'packages/ui/index.html', to: 'dist/index.html' },
    { from: 'packages/ui/src/styles/desk.css', to: 'dist/app/ui.css' },
];

async function copyStatic(): Promise<void> {
    for (const row of staticRows) {
        const to = path.join(root, row.to);
        await mkdir(path.dirname(to), { recursive: true });
        await copyFile(path.join(root, row.from), to);
    }
}

function staticCopyPlugin(): { name: string; setup(build: PluginBuild): void } {
    return {
        name: 'copy-static',
        setup(builder: PluginBuild) {
            builder.onEnd(() => {
                void copyStatic();
            });
        },
    };
}

const vendorOptions = {
    absWorkingDir: root,
    entryPoints: ['packages/contracts/src/contracts.ts'],
    outfile: 'dist/vendor/contracts.js',
    bundle: true,
    format: 'esm' as const,
    platform: 'browser' as const,
    sourcemap: true,
    logLevel: 'warning' as const,
};

const uiOptions = {
    absWorkingDir: root,
    entryPoints: ['packages/ui/src/ui.ts'],
    outdir: 'dist/app',
    bundle: true,
    splitting: true,
    format: 'esm' as const,
    platform: 'browser' as const,
    external: ['@contracts'],
    sourcemap: true,
    logLevel: 'warning' as const,
    plugins: [aliasPlugin(['@contracts']), staticCopyPlugin()],
    entryNames: '[name]',
    chunkNames: 'chunks/[name]',
};

const serverOptions = {
    absWorkingDir: root,
    entryPoints: ['apps/platform/src/main.ts'],
    outfile: 'dist/server.mjs',
    bundle: true,
    format: 'esm' as const,
    platform: 'node' as const,
    target: 'node22',
    external: ['node:*'],
    sourcemap: true,
    logLevel: 'warning' as const,
    plugins: [aliasPlugin()],
};

function summarize(label: string, metafile: Metafile | undefined): void {
    if (metafile === undefined) {
        console.warn(`${label}：没有产物（检查入口路径）`);
        return;
    }
    const outputs = Object.entries(metafile.outputs);
    for (const [file, output] of outputs) {
        console.log(`${label} → ${file} (${(output.bytes / 1024).toFixed(0)} KB)`);
    }
}

async function oneShot(): Promise<void> {
    await rm(distDir, { recursive: true, force: true });
    const vendor = await build({ ...vendorOptions, metafile: true });
    const ui = await build({ ...uiOptions, metafile: true });
    const server = await build({ ...serverOptions, metafile: true });
    await copyStatic();
    summarize('vendor', vendor.metafile);
    summarize('ui', ui.metafile);
    summarize('server', server.metafile);
}

async function watch(): Promise<void> {
    await rm(distDir, { recursive: true, force: true });
    const contexts = [await context(vendorOptions), await context(uiOptions), await context(serverOptions)];
    await copyStatic();
    for (const ctx of contexts) {
        await ctx.watch();
    }
    console.log('出码 watch 已启动（Ctrl-C 退出）');
}

const wantWatch = process.argv.includes('--watch');
if (wantWatch) {
    await watch();
} else {
    await oneShot();
}
