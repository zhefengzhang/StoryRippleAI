/** `npm run ci:arch`＝反膨胀的机械闸门（§7.3·不是测试）：依赖方向、单文件行数、源码里的豁免注释、运行时依赖名单。
 *  使用时机：每次提交前与 `npm run ci` 里跑；任何一条 error＝编译失败级红。
 *  限制：白名单与《架构设计计划》§五 的依赖图一字不差——改图先改这张表（`allowedByPackage`），别靠人盯；
 *        扫描用正则取 import 说明符（零依赖·够用），不做 AST：这里只判「引了谁」，不判语义；
 *        `scripts/*.mts` 是开发侧工具（不参与出码·可拿 devDependency），但仍过同一道命名与行数口径。 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { checkStyleTokens } from './ci-arch-css.mts';
import { checkFontScale } from './ci-arch-font.mts';
import { checkDependenciesField } from './ci-arch-deps.mts';
import { checkContractHandlers, checkPanelRegistrations } from './ci-arch-registry.mts';
import { checkContractDimensions } from './ci-arch-scope.mts';
import { checkRebuildGates } from './ci-arch-rebuild.mts';
import { checkEmbedProtocol } from './ci-arch-embed.mts';
import { checkMigratedClassNames } from './ci-arch-migrated.mts';
import { checkStyleSymbolClashes } from './ci-arch-symbol-clash.mts';
import { checkSelectorDots } from './ci-arch-selector-dot.mts';
import { checkDeadClassRefs } from './ci-arch-dead-ref.mts';
import { checkLiteralAllowlist } from './ci-arch-literal.mts';
import { checkOrphanClasses } from './ci-arch-orphan.mts';

const repoRoot = path.resolve(import.meta.dirname, '..');

const softLineLimit = 400;
const hardLineLimit = 600;
/** 样式件＝声明式清单（没有函数、没有依赖图·一条选择器一行）·同一道行数闸门按件类给两档：
 *  `.css` 软 600／硬 900，其余（`.ts`／`.mts`）软 400／硬 600。超软上限只提醒、超硬上限拦下。 */
