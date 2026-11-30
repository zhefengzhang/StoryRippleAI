#!/usr/bin/env node
/** StoryGraph 命令行＝平台图引擎的薄壳（给作者会话在自己会话里 `node tools/storygraph.mjs ...` 用）。
 *  用法：
 *      node tools/storygraph.mjs query  --entity 韩铮 --asOf 12 --depth 1
 *      node tools/storygraph.mjs query  --chapter 序章
 *      node tools/storygraph.mjs path   --from 人族 --to 魔族 --asOf 序章
 *      node tools/storygraph.mjs search --q 白狐 --asOf 12
 *      node tools/storygraph.mjs stats
 *  参数纪律（互斥不静默改写）：`query` 只认 `--entity` 或 `--chapter`（事一不能同时给），且 `--q` 对它无效；
 *  `--q` 只属于 `search`；`path` 必带 `--from` 与 `--to`；`stats` 不接受查询参数。违反就直接报错退出。
 *  载荷大小不设旋钮：装配层只问“这条说得清为什么是它”，说得清的全给，说不清的挡下并记在 `stats.omittedBy`／`notes`。
 *  世界观（ruleset）不在图载荷里：拿到的切片只带 `worldview` 那个指针，
 *  内容去文库读（`GET /api/library` 那一屏，或直接读 `世界观设定/…json`·按 `ordinal` 取节）。
 *  限制：**不抄一份实现**——`buildGraph`／`queryGraph` 从 `packages/runtime/src` 现打成临时单件再 import
 *        （工作区别名 `@contracts`／`@runtime` Node 运行期不解析，所以先出码；与 `scripts/build.mts` 同一个解析口径）。
 *        输出就是端点那份 JSON（同一份实现），不另做人类可读格式。
 *  两种住处（同一份命令壳·引擎从哪儿来分两条路）：
 *  - 平台仓 `tools/storygraph.mjs`：同级没有引擎件 → 现打成 `tmp/storygraph-engine/`（要 `node_modules` 里的 esbuild）；
 *  - 书目录 `tools/storygraph.mjs`（建书／启动注入的那一份）：同级有 `storygraph-engine.mjs`（出码时打好的单件）
 *    → 直接 import 它，不碰 esbuild、不碰平台仓——AI 创作会话只被允许访问本书目录时也跑得起来。
 *    那一份里默认对象就是本书：`--project` 不给＝项目根与书目录都是脚本所在的书目录。 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, 'tmp');
const bundleDir = path.join(cacheDir, 'storygraph-engine');

/** 工作区别名 → 源码目录与具名入口（与 `scripts/build.mts` 的 `aliasRows` 同一张表）。 */
const aliasRows = [
    { find: '@contracts', dir: 'packages/contracts/src', entry: 'contracts.ts' },
    { find: '@runtime', dir: 'packages/runtime/src', entry: 'runtime.ts' },
];

function resolveSource(candidate, entryFile) {
    const bare = candidate.replace(/\\/g, '/');
    const leaf = path.posix.basename(bare);
    const candidates = [
        `${bare}.ts`,
        `${bare}.mts`,
        path.posix.join(bare, `${leaf}.ts`),
        path.posix.join(bare, entryFile),
    ];
    for (const one of candidates) {
        if (existsSync(one)) {
            return one;
        }
    }
    throw new Error(`解析不到模块：${candidate}`);
}

