/** 契约对平盘上数据件＝逐份读登记里的 JSON 数据件、过对应 schema、报不符（§十五 风险 5·登记与实际对平才算完）。
 *  使用时机：`npm run audit:data -- --project <小说项目根>`（加 `--full` 出逐份清单）；改到数据件形状或契约形状之后跑一次。
 *  限制：这是静态登记对平（读盘＋校形状·不驱动页面、不断言「已修好」·§0.2）；
 *        md 载体的种类本期没有 JSON 契约＝跳过并计数；登记有、盘上没有的文件不算错（尚未产生的验收件等），只计数；
 *        有不符＝退出码 1（可挂闸门）。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadContracts, type ContractsModule, type ParseResultLike } from './contracts-loader.mts';
import { assetRowIssues, bookRootsOf } from './audit-asset-rows.mts';

const root = path.resolve(import.meta.dirname, '..');

interface DataFileEntryLike {
    kind: string;
    dir: string;
    file: string;
    carrier: string;
    /** `file`＝只认 `dir` 的直接子文件；`tree`＝这一棵子树里同载体的档都算这一类（照契约 `dataFileEntrySchema`）。 */
    scope?: string;
    writeApi?: string;
    /** `归档`＝这一行不在读链里（契约 `dataFileEntrySchema.role`·5d：登记行标归档、文件留盘不删）。 */
    role?: string;
    /** 只对 `scope: 'tree'` 的行有意义：子树里这些**顶层子目录名**不扫（与 `runtime/data/mdIndex.ts` 的 `walk` 同一把尺）。 */
    exclude?: string[];
    /** 书级行＝这一行按**当前书目录**解析（契约 `dataFileEntrySchema.book`·资产库每本书一份）。 */
    book?: boolean;
}

interface ProjectFileLike {
    id: string;
    dataFiles: DataFileEntryLike[];
    /** 书目段：旧写法是项目根内的相对路径（指向曾经的 `书目.json`）；现已并入本件，写成书目行数组。 */
    books?: string | readonly { dir?: string }[];
}

/** 不符聚合：`种类｜路径` → 条数、样本文件与首条消息。 */
interface AggregateRow {
    count: number;
    sample: string;
    message: string;
}

/** 对账计数（就地累加·避免主循环套五层）。 */
interface AuditCounters {
    checked: number;
    skippedKinds: number;
    absentKinds: number;
    badFiles: Set<string>;
    badLines: string[];
    registryIssues: number;
    refPathIssues: number;
    aggregate: Map<string, AggregateRow>;
}

function parseArgs(argv: readonly string[]): Map<string, string | boolean> {
    const out = new Map<string, string | boolean>();
    for (let i = 0; i < argv.length; i += 1) {
        const token = argv[i];
        if (token === undefined || !token.startsWith('--')) {
            continue;
        }
        const name = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
            out.set(name, next);
            i += 1;
        } else {
            out.set(name, true);
        }
    }
    return out;
}

/** 载体对应的后缀＝`runtime/data/registry.ts` 的 `matchesCarrier` 同一把尺（`tree` 那一类只认同载体的档）。 */
function matchesCarrier(base: string, carrier: string): boolean {
    return carrier === 'md' ? base.endsWith('.md') : base.endsWith('.json');
}

/** `scope: 'tree'` 的扫法＝`dirAbs` 整棵子树里同载体的档都算（口径照 `runtime/data/registry.ts` 的 `kindOf`：
 *  登记说子树就不看 `file` 那个名字·资产库是 `资产库/<库>/<区>/<档>.json` 这种多层的真源·不另发明一套递归）。
 *  按路径排序：同样输入同样输出（`--full` 的清单不靠目录遍历顺序）。 */
function filesInTree(dirAbs: string, carrier: string, found: string[], exclude: readonly string[], top: boolean): void {
    for (const item of readdirSync(dirAbs, { withFileTypes: true })) {
        const abs = path.join(dirAbs, item.name);
        if (item.isDirectory()) {
            // `exclude` 只比登记目录第一层的子目录名（不做通配·深层同名目录照扫）
            if (top && exclude.includes(item.name)) {
                continue;
            }
            filesInTree(abs, carrier, found, exclude, false);
        } else if (item.isFile() && matchesCarrier(item.name, carrier)) {
            found.push(abs);
        }
    }
}