const cssSoftLineLimit = 600;
const cssHardLineLimit = 900;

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
        } else if (name.endsWith('.ts') || name.endsWith('.mts') || name.endsWith('.css')) {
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

/** `packages/ui/src/` 下不属于任何一面屏的共享地基（谁都可以引，不算「兄弟面板」）。
 *  `runtime`：信号／作用域／建 DOM 这一层（M2 起的界面运行内核）。
 *  `spatial`：空间原语（锚定定位、拖拽把手）——只算矩形与尺寸，与哪一屏无关。
 *  两者与 `design-system` 同一档：它们是「怎样建界面」的地基，不是「哪一面屏的业务」。 */
const uiSharedDirs: readonly string[] = ['common', 'styles', 'design-system', 'runtime', 'spatial'];

/** 功能域目录名（`ui/<功能域>/...`）——面板不得引兄弟面板（§十七 1）。
 *  `common`／`styles`／`design-system`／`runtime`／`spatial` 是共享地基（不属于任何一面屏），谁都可以引。 */
function uiFeatureOf(rel: string): string | null {
    const rest = rel.slice('packages/ui/src/'.length);
    const head = rest.split('/')[0];
    // 直接挂在 `src/` 下的文件（入口与面板登记表）不是功能域，它们可以引任何功能域。
    if (!head || !rest.includes('/') || uiSharedDirs.includes(head)) {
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

/** 各包 `dependencies` 里声明过的第三方包（允许清单制·负责人 2026-11-24 改口径：声明过就能引，没声明才报错）。
 *  以 `package.json` 为唯一真相——依赖面仍是显式的，闸门不再硬编码「只有 zod」。 */
const declaredDependencyCache = new Map<Scope, readonly string[]>();

function declaredDependenciesOf(pkg: Scope): readonly string[] {
    const cached = declaredDependencyCache.get(pkg);
    if (cached !== undefined) {
        return cached;
    }
    const dir = pkg.startsWith('app-') ? `apps/${pkg.slice(4)}` : `packages/${pkg}`;
    const fileAbs = path.join(repoRoot, dir, 'package.json');
    const names = existsSync(fileAbs)
        ? Object.keys(
              (JSON.parse(readFileSync(fileAbs, 'utf8')) as { dependencies?: Record<string, string> }).dependencies ??
                  {}
          )
        : [];
    declaredDependencyCache.set(pkg, names);
    return names;
}

/** 一个说明符指的是哪个包（`zod`／`graphology/path`／`@scope/pkg/sub` 都折到包名）。 */
function packageNameOf(spec: string): string {
    const parts = spec.split('/');
    return spec.startsWith('@') ? parts.slice(0, 2).join('/') : (parts[0] ?? spec);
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
    if (!declaredDependenciesOf(pkg).includes(packageNameOf(spec))) {
        findings.push({
            file,
            line,
            level: 'error',
            message: `第三方 import「${spec}」——${pkg} 的 package.json dependencies 里没有声明这一条（依赖面必须显式）`,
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
    if (mine !== null && wanted !== undefined && !uiSharedDirs.includes(wanted) && wanted !== mine) {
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

/** 行数红线不开豁免：过渡期的老样式件同样要守——超标的按界面族切开（`scripts/split-legacy-css.mts`），
 *  而不是按行数机械分段、把「文件太大」换成「文件很多」（`docs/ui-rebuild-m5-plan.md` §2.2）。 */
function checkLineCounts(file: string, rel: string, text: string, findings: Finding[]): void {
    const lines = text.split('\n').length;
    const isCss = rel.endsWith('.css');
    const soft = isCss ? cssSoftLineLimit : softLineLimit;
    const hard = isCss ? cssHardLineLimit : hardLineLimit;
    if (lines > hard) {
        findings.push({ file, line: lines, level: 'error', message: `${rel} ${lines} 行 > 硬上限 ${hard}` });
    } else if (lines > soft) {
        findings.push({ file, line: lines, level: 'warn', message: `${rel} ${lines} 行 > 软上限 ${soft}` });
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

const wrappedGlobalStyleRe = /\bfunction\s+[A-Za-z0-9_$]+\s*\([^)]*\)[^{;]{0,120}\{[\s\S]{0,400}?\bglobalStyle\s*\(/g;
const wrappedArrowRe =
    /\bconst\s+[A-Za-z0-9_$]+\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::[^={]{0,80})?=>\s*\{?[\s\S]{0,240}?\bglobalStyle\s*\(/g;

/** 屏件里的 `globalStyle` 必须**在顶层直接调用**：把它包进本地函数再调，可能不进产物
 *  （实测 `shell/bookPop.css.ts` 里 16 条规则静默丢失，顶栏胶囊点开的书库菜单跑到左下角）。
 *  注意：`for` 循环里的直接调用不算（`read.css.ts` 的配色行、`plot.css.ts` 的列宽表都是这种写法）。
 *  过渡件（`packages/ui/src/styles/`）不受这一条：那里的 `atLegacy` 包装实测出码，
 *  而且那一层 M5-4／M5-5 要整体清空，不在这里加约束。 */
function checkGlobalStyleAtTopLevel(file: string, rel: string, text: string, findings: Finding[]): void {
    if (!rel.endsWith('.css.ts') || rel.startsWith('packages/ui/src/styles/')) {
        return;
    }
    for (const match of text.matchAll(wrappedGlobalStyleRe)) {
        findings.push({
            file,
            line: text.slice(0, match.index).split('\n').length,
            level: 'error',
            message:
                '把 `globalStyle` 包在本地函数里调用——它可能不进产物（实测 16 条规则静默丢失）。' +
                '改成顶层直接调用（口径见 AGENTS.md）。',
        });
    }
    for (const match of text.matchAll(wrappedArrowRe)) {
        findings.push({
            file,
            line: text.slice(0, match.index).split('\n').length,
            level: 'error',
            message:
                '把 `globalStyle` 包在本地箭头函数里调用——它可能不进产物（实测 16 条规则静默丢失）。' +
                '改成顶层直接调用（口径见 AGENTS.md）。',
        });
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
        checkGlobalStyleAtTopLevel(file, rel, text, findings);
    }
    checkDependenciesField(findings);
    checkContractHandlers(findings);
    checkPanelRegistrations(files, findings);
    checkContractDimensions(findings);
    checkStyleTokens(findings);
    checkFontScale(findings);
    checkRebuildGates(findings);
    checkEmbedProtocol(findings);
    checkMigratedClassNames(findings);
    checkStyleSymbolClashes(files, findings);
    checkSelectorDots(files, findings);
    checkDeadClassRefs(files, findings);
    checkLiteralAllowlist(files, findings);
    checkOrphanClasses(files, findings);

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
