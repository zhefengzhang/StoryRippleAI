/** 出码＝七条流水线（§十）：① `contracts` 连 zod 打成单文件 vendor；② 页面按切片分包、`@contracts` 走 importmap；
 *  ③ 服务端＋`runtime` 打成单文件 ESM（`node:*` 保持 external）；④ 会话侧插件两份：浏览器半（`client.ts`·宿主经 `__ModuleLoader__` 载）
 *  与宿主半（`index.ts`·`platform: 'node'`·`node:*` external·`target: 'node22'`），都走 ESM，落 `apps/plugin/`（包目录里·不在 `dist/`）；
 *  ⑤ 书侧 StoryGraph CLI 的命令壳与引擎单件（`dist/tools/`·建书／启动时注入书目录：AI 会话只能访问本书目录时也跑得起来）；
 *  ⑥ 发布首启初始化单件（`dist/init-home.mjs`·配置在 `scripts/initHomeCli.mts`·随发布包进 `platform/`）。
 *  使用时机：`npm run build`（一次·先全出到 `dist.tmp/`·七条都成功才一整片换上去）／`npm run dev`（watch·原地覆盖现役·不删）。
 *  产物只进 `dist/`（生成物·不进版本库、不进 `ci:arch` 扫描；`dist.tmp/` 与 `dist.old/` 也不进版本库）。
 *  限制：不压缩、不做 hash 文件名（本地工具·改动即刷新）；HTML 与 CSS 原样拷贝（改样式＝重新拷贝·watch 里每次重建都拷）；
 *        插件两份只落 `apps/plugin/`（与 `package.json` 同目录）：宿主的 `client-modules` 按 `exports["./client"]` 取浏览器半，
 *        而 Node 不许 `exports`/`main` 指到包目录以外（`../../` 直接 `ERR_INVALID_PACKAGE_TARGET`）·落 `dist/` 就装不上；
 *        这两份产物不进版本库（`.gitignore`），link 给宿主时要先 `npm run build`。 */
import { build, context, type Metafile, type PluginBuild } from 'esbuild';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { replaceWithRetry, walkFiles } from './fsOps.mts';
import { styleOrder } from './styleOrder.mts';
import { vanillaExtractPlugin } from '@vanilla-extract/esbuild-plugin';
import { bookCliOptionsOf, bookCliScript } from './bookCli.mts';
import { initHomeOptionsOf } from './initHomeCli.mts';

/** 样式层序与 `design-system/layers.css.ts` 的六行 `globalLayer()` **必须一致**（`ci:arch` 有一道闸门对账）。
 *  为什么这里也写一份：老样式件是 `build` 直接读文本拼的，不经过 TS 编译，而它们必须被包进 `legacy-old` 层
 *  （未分层规则永远压过具名层，实测确认）。拼件只读源文件、不读产物，所以反复跑结果一样（幂等）。 */
const layerNames: readonly string[] = ['reset', 'legacy-old', 'tokens', 'surface', 'components', 'utilities'];

/** 层序声明行（拼在 `ui.css` 最前）。 */
const layerOrderLine: string = `${layerNames.map((one) => `@layer ${one};`).join('\n')}\n`;

/** 老样式件的包裹层：全部老件拼完之后整体套 `@layer legacy-old { … }`。 */
const legacyLayerOpen = '@layer legacy-old {\n';
const legacyLayerClose = '}\n';
const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');
/** 出码不再掏空现役：六条先全出到 `dist.tmp/`，都成功才按文件换上去（现役正被服务读着·整片改名 EPERM）。
 *  任一入口语法错停在半路时，现役 `dist/` 一个字节不动——负责人那一页不会白屏（台账 §8 第 32 条）。 */
const stageDir = path.join(root, 'dist.tmp');
const oldDir = path.join(root, 'dist.old');
/** 当前落点（相对仓根）：`oneShot` 出码期＝`dist.tmp`，换完与 `watch` 全程＝`dist`（原地覆盖·不删现役）。
 *  七条出码选项与 `copyStatic()`／`stampSourceMaps()` 都读这一份。 */
let outRel = 'dist';