/** 这一类登记在盘上实际对应哪些文件（`{chapter}` 占位按前后缀扫目录；`scope: 'tree'` 按子树递归扫）。 */
function filesOf(entry: DataFileEntryLike, dirAbs: string): string[] {
    if (!existsSync(dirAbs)) {
        return [];
    }
    if (entry.scope === 'tree') {
        const found: string[] = [];
        filesInTree(dirAbs, entry.carrier, found, entry.exclude ?? [], true);
        return found.sort();
    }
    if (!entry.file.includes('{chapter}')) {
        return existsSync(path.join(dirAbs, entry.file)) ? [path.join(dirAbs, entry.file)] : [];
    }
    const parts = entry.file.split('{chapter}');
    const prefix = parts[0] ?? '';
    const suffix = parts[1] ?? '';
    return readdirSync(dirAbs, { withFileTypes: true })
        .filter((item) => item.isFile() && item.name.startsWith(prefix) && item.name.endsWith(suffix))
        .map((item) => path.join(dirAbs, item.name));
}

/** 一条不符记进聚合表（`种类｜路径` 计数·留一个样本文件）。 */
function recordIssues(counters: AuditCounters, kind: string, rel: string, parsed: ParseResultLike): void {
    const issues = parsed.error?.issues ?? [];
    counters.badFiles.add(rel);
    for (const issue of issues) {
        const key = `${kind}｜${issue.path.join('.')}`;
        const row = counters.aggregate.get(key);
        if (row === undefined) {
            counters.aggregate.set(key, { count: 1, sample: rel, message: issue.message });
        } else {
            row.count += 1;
        }
    }
}

/** 登记与契约互为对账：登记里的写回口必须是契约表里的 POST；契约声明写哪一类，登记里就必须有这一类。
 *  这一项不靠人盯：新平台迁一个写回口就在登记里写一个，没迁的不写（不留假入口）。 */
function checkRegistryAgainstContract(project: ProjectFileLike, mod: ContractsModule, counters: AuditCounters): void {
    const methodByKey = new Map<string, string>();
    for (const row of mod.apiRowsByRoute) {
        methodByKey.set(row.key, row.method);
    }
    const registeredKinds = new Set<string>(project.dataFiles.map((entry) => entry.kind));
    // 不要求登记行的种类（负责人 2026-11-28 定）：`books`＝书目段已并入登记件本体（写的就是这一份）·
    // `prefs`＝偏好档归书籍项目侧（平台不登记不持有·按当前书目录约定名读写）。
    const unregisteredWriteKinds = new Set<string>(['books', 'prefs']);
    for (const entry of project.dataFiles) {
        const api = entry.writeApi;
        if (api === undefined) {
            continue;
        }
        if (!methodByKey.has(api)) {
            counters.registryIssues += 1;
            counters.badLines.push(`${entry.kind}：登记里的写回口「${api}」不在契约表里`);
        } else if (methodByKey.get(api) !== 'POST') {
            counters.registryIssues += 1;
            counters.badLines.push(`${entry.kind}：登记的写回口「${api}」不是 POST`);
        }
    }
    for (const row of mod.apiRowsByRoute) {
        if (row.method !== 'POST') {
            continue;
        }
        for (const kind of row.writes) {
            if (!registeredKinds.has(kind) && !unregisteredWriteKinds.has(kind)) {
                counters.registryIssues += 1;
                counters.badLines.push(`${row.key}：契约声明要写「${kind}」，但 平台登记.json 没登记这一类`);
            }
        }
    }
}

/** 找出件文里的浮点字面量（最多报三个）：只在**字符串外**扫——正文引文里的「他说: 1.5 倍速」不算浮点
 *  （旧正则拿含字符串的整份原文跑·一开写正文就会误报）。看的是原文不是解析后的值——`1.0` 解析后就成整数了。 */
function findFloatTokens(text: string): string[] {
    const found: string[] = [];
    const numberRe = /-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/y;
    let index = 0;
    let inString = false;
    let escaped = false;
    while (index < text.length) {
        const ch = text[index]!;
        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (ch === '\\') {
                escaped = true;
            } else if (ch === '"') {
                inString = false;
            }
            index += 1;
            continue;
        }
        if (ch === '"') {
            inString = true;
            index += 1;
            continue;
        }
        numberRe.lastIndex = index;
        const match = numberRe.exec(text);
        if (match === null) {
            index += 1;
            continue;
        }
        const token = match[0];
        if (/[.eE]/.test(token) && !found.includes(token)) {
            found.push(token);
            if (found.length >= 3) {
                break;
            }
        }
        index += token.length;
    }
    return found;
}