/** 别名插件（只解析 `@contracts`／`@runtime` 两个前缀）。 */
const aliasPlugin = {
    name: 'storygraph-alias',
    setup(builder) {
        for (const row of aliasRows) {
            builder.onResolve({ filter: new RegExp(`^${row.find}($|/)`) }, (args) => {
                const rest = args.path.slice(row.find.length).replace(/^\//, '');
                const base = path.join(root, row.dir);
                return { path: resolveSource(rest.length === 0 ? base : path.join(base, rest), row.entry) };
            });
        }
    },
};

/** 书目录里那一份用的引擎件（与命令壳同级·建书注入）：在同级就只认它。 */
const standaloneEngine = path.join(path.dirname(fileURLToPath(import.meta.url)), 'storygraph-engine.mjs');

/** 出码并 import 引擎（临时单件落在 `tmp/`·每次现打，改了引擎立刻生效）。
 *  两份：`runtime`（图引擎）与 `contracts`（zod 形状·CLI 读数据时要校形）。`runtime` 不转发 contracts 的值，
 *  所以分开打两份；两份各自 bundled，zod 因此在两端各有一份——CLI 只用其中一份校形状，不会出现两个 zod 判同一份数据。 */
async function loadEngine() {
    if (existsSync(standaloneEngine)) {
        return await import(pathToFileURL(standaloneEngine).href);
    }
    // esbuild 只在这一条路上要（平台仓里现打引擎）；书目录那一份走上面那条，不碰它。
    const { build } = await import('esbuild');
    if (!existsSync(cacheDir)) {
        mkdirSync(cacheDir, { recursive: true });
    }
    await build({
        absWorkingDir: root,
        entryPoints: {
            engine: 'packages/runtime/src/runtime.ts',
            contracts: 'packages/contracts/src/contracts.ts',
        },
        outdir: bundleDir,
        bundle: true,
        format: 'esm',
        platform: 'node',
        target: 'node22',
        logLevel: 'silent',
        plugins: [aliasPlugin],
    });
    const stamp = Date.now();
    const engine = await import(`${pathToFileURL(path.join(bundleDir, 'engine.js')).href}?v=${stamp}`);
    const contracts = await import(`${pathToFileURL(path.join(bundleDir, 'contracts.js')).href}?v=${stamp}`);
    return { ...engine, ...contracts };
}

/** `--project` 给的目录要拆成两句：项目根（登记件与试点那两棵的地方）与**当前书目录**（五库已入文与章节创作真源的地方）。
 *  与 `GET /api/graph` 的 `ctx.handle.rootAbs` 与 `bookDirAbs()` 同一个意思：登记件里 `cur` 指到哪一本就用哪一本。
 *  `--project` 直接指一本书（自带 `项目.json`·没带 `平台登记.json`）：项目根就是它自己（单书期口径）。 */
function rootsOf(engine, projectRoot) {
    const registryAbs = path.join(projectRoot, '平台登记.json');
    if (!existsSync(registryAbs) || !isPlatformRegistry(registryAbs)) {
        return { root: projectRoot, book: projectRoot };
    }
    const handle = engine.openProject(projectRoot);
    engine.applyCurrentBook(handle);
    return { root: handle.rootAbs, book: handle.bookDirAbs() };
}

/** 这一份 `平台登记.json` 是不是**平台**的登记（有 `dataFiles` 那一排才作数）。
 *  书目录里也可能躺着一份同名的件（旧写法误落的自述件·真名该是 `项目.json`）：按书名当项目根找过来时不能被它绊住——
 *  认成平台登记就会把缺 `dataFiles` 报成「平台登记.json 不合契约」，而实际只是「这一本自成根」。 */
function isPlatformRegistry(abs) {
    try {
        const parsed = JSON.parse(readFileSync(abs, 'utf8'));
        return typeof parsed === 'object' && parsed !== null && Array.isArray(parsed.dataFiles);
    } catch {
        return false;
    }
}

/** 章名的先后（`序章`／`第0章` 算 0；认不出算很大）。只用来排「写到哪一章了」。 */
function chapterSeq(name) {
    if (name === '序章' || name === '楔子' || name === '引言' || name === '第0章') {
        return 0;
    }
    const digits = /^第(\d+)章$/.exec(name)?.[1];
    return digits === undefined ? Number.MAX_SAFE_INTEGER : Number(digits);
}

function parseArgs(argv) {
    const out = {
        command: '',
        entity: '',
        chapter: '',
        q: '',
        from: '',
        to: '',
        asOf: '',
        depth: 1,
        span: 0,
        visibility: 'written',
        project: '',
    };
    for (let i = 0; i < argv.length; i += 1) {
        const token = argv[i];
        if (!token.startsWith('--')) {
            if (out.command === '') {
                out.command = token;
            }
            continue;
        }
        const name = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
            i += 1;
            if (name === 'depth') {
                out.depth = Number(next);
            } else if (name === 'span') {
                out.span = Number(next);
            } else if (name === 'visibility' || name === 'includeVisibility') {
                out.visibility = next;
            } else if (name === 'asOf' || name === 'asof') {
                out.asOf = next;
            } else if (name === 'project') {
                out.project = next;
            } else if (name in out) {
                out[name] = next;
            }
            continue;
        }
        if (name === 'all') {
            out.visibility = 'all';
        }
    }
    out.depth = Number.isInteger(out.depth) && out.depth > 0 ? Math.min(2, out.depth) : 1;
    /* `--span N`：从这一章往前数 N 章（含本谱）：1＝只看这一章，2＝这一章＋上一章。
     * 写作现场的问法就是“这一章和它前面几章”，所以不让人去记两个章号。 */
    out.span = Number.isInteger(out.span) && out.span > 0 ? Math.min(99, out.span) : 0;
    return out;
}

/** 参数互斥判据（S0）：错了就报错，不静默挑一个——静默挑会把「我问的是鬼族」变成「给我整片」。
 *  返回 null＝合法；返回字符串＝错误话（带正确写法）。 */
