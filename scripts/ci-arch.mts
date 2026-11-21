/** `npm run ci:arch`＝反膨胀的机械闸门（§7.3·不是测试）：依赖方向、单文件行数、源码里的豁免注释、运行时依赖名单。
 *  使用时机：每次提交前与 `npm run ci` 里跑；任何一条 error＝编译失败级红。
 *  限制：白名单与《架构设计计划》§五 的依赖图一字不差——改图先改这张表（`allowedByPackage`），别靠人盯；
 *        扫描用正则取 import 说明符（零依赖·够用），不做 AST：这里只判「引了谁」，不判语义；
 *        `scripts/*.mts` 是开发侧工具（不参与出码·可拿 devDependency），但仍过同一道命名与行数口径。 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');

const softLineLimit = 400;
const hardLineLimit = 600;

type PackageName = 'contracts' | 'runtime' | 'server' | 'ui' | 'app-platform' | 'app-plugin';
type Scope = PackageName | 'scripts';

/** 包归属 → 允许的跨包入口（只允许包入口·§五 铁律）。写成行＋查表：包名（`app-platform`）是数据不是标识符。 */
const allowedRows: readonly { pkg: Scope; aliases: readonly string[] }[] = [
    { pkg: 'contracts', aliases: ['@contracts'] },
    { pkg: 'runtime', aliases: ['@contracts', '@runtime'] },
    { pkg: 'server', aliases: ['@contracts', '@runtime', '@server'] },
    { pkg: 'ui', aliases: ['@contracts', '@ui'] },
    { pkg: 'app-platform', aliases: ['@contracts', '@runtime', '@server', '@ui'] },
    { pkg: 'app-plugin', aliases: ['@contracts'] },
    { pkg: 'scripts', aliases: ['@contracts', '@runtime', '@server', '@ui'] },
];
const allowedByPackage = new Map<Scope, readonly string[]>(allowedRows.map((row) => [row.pkg, row.aliases]));

/** `runtime` 内部四层的合法方向（§五 图：core 谁都不引，infra 只引 core）。 */
const runtimeLayers = ['core', 'domain', 'data', 'infra'] as const;
type RuntimeLayer = (typeof runtimeLayers)[number];
const runtimeAllowed: Record<RuntimeLayer, readonly RuntimeLayer[]> = {
    core: [],
    domain: ['core'],
    data: ['core', 'domain', 'infra'],
    infra: ['core'],
};

/** 包别名 → 包归属（跨包只准引这一行的入口）。 */
const aliasRows: readonly { alias: string; pkg: PackageName }[] = [
    { alias: '@contracts', pkg: 'contracts' },
    { alias: '@runtime', pkg: 'runtime' },
    { alias: '@server', pkg: 'server' },
    { alias: '@ui', pkg: 'ui' },
];
const entryByAlias = new Map<string, PackageName>(aliasRows.map((row) => [row.alias, row.pkg]));
const packageAliases: readonly string[] = aliasRows.map((row) => row.alias);

/** 一条扫描结论：哪个文件第几行、什么问题、什么级别（error＝红·warn＝黄）。 */
interface Finding {
    file: string;
    line: number;
    message: string;
    level: 'error' | 'warn';
}

function listSourceFiles(dirAbs: string, into: string[] = []): string[] {
    if (!existsSync(dirAbs)) {
        return into;
    }
    for (const name of readdirSync(dirAbs)) {
        const abs = path.join(dirAbs, name);
        if (statSync(abs).isDirectory()) {
            listSourceFiles(abs, into);
        } else if (name.endsWith('.ts') || name.endsWith('.mts')) {
            into.push(abs);
        }
    }
    return into;
}

function collectFiles(): string[] {
    const files: string[] = [];
    for (const pkg of ['contracts', 'runtime', 'server', 'ui']) {
        listSourceFiles(path.join(repoRoot, 'packages', pkg, 'src'), files);
    }
    for (const app of ['platform', 'plugin']) {
        listSourceFiles(path.join(repoRoot, 'apps', app, 'src'), files);
    }
    listSourceFiles(path.join(repoRoot, 'scripts'), files);
    return files;
}