/** 判 5：`refs[].path` 的口径＝**从项目根算的完整文件路径**（posix 写法·带扩展名·不带 `../`·不指目录）。
 *  契约 `assetRefSchema.path` 与 `assetIndexRowSchema.path` 同一把尺（`资产库/<库>/<区>/<档>.md` 这种），可试点那 9 份里
 *  混出过四种写法（全路径／裸文件名／`../` 相对上级／省略库层的半截），裸名还撞出过歧义（`虚面.md` 道具库与组织库各一份）。
 *  这一道是给「批量转 JSON」那一步兜底的：一百多份靠人转必写歪，写歪的引用在索引与关系图上就是断边。
 *  合法顶层前缀从 `平台登记.json` 的登记里推（登记改了闸门跟着走·不在这里另写死一份清单）。 */
function refPathTopDirs(project: ProjectFileLike): Set<string> {
    const tops = new Set<string>();
    for (const entry of project.dataFiles) {
        const top = entry.dir === '.' ? entry.file : entry.dir.split('/')[0];
        if (typeof top === 'string' && top !== '') {
            tops.add(top);
        }
    }
    return tops;
}

/** 一条 `refs[].path` 的口径违规原因（全合规回空数组）。 */
function refPathViolations(value: string, tops: ReadonlySet<string>): string[] {
    const reasons: string[] = [];
    if (value.includes('..')) {
        reasons.push('含 ../（不许相对上级）');
    }
    if (value.endsWith('/')) {
        reasons.push('目录级（path 必须指到一份文件）');
    }
    if (!value.includes('/')) {
        reasons.push('裸文件名（必须从项目根算）');
    } else if (!tops.has(value.split('/')[0] ?? '')) {
        reasons.push('不是从项目根算（顶层不在 平台登记.json 登记里）');
    }
    if (!/\.(md|json)$/.test(value)) {
        reasons.push('不带 .md/.json 扩展名');
    }
    return reasons;
}

/** 扫一份件里所有 `path` 字段（`refs[].path` 与块级 `ref.path`）：口径违规与「目标不在盘上」都记进对账。 */
function checkRefPaths(
    raw: unknown,
    rel: string,
    tops: ReadonlySet<string>,
    projectRoot: string,
    counters: AuditCounters
): void {
    const seen = new WeakSet<object>();
    const walk = (node: unknown, pointer: string): void => {
        if (node === null || typeof node !== 'object' || seen.has(node)) {
            return;
        }
        seen.add(node);
        if (Array.isArray(node)) {
            node.forEach((item, index) => walk(item, `${pointer}[${index}]`));
            return;
        }
        for (const [key, value] of Object.entries(node)) {
            if (key === 'path' && typeof value === 'string') {
                const where = `${rel}｜${pointer}.path`;
                const reasons = refPathViolations(value, tops);
                if (reasons.length > 0) {
                    counters.refPathIssues += 1;
                    counters.badFiles.add(rel);
                    counters.badLines.push(`${where}：refs[].path 口径违规「${value}」——${reasons.join('；')}`);
                } else if (!existsSync(path.join(projectRoot, value))) {
                    counters.refPathIssues += 1;
                    counters.badFiles.add(rel);
                    counters.badLines.push(`${where}：refs[].path 指到盘上没有的档「${value}」`);
                }
                continue;
            }
            walk(value, `${pointer}.${key}`);
        }
    };
    walk(raw, '$');
}