function argError(args, action) {
    const given = (name) => args[name] !== '' && args[name] !== undefined;
    if (action === 'query') {
        if (given('entity') && given('chapter')) {
            return '`query` 下 `--entity` 与 `--chapter` 只能给一个（分开跑两条）：\n  … query --entity 鬼族 --asOf 序章\n  … query --chapter 序章 --asOf 序章';
        }
        if (!given('entity') && !given('chapter')) {
            return '`query` 要带 `--entity <实体>` 或 `--chapter <章名>`（要看图规模用 `stats`）';
        }
        if (given('q')) {
            return '`--q` 对 `query` 无效（词检索走 `search --q <词>`）';
        }
        if (given('from') || given('to')) {
            return '`--from`／`--to` 只属于 `path`';
        }
        if (args.span > 0 && !given('chapter')) {
            return '`--span` 只能跟 `--chapter` 一起用（例：query --chapter 第3章 --span 2＝看第2、第3章）';
        }
        return null;
    }
    if (action === 'search') {
        if (!given('q')) {
            return '`search` 要带 `--q <词>`';
        }
        if (given('entity') || given('chapter')) {
            return '`search` 不认 `--entity`／`--chapter`（那是 `query` 的参数）';
        }
        return null;
    }
    if (action === 'path') {
        if (!given('from') || !given('to')) {
            return '`path` 必带 `--from <实体>` 与 `--to <实体>`';
        }
        return null;
    }
    if (action === 'stats') {
        if (given('entity') || given('chapter') || given('q') || given('from') || given('to') || args.span > 0) {
            return '`stats` 不接受查询参数（它只报图规模）';
        }
        return null;
    }
    return `不认的命令：${action}（可用：query／search／path／stats）`;
}

async function main() {
    const argv = process.argv.slice(2);
    const args = parseArgs(argv);
    const action = args.command === '' ? 'stats' : args.command;
    const bad = argError(args, action);
    if (bad !== null) {
        process.stderr.write(`参数不对：${bad}\n`);
        process.exitCode = 2;
        return;
    }
    const projectRoot = path.resolve(args.project === '' ? root : args.project);
    const engine = await loadEngine();
    /* 项目根只取登记件与试点那两棵（宿主根上的旧试点数据）；本书的五库已入文在**当前书目录**下，
     * 章件由剧情／正文／伏笔三份真源现拼（内存件·不落盘）：
     * 与 `GET /api/graph` 那一对（`rootAbs`／`bookDirAbs`）同一把尺，都从登记件的 `cur` 现算，不手拼书目录。 */
    const roots = rootsOf(engine, projectRoot);
    const inputs = engine.loadStoryGraphInputs(roots.root, roots.book);

    const base = {
        to: '',
        asOf: args.asOf,
        fromChapter: '',
        depth: args.depth,
        includeVisibility: args.visibility,
    };
    let request;
    if (action === 'query') {
        request =
            args.chapter !== ''
                ? { ...base, mode: 'chapter', q: args.chapter }
                : { ...base, mode: 'entity', q: args.entity };
    } else if (action === 'path') {
        request = { ...base, mode: 'path', q: args.from, to: args.to };
    } else if (action === 'search') {
        request = { ...base, mode: 'search', q: args.q };
    } else {
        request = { ...base, mode: 'stats', q: '' };
    }
    /* `--span N`：从这一章往前数 N 章（含本谱）：2＝这一章＋上一章。
     * 上界仍是这一章（`asOf`），下界是算出来的那一个——等价于“只看这两章”。 */
    if (args.span > 0 && request.mode === 'chapter') {
        const top = chapterSeq(request.q);
        const low = top - (args.span - 1);
        if (top === 0) {
            /* `序章`／`第0章` 往前没有章了：窗口就只到它自己，不能凭空造一个更早的章名。 */
            request = { ...request, asOf: request.q, fromChapter: request.q };
        } else {
            request = {
                ...request,
                asOf: request.q,
                fromChapter: low <= 0 ? '序章' : `第${low}章`,
            };
        }
    } /* 查某一章不带 `--asOf`＝按那一章切；其余查询（人物／链路）不带 `--asOf`＝按**写到哪儿**切（已落笔的最后一章）。
     * 理由：`--asOf` 除了时间切片还管防剧透。
     * 创作侧多数时候不需要另一个参数——问什么就该看到什么，不该为了“不漏底”而背一个参数。 */
    if (request.asOf === '' && request.mode === 'chapter') {
        request = { ...request, asOf: request.q };
    }
    if (args.span > 0 && request.fromChapter !== '' && request.asOf !== '') {
        process.stderr.write(`看的是「${request.fromChapter}」到「${request.asOf}」这一段（共 ${args.span} 章）。\n`);
    }
    if (request.asOf === '' && (request.mode === 'entity' || request.mode === 'path')) {
        const written = inputs.chapters.map((doc) => doc.chapter).sort((a, b) => chapterSeq(a) - chapterSeq(b));
        const last = written.length === 0 ? '' : (written.at(-1) ?? '');
        if (last !== '') {
            request = { ...request, asOf: last };
        }
    }

    if (request.asOf !== '' && request.mode !== 'stats' && request.mode !== 'search' && args.span === 0) {
        process.stderr.write(`看的是截至「${request.asOf}」的内容。\n`);
    }
    const slice = engine.queryGraph(inputs, request);
    process.stdout.write(`${JSON.stringify(slice, null, 2)}\n`);
    /* 有告警就在 stderr 打一行（stdout 还是干净的 JSON）：只靠 JSON 里的 `warnings` 容易被当成又一段读数。 */
    if (slice.warnings.length > 0) {
        process.stderr.write(
            `警告：${slice.warnings.length} 条 appears 与正文不符（详见 JSON 的 warnings·那些边带 suspect:true）\n`
        );
    }
}

main().catch((error) => {
    process.stderr.write(`storygraph 出错：${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