function packageOf(rel: string): Scope | null {
    if (rel.startsWith('packages/contracts/')) {
        return 'contracts';
    }
    if (rel.startsWith('packages/runtime/')) {
        return 'runtime';
    }
    if (rel.startsWith('packages/server/')) {
        return 'server';
    }
    if (rel.startsWith('packages/ui/')) {
        return 'ui';
    }
    if (rel.startsWith('apps/platform/')) {
        return 'app-platform';
    }
    if (rel.startsWith('apps/plugin/')) {
        return 'app-plugin';
    }
    if (rel.startsWith('scripts/')) {
        return 'scripts';
    }
    return null;
}

function runtimeLayerOf(rel: string): RuntimeLayer | null {
    const rest = rel.slice('packages/runtime/src/'.length);
    const head = rest.split('/')[0];
    return (runtimeLayers as readonly string[]).includes(head ?? '') ? (head as RuntimeLayer) : null;
}

/** 功能域目录名（`ui/<功能域>/...`）——面板不得引兄弟面板（§十七 1）。 */
function uiFeatureOf(rel: string): string | null {
    const rest = rel.slice('packages/ui/src/'.length);
    const head = rest.split('/')[0];
    // 直接挂在 `src/` 下的文件（入口与面板登记表）不是功能域，它们可以引任何功能域。
    if (!head || !rest.includes('/') || head === 'common' || head === 'styles') {
        return null;
    }
    return head;
}

/** 入口件（`runtime.ts`·`core/core.ts` 这种「层名＝文件名」的门面）要聚合子树，允许 `./*`；别处一律走包别名。 */
function isEntryFile(rel: string): boolean {
    const dir = path.posix.dirname(rel);
    const base = path.posix.basename(rel).replace(/\.m?ts$/, '');
    return path.posix.basename(dir) === base || dir.endsWith('/src');
}