async function main(): Promise<void> {
    const args = parseArgs(process.argv.slice(2));
    const projectRoot = args.get('project');
    if (typeof projectRoot !== 'string') {
        console.error('用法：node scripts/audit-data-contract.mts --project <小说项目根> [--full]');
        process.exitCode = 2;
        return;
    }
    const projectFileAbs = path.join(projectRoot, '平台登记.json');
    if (!existsSync(projectFileAbs)) {
        console.error(`项目根没有 平台登记.json：${projectRoot}`);
        process.exitCode = 2;
        return;
    }
    const project = JSON.parse(readFileSync(projectFileAbs, 'utf8')) as ProjectFileLike;
    const mod: ContractsModule = await loadContracts(root);
    const counters: AuditCounters = {
        checked: 0,
        skippedKinds: 0,
        absentKinds: 0,
        badFiles: new Set<string>(),
        badLines: [],
        registryIssues: 0,
        refPathIssues: 0,
        aggregate: new Map<string, AggregateRow>(),
    };
    checkRegistryAgainstContract(project, mod, counters);
    const tops = refPathTopDirs(project);
    for (const entry of project.dataFiles) {
        // 归档行不在读链里（5d）：不校它、不扫它（计入「跳过的种类」·文件留盘不删）
        if (entry.role === '归档') {
            counters.skippedKinds += 1;
            continue;
        }
        if (entry.carrier !== 'json') {
            counters.skippedKinds += 1;
            continue;
        }
        const schema = mod.dataFileSchemas[entry.kind];
        if (schema === undefined) {
            counters.skippedKinds += 1;
            counters.badLines.push(`${entry.kind}：登记里是 json 载体，但契约层没有这一类的 schema`);
            continue;
        }
        // 路径按登记行落在哪一棵扫：带 `{chapter}` 占位的章级行与标了 `book` 的书级行都在**书目录**下
        // （与 `ProjectHandle.dataDirAbs` 同一把尺：书建在仓外时这些行不在项目根里，只按根扫就会漏检）。
        const bases =
            entry.book === true || entry.file.includes('{chapter}') ? bookRootsOf(projectRoot, project) : [projectRoot];
        // `dir` 可以是登记件住处的相对路径，也可以是绝对目录（平台账落在仓内 `tmp/` 外的那些写法）：
        // 与 `ProjectHandle.absOf` 同一把尺（`path.resolve` 遇绝对路径就换根），这里用 `join` 会拼出 `D:/x/D:/y`。
        const found = bases.flatMap((base) => filesOf(entry, path.resolve(base, entry.dir)));
        if (found.length === 0) {
            counters.absentKinds += 1;
        }
        for (const fileAbs of found) {
            const rel = path.relative(projectRoot, fileAbs).split(path.sep).join('/');
            counters.checked += 1;
            const text = readFileSync(fileAbs, 'utf8');
            let raw: unknown;
            try {
                raw = JSON.parse(text);
            } catch (error) {
                counters.badFiles.add(rel);
                counters.badLines.push(`${rel}｜${entry.kind}：JSON 解析失败 ${String(error)}`);
                continue;
            }
            // 判 4：登记件里出现浮点数就报——`1.0` 在 JS 侧读成整数 1，两侧规范化出的字节不同，
            // 表现是「每笔写回都 409」（现场难查）。现在真实数据里 0 个，这道闸门是防「顺手存个 1.0」。
            const floatTokens = findFloatTokens(text);
            if (floatTokens.length > 0) {
                counters.badFiles.add(rel);
                counters.badLines.push(
                    `${rel}｜${entry.kind}：登记件里有浮点数（跨语言指纹会分叉）：${floatTokens.join('、')}`
                );
            }
            if (entry.kind === 'asset') {
                checkRefPaths(raw, rel, tops, projectRoot, counters);
                const wanted = (mod as { requiredSectionKeys?: (t: string) => string[] }).requiredSectionKeys;
                for (const issue of assetRowIssues(raw, rel, wanted)) {
                    counters.badFiles.add(rel);
                    counters.badLines.push(`${rel}｜asset：${issue}`);
                }
            }
            const parsed = schema.safeParse(raw);
            if (parsed.success === false) {
                recordIssues(counters, entry.kind, rel, parsed);
            }
        }
    }
    const rows = [...counters.aggregate.entries()].sort((a, b) => b[1].count - a[1].count);
    const showAll = args.get('full') === true;
    for (const [key, row] of rows.slice(0, showAll ? rows.length : 24)) {
        console.log(`✗ ${key} ×${row.count}｜${row.message}｜例 ${row.sample}`);
    }
    // 解析失败与浮点这类只进 `badLines`（不进按契约问题归类的聚合表）·有就要看得见，
    // 不然闸门报了却不印（`--full` 之外的默认输出会漏掉它们）。
    if (showAll || counters.badLines.length > 0 || counters.registryIssues > 0) {
        for (const line of counters.badLines) {
            console.log(`  ${line}`);
        }
    }
    console.log(
        `契约对平：读了 ${counters.checked} 份·不符 ${counters.badFiles.size} 份·不符点 ${counters.aggregate.size} 类·refs[].path 口径不符 ${counters.refPathIssues} 条·登记↔契约不符 ${counters.registryIssues} 处·无 json 契约或跳过的种类 ${counters.skippedKinds}·登记有但盘上没有 ${counters.absentKinds}（项目 ${project.id}）`
    );
    if (counters.badFiles.size > 0 || counters.registryIssues > 0) {
        process.exitCode = 1;
    }
}

void main();