/** 产物绝对路径：把写死的 `dist/…` 重定到当前落点（文件系统侧）。 */
function outPath(relUnderDist: string): string {
    return path.join(root, relUnderDist.replace(/^dist\//, `${outRel}/`));
}

/** 同上，但给 esbuild 用（相对 `absWorkingDir`·posix 分隔）。 */
function outRelPath(relUnderDist: string): string {
    return path.posix.join(outRel, relUnderDist.replace(/^dist\//, ''));
}

/** 出码落点改写：选项里落在 `dist/` 下的 `outfile`／`outdir` 按当前落点覆盖，其余字段照旧
 *  （插件两份不在 `dist/` 下·不进服务静态根·不换根）。 */
function retarget(options: object): { outfile?: string; outdir?: string } {
    const rec = options as { outfile?: unknown; outdir?: unknown };
    const out: { outfile?: string; outdir?: string } = {};
    if (typeof rec.outfile === 'string' && rec.outfile.startsWith('dist/')) {
        out.outfile = outRelPath(rec.outfile);
    }
    if (typeof rec.outdir === 'string' && rec.outdir.startsWith('dist/')) {
        out.outdir = outRelPath(rec.outdir);
    }
    return out;
}

/** 出码两种模式：默认＝开发（不压缩、带 sourcemap·改动即刷新）；`--production`＝交付（页面侧两份压缩、不带 sourcemap）。
 *  服务端件不压——留痕与报错里的行号要能对上（§十四）；`charset: 'utf8'` 让中文串不被打成 `\u` 转义。 */
const production = process.argv.includes('--production');
const pageOptimize = production
    ? { minify: true, charset: 'utf8' as const, sourcemap: false as const }
    : { charset: 'utf8' as const, sourcemap: true as const };

/** 出码版本戳（§4 R）：一次构建一个戳＝出码时刻的 base36。写进 `dist/index.html` 的资源引用后面（`?v=<戳>`），
 *  与静态件的 `no-store` 双保险：浏览器不会再拿上一轮的旧 JS/CSS 当这一轮的用（弱 etag 命中 304 那个坑）。 */
const buildStamp = Date.now().toString(36);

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

/** 静态件拷贝表：`from` 可以给一份，也可以给多份（多份按声明顺序拼成一份交付件）。
 *  样式顺序：`ink`＝旧平台纸墨令牌与纸面（逐像素移植·与旧件逐字节相同）→`tokens`＝新平台侧别名与补齐→
 *  `legacy-1/2/3`＝旧 `layer.css` 的三段（逐像素移植·拼回与旧件逐字节相同·拆件不重排不改一个字节）→
 *  再往后才是新平台自己写的几件（过渡期里它们还盖在旧样式上面·每一屏对照完就把那一屏的自家规则摘掉）。
 *  交付仍是一份 `ui.css`——中心文件不随功能增长（§十七 1）·拼接顺序照旧平台那一份的层叠次序
 *  （外壳 CSS → `layer.css` 三段 → `ink.css`·ink 在后压住前两组·自家功能件排最后）。 */
const staticRows: readonly { from: string | readonly string[]; to: string }[] = [
    { from: 'packages/ui/index.html', to: 'dist/index.html' },
    // 书侧 StoryGraph CLI 的命令壳：原样拷到 `dist/tools/`（建书注入书目录时从这里取；引擎单件见 `bookCliOptions`）。
    { from: bookCliScript, to: 'dist/tools/storygraph.mjs' },
    // 样式拼接顺序＝单一事实 `scripts/styleOrder.mts`（字号闸门按同一顺序解算级联）。
    { to: 'dist/app/ui.css', from: styleOrder },
];

/** 壳页写出去之前给 `./app/*` 与 `./vendor/*` 的资源引用加上 `?v=<出码戳>`（§4 R·源文件 `packages/ui/index.html` 不动·
 *  只在内存里替换再写出）。按引号里的路径匹·不按属性名：`href`／`src` 与 importmap 里的 `"./vendor/…"` 同一个口径。
 *  属性值里没有引号，匹到引号前为止；已经带 `?`／`#` 的不重复加。 */
async function writeStampedHtml(fromAbs: string, toAbs: string): Promise<void> {
    const html = await readFile(fromAbs, 'utf8');
    const stamped = html.replace(/("\.\/(?:app|vendor)\/[^"?#]+)/g, `$1?v=${buildStamp}`);
    await writeFile(toAbs, stamped, 'utf8');
}

/** 产物末尾那句 `sourceMappingURL` 也带上同一个出码戳（§4 R）：DevTools 取 map 的 URL 跟着换，
 *  不会拿上一轮那张旧 map（跑的是新码、断点与行号却是旧的＝白验）。只改产物·源文件不动。 */
async function stampSourceMaps(): Promise<void> {
    for (const rel of ['dist/app/ui.js', 'dist/vendor/contracts.js', 'dist/app/ui.css']) {
        const abs = outPath(rel);
        if (!existsSync(abs)) {
            continue;
        }
        const text = await readFile(abs, 'utf8');
        const stamped = text.replace(
            /((?:\/\/|\/\*)# sourceMappingURL=)([^\s'"*]+?\.map)(\?\S*)?/g,
            `$1$2?v=${buildStamp}`
        );
        if (stamped !== text) {
            await writeFile(abs, stamped, 'utf8');
        }
    }
}

async function copyStatic(): Promise<void> {
    for (const row of staticRows) {
        const to = outPath(row.to);
        await mkdir(path.dirname(to), { recursive: true });
        if (typeof row.from === 'string') {
            if (row.to.endsWith('.html')) {
                await writeStampedHtml(path.join(root, row.from), to);
                continue;
            }
            await copyFile(path.join(root, row.from), to);
            continue;
        }
        const parts: string[] = [];
        for (const rel of row.from) {
            parts.push(await readFile(path.join(root, rel), 'utf8'));
        }
        // 样式件：层序声明排最前，老件整体套 `@layer legacy-old { … }`。
        // **只读源文件、不读自己刚写出的 `ui.css`**——这是幂等的前提（读产物再拼会双重包裹，M0 实测踩到过）。
        const joinAsLayer = row.to === 'dist/app/ui.css';
        const body = parts.join('\n');
        const text = joinAsLayer ? `${layerOrderLine}${legacyLayerOpen}${body}\n${legacyLayerClose}` : body;
        await writeFile(to, text, 'utf8');
        if (joinAsLayer) {
            // esbuild 给它自己那份（只含层声明的）ui.css 配了一张 map；整份替代后那张 map 已无意义，删掉免得误导。
            await rm(`${to}.map`, { force: true });
        }
    }
}

/** 静态件拷贝的串行闸：`onEnd` 是多个入口各自触发的，并发跑会互相覆盖／抢在 ui.css 出码前跑。
 *  一律走这一条 Promise 链，调用方 `await` 到的永远是「排在队尾的那一次」。 */
let staticCopyChain: Promise<void> = Promise.resolve();

function runStaticCopy(): Promise<void> {
    staticCopyChain = staticCopyChain.then(async () => {
        await copyStatic();
        await stampSourceMaps();
    });
    return staticCopyChain;
}

/** 只在**出样式那一份产物**的入口上挂：要等价读取 `dist/app/ui.css` 再追老件，
 *  挂到别的入口（如 vendor）会在 ui.css 还没出时就跑（M0 实测踩到）。 */
function staticCopyPlugin(): { name: string; setup(build: PluginBuild): void } {
    return {
        name: 'copy-static',
        setup(builder: PluginBuild) {
            builder.onEnd(() => {
                void runStaticCopy();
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
    logLevel: 'warning' as const,
    ...pageOptimize,
    plugins: [aliasPlugin()],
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
    logLevel: 'warning' as const,
    ...pageOptimize,
    plugins: [vanillaExtractPlugin(), aliasPlugin(['@contracts']), staticCopyPlugin()],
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

/**
 * 插件浏览器半：跑在 DSH 宿主页里·React 由宿主注入（不进打包·也不加 react 依赖）。
 *
 * 格式必须是 IIFE（classic script），不能是 ESM：宿主把这份产物当普通 `<script>` 执行，
 * 靠 `window.__ModuleLoader__.load({id, factory})` 注册工厂（见 dsh 的 client-modules）。
 * 顶层出现 `export`／`import` 会让整段脚本在解析阶段就抛 SyntaxError: Unexpected token 'export'，
 * 工厂注册不到 → 启动审计报「import failed」。`src/client.ts` 末尾的 `bootLoader()` 负责这步注册。
 */
const pluginClientOptions = {
    absWorkingDir: root,
    entryPoints: ['apps/plugin/src/client.ts'],
    outfile: 'apps/plugin/client.js',
    bundle: true,
    format: 'iife' as const,
    platform: 'browser' as const,
    logLevel: 'warning' as const,
    ...pageOptimize,
    plugins: [aliasPlugin()],
};

/** 插件宿主半：Node 侧·只探端口与拉起服务（`node:*` 保持 external·与 `serverOptions` 同一档）。 */
const pluginHostOptions = {
    absWorkingDir: root,
    entryPoints: ['apps/plugin/src/index.ts'],
    outfile: 'apps/plugin/index.js',
    bundle: true,
    format: 'esm' as const,
    platform: 'node' as const,
    target: 'node22',
    external: ['node:*'],
    sourcemap: true,
    logLevel: 'warning' as const,
    plugins: [aliasPlugin()],
};

/** 第六条：书侧 StoryGraph CLI 的引擎单件（配置在 `scripts/bookCli.mts`·那一份连命令壳的拷法一并管）。 */
const bookCliOptions = bookCliOptionsOf(aliasPlugin);

/** 第七条：发布首启初始化单件（配置在 `scripts/initHomeCli.mts`）。 */
const initHomeOptions = initHomeOptionsOf(aliasPlugin);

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

/** 换上去：整片改名现役 `dist/` 在这台机器上走不通——平台服务读着它，改名 EPERM（实测：试 5 次仍失败）。
 *  所以按**文件**换：七条产物与静态件先全落 `dist.tmp/`，都成功才逐个换进现役 `dist/`，
 *  `index.html` 最后换——它一换页面才开始引新戳的资源，前面的资源必须已就位。
 *  任一文件换不上就报错停在哪个文件上，壳页不动＝页面仍指上一轮的戳（坏的东西不许上线）。 */
async function promoteStage(): Promise<void> {
    if (!existsSync(stageDir)) {
        throw new Error(`换上去第一步就没成：暂存目录 ${outRel}/ 不在（七条没出东西？）`);
    }
    const files = await walkFiles(stageDir);
    const leaf = (abs: string): string => path.relative(stageDir, abs).replace(/\\/g, '/');
    const ordered = [
        ...files.filter((one) => leaf(one) !== 'index.html'),
        ...files.filter((one) => leaf(one) === 'index.html'),
    ];
    for (const src of ordered) {
        const rel = leaf(src);
        const dst = path.join(distDir, rel);
        await mkdir(path.dirname(dst), { recursive: true });
        try {
            await replaceWithRetry(src, dst);
        } catch (error) {
            throw new Error(`换上去停在 ${rel}：${String(error)}·壳页未换·页面仍指上一轮的戳`);
        }
    }
    await rm(stageDir, { recursive: true, force: true });
}

async function oneShot(): Promise<void> {
    console.log(production ? '出码＝交付模式（页面侧压缩·无 sourcemap）' : '出码＝开发模式（不压缩·带 sourcemap）');
    outRel = 'dist.tmp';
    await rm(stageDir, { recursive: true, force: true });
    const vendor = await build({ ...vendorOptions, ...retarget(vendorOptions), metafile: true });
    const ui = await build({ ...uiOptions, ...retarget(uiOptions), metafile: true });
    const server = await build({ ...serverOptions, ...retarget(serverOptions), metafile: true });
    const pluginClient = await build({ ...pluginClientOptions, ...retarget(pluginClientOptions), metafile: true });
    const pluginHost = await build({ ...pluginHostOptions, ...retarget(pluginHostOptions), metafile: true });
    const bookCli = await build({ ...bookCliOptions, ...retarget(bookCliOptions), metafile: true });
    const initHome = await build({ ...initHomeOptions, ...retarget(initHomeOptions), metafile: true });
    await runStaticCopy();
    await promoteStage();
    outRel = 'dist';
    summarize('vendor', vendor.metafile);
    summarize('ui', ui.metafile);
    summarize('server', server.metafile);
    summarize('plugin-client', pluginClient.metafile);
    summarize('plugin-host', pluginHost.metafile);
    summarize('book-cli', bookCli.metafile);
    summarize('init-home', initHome.metafile);
}

async function watch(): Promise<void> {
    // watch 不整片换也不删现役：只在「dist 不在」时才从零出一份（esbuild 的 watch 本来就是原地覆盖）。
    // 这样「watch 开着时改坏一行」只会让那一份产物暂时是旧的，不会白屏。
    outRel = 'dist';
    await rm(stageDir, { recursive: true, force: true });
    await rm(oldDir, { recursive: true, force: true });
    if (!existsSync(distDir)) {
        console.log('出码 watch：现役 dist 不在·先全量出一份');
    }
    const contexts = [
        await context({ ...vendorOptions, ...retarget(vendorOptions) }),
        await context({ ...uiOptions, ...retarget(uiOptions) }),
        await context({ ...serverOptions, ...retarget(serverOptions) }),
        await context({ ...pluginClientOptions, ...retarget(pluginClientOptions) }),
        await context({ ...pluginHostOptions, ...retarget(pluginHostOptions) }),
        await context({ ...bookCliOptions, ...retarget(bookCliOptions) }),
        await context({ ...initHomeOptions, ...retarget(initHomeOptions) }),
    ];
    await runStaticCopy();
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