const importRe = /(?:from\s*|import\s*|export\s+\*\s+from\s*)(['"])([^'"]+)\1/g;

function specifiersOf(text: string): { spec: string; line: number }[] {
    const found: { spec: string; line: number }[] = [];
    for (const match of text.matchAll(importRe)) {
        const spec = match[2];
        if (spec === undefined) {
            continue;
        }
        found.push({ spec, line: text.slice(0, match.index).split('\n').length });
    }
    return found;
}

function checkNodeImport(pkg: PackageName, rel: string, line: number, file: string, findings: Finding[]): void {
    const layer = pkg === 'runtime' ? runtimeLayerOf(rel) : null;
    if (layer === 'core' || layer === 'domain') {
        findings.push({
            file,
            line,
            level: 'error',
            message: `${rel}（runtime/${layer}）出现 \`node:\` import——这两层必须环境无关（§五 铁律）`,
        });
        return;
    }
    if (pkg === 'contracts' || pkg === 'ui') {
        findings.push({ file, line, level: 'error', message: `${rel} 不得出现 \`node:\` import（${pkg} 侧环境无关）` });
    }
}

function checkPlainImport(
    pkg: PackageName,
    rel: string,
    spec: string,
    line: number,
    file: string,
    findings: Finding[]
): void {
    const relative = spec === '.' || spec === '..' || spec.startsWith('./') || spec.startsWith('../');
    if (relative) {
        const upward = spec === '..' || spec.startsWith('../');
        const crossesDir = !upward && spec.slice(2).includes('/');
        if (upward || (crossesDir && !isEntryFile(rel))) {
            findings.push({
                file,
                line,
                level: 'error',
                message: `相对导入「${spec}」——同目录只用 \`./x\`，入口件才允许 \`./子目录/x\`，其余跨目录走包别名（§7.1）`,
            });
        }
        return;
    }
    if (pkg !== 'contracts' || spec !== 'zod') {
        findings.push({
            file,
            line,
            level: 'error',
            message: `第三方 import「${spec}」——运行时依赖有且仅有 zod（裁决 ①）`,
        });
    }
}

function checkRuntimeLayerImport(rel: string, spec: string, line: number, file: string, findings: Finding[]): void {
    const layer = runtimeLayerOf(rel);
    const wanted = spec.split('/')[1];
    const targetLayer = (runtimeLayers as readonly string[]).includes(wanted ?? '') ? (wanted as RuntimeLayer) : null;
    if (
        layer !== null &&
        targetLayer !== null &&
        targetLayer !== layer &&
        !runtimeAllowed[layer].includes(targetLayer)
    ) {
        findings.push({
            file,
            line,
            level: 'error',
            message: `runtime/${layer} → runtime/${targetLayer} 方向违例（§五 图）`,
        });
    }
}

function checkUiPanelImport(rel: string, spec: string, line: number, file: string, findings: Finding[]): void {
    const mine = uiFeatureOf(rel);
    const wanted = spec.split('/')[1];
    if (mine !== null && wanted !== undefined && wanted !== 'common' && wanted !== mine) {
        findings.push({
            file,
            line,
            level: 'error',
            message: `面板 ${mine} import 兄弟面板 ${wanted}——跨面板只走事件与切片（§十七 1）`,
        });
    }
}

function checkAliasImport(
    pkg: PackageName,
    rel: string,
    spec: string,
    line: number,
    file: string,
    findings: Finding[]
): void {
    const target = spec.split('/')[0]!;
    const targetPkg = entryByAlias.get(target);
    if (targetPkg === undefined) {
        return;
    }
    if (targetPkg !== pkg) {
        const allowed = allowedByPackage.get(pkg) ?? [];
        if (!allowed.includes(target)) {
            findings.push({
                file,
                line,
                level: 'error',
                message: `${pkg} 不得 import ${target}（依赖方向白名单·§五）`,
            });
            return;
        }
        if (spec !== target) {
            findings.push({
                file,
                line,
                level: 'error',
                message: `跨包只 import 包入口：「${spec}」伸手进了 ${targetPkg} 的内部文件（§五 铁律）`,
            });
        }
        return;
    }
    if (pkg === 'runtime') {
        checkRuntimeLayerImport(rel, spec, line, file, findings);
    } else if (pkg === 'ui') {
        checkUiPanelImport(rel, spec, line, file, findings);
    }
}

function checkDependencies(file: string, rel: string, text: string, findings: Finding[]): void {
    const pkg = packageOf(rel);
    if (pkg === null || pkg === 'scripts') {
        return;
    }
    for (const { spec, line } of specifiersOf(text)) {
        if (spec.startsWith('node:')) {
            checkNodeImport(pkg, rel, line, file, findings);
            continue;
        }
        if (!packageAliases.some((alias) => spec.startsWith(alias))) {
            checkPlainImport(pkg, rel, spec, line, file, findings);
            continue;
        }
        checkAliasImport(pkg, rel, spec, line, file, findings);
    }
}

function checkLineCounts(file: string, rel: string, text: string, findings: Finding[]): void {
    const lines = text.split('\n').length;
    if (lines > hardLineLimit) {
        findings.push({ file, line: lines, level: 'error', message: `${rel} ${lines} 行 > 硬上限 ${hardLineLimit}` });
    } else if (lines > softLineLimit) {
        findings.push({ file, line: lines, level: 'warn', message: `${rel} ${lines} 行 > 软上限 ${softLineLimit}` });
    }
}

/* 扫描器自己也在被扫的目录里：标记拆成两段写，免得本文件自撞（豁免注释只准出现在配置与生成物·§7.2）。 */
const forbiddenMarks = ['eslint' + '-disable', '@ts-' + 'ignore', '@ts-' + 'expect-' + 'error', '@ts-' + 'nocheck'];
const forbiddenCommentRe = new RegExp(
    '(' + forbiddenMarks.map((mark) => mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')',
    'g'
);

function checkForbiddenComments(file: string, rel: string, text: string, findings: Finding[]): void {
    for (const match of text.matchAll(forbiddenCommentRe)) {
        findings.push({
            file,
            line: text.slice(0, match.index).split('\n').length,
            level: 'error',
            message: `${rel} 源码里出现豁免注释「${match[1]}」——只有配置文件与生成物允许（§7.2）`,
        });
    }
}

/** 各包 `package.json` 的运行时依赖名单：只准 zod，且版本必须锁死（不用 ^～）。 */
function checkDependenciesField(findings: Finding[]): void {
    for (const pkg of ['contracts', 'runtime', 'server', 'ui', 'app-platform', 'app-plugin']) {
        const dir = pkg.startsWith('app-') ? `apps/${pkg.slice(4)}` : `packages/${pkg}`;
        const fileAbs = path.join(repoRoot, dir, 'package.json');
        if (!existsSync(fileAbs)) {
            continue;
        }
        const parsed = JSON.parse(readFileSync(fileAbs, 'utf8')) as { dependencies?: Record<string, string> };
        const deps = parsed.dependencies ?? {};
        for (const [name, version] of Object.entries(deps)) {
            if (name !== 'zod') {
                findings.push({
                    file: fileAbs,
                    line: 1,
                    level: 'error',
                    message: `${dir} 的运行时依赖「${name}」——运行时只有 zod 一条（裁决 ①）`,
                });
            } else if (!/^\d+\.\d+\.\d+$/.test(version)) {
                findings.push({
                    file: fileAbs,
                    line: 1,
                    level: 'error',
                    message: `zod 版本必须锁死（不用 ^～）：当前「${version}」`,
                });
            }
        }
    }
}

/** 契约表里登记的处理器必须真在（调用链从表里读·§十七 2）；表由 `contracts` 生成后在此核对。 */
function checkContractHandlers(findings: Finding[]): void {
    const tableFile = path.join(repoRoot, 'packages/contracts/src/api.ts');
    if (!existsSync(tableFile)) {
        return;
    }
    const text = readFileSync(tableFile, 'utf8');
    for (const match of text.matchAll(/handler:\s*['"]([^'"]+)['"]/g)) {
        const declared = match[1]!;
        const line = text.slice(0, match.index).split('\n').length;
        if (!existsSync(path.join(repoRoot, declared))) {
            findings.push({ file: tableFile, line, level: 'error', message: `契约登记的处理器不存在：${declared}` });
        }
    }
    for (const match of text.matchAll(/usecase:\s*['"]([^'"]+)['"]/g)) {
        const declared = match[1]!;
        const line = text.slice(0, match.index).split('\n').length;
        if (declared.length === 0) {
            findings.push({ file: tableFile, line, level: 'error', message: '契约登记缺用例名（调用链要能从表里读）' });
        }
    }
}

function main(): void {
    const findings: Finding[] = [];
    const files = collectFiles();
    for (const file of files) {
        const rel = path.relative(repoRoot, file).split(path.sep).join('/');
        const text = readFileSync(file, 'utf8');
        checkDependencies(file, rel, text, findings);
        checkLineCounts(file, rel, text, findings);
        checkForbiddenComments(file, rel, text, findings);
    }
    checkDependenciesField(findings);
    checkContractHandlers(findings);

    const errors = findings.filter((finding) => finding.level === 'error');
    const warns = findings.filter((finding) => finding.level === 'warn');
    for (const finding of findings) {
        const where = `${path.relative(repoRoot, finding.file).split(path.sep).join('/')}:${finding.line}`;
        if (finding.level === 'error') {
            console.error(`✗ ${where} ${finding.message}`);
        } else {
            console.warn(`! ${where} ${finding.message}`);
        }
    }
    console.error(`ci:arch 扫了 ${files.length} 个源文件：error ${errors.length}·warn ${warns.length}`);
    if (errors.length > 0) {
        process.exitCode = 1;
    }
}

main();
