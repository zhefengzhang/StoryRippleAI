/** `ci:arch` 的登记表对账部分（从 `ci-arch.mts` 拆出·同一道闸门的另一半）：
 *  契约表里登记的处理器与用例名必须真在；面板声明的切片与写回端点必须在名单里，
 *  契约里的写回口也必须被某个面板登记（写了没人用＝界面缺入口）（§十七 2：调用链从登记表可读）。
 *  使用时机：`ci-arch.mts` 在扫完依赖与行数后调这里；结论并进同一份 findings。
 *  限制：正则取声明（零依赖·不做 AST）——这里只判「登记得对不对」，不判语义。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** 契约表的表体文件（`api.ts` 只拼表·行按域分两份登记）——闸门扫这一组，不写死文件名。 */
function tableFiles(): readonly string[] {
    const dir = path.join(repoRoot, 'packages/contracts/src');
    return readdirSync(dir)
        .filter((name) => name === 'api.ts' || /^api[A-Z]\w*Rows\.ts$/.test(name))
        .map((name) => path.join(dir, name))
        .sort();
}

/** 与 `ci-arch.mts` 同形的一条结论（结构化兼容·两边共用一份形状·§十七 6）。 */
export interface RegistryFinding {
    file: string;
    line: number;
    message: string;
    level: 'error' | 'warn';
}

const repoRoot = path.resolve(import.meta.dirname, '..');

/** 契约表里登记的处理器必须真在（调用链从表里读·§十七 2）；用例名必须真导得出（D-21）。 */
export function checkContractHandlers(findings: RegistryFinding[]): void {
    const exported = collectExportedNames();
    for (const tableFile of tableFiles()) {
        checkOneTable(tableFile, exported, findings);
    }
}

/** 扫 `runtime`／`server` 的源码，收集导出的函数名与常量名（零依赖·不做 AST）。
 *  用例名写错、改名没跟上、或者根本没这一层——都在这里红。 */
function collectExportedNames(): Set<string> {
    const names = new Set<string>();
    for (const pkg of ['packages/runtime/src', 'packages/server/src']) {
        const dir = path.join(repoRoot, pkg);
        if (!existsSync(dir)) {
            continue;
        }
        for (const file of walkSourceFiles(dir)) {
            const text = readFileSync(file, 'utf8');
            for (const match of text.matchAll(/export (?:async )?function (\w+)/g)) {
                names.add(match[1]!);
            }
            for (const match of text.matchAll(/export (?:const|class) (\w+)/g)) {
                names.add(match[1]!);
            }
        }
    }
    return names;
}

/** 目录里的 `.ts` 源件（不跟符号链接·不钻隐藏目录）。 */
function walkSourceFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.') || entry.isSymbolicLink()) {
            continue;
        }
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...walkSourceFiles(abs));
        } else if (entry.isFile() && entry.name.endsWith('.ts')) {
            out.push(abs);
        }
    }
    return out;
}

/** 一份表体文件的处理器与用例名核对。 */
function checkOneTable(tableFile: string, exported: ReadonlySet<string>, findings: RegistryFinding[]): void {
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
        } else if (!exported.has(declared)) {
            findings.push({
                file: tableFile,
                line,
                level: 'error',
                message: `契约登记的用例「${declared}」在 runtime／server 里没导出（写错或改名没跟上＝调用链读不通）`,
            });
        }
    }
}

/** 面板登记与契约表互为对账：谁读哪片、谁写哪个口。 */
export function checkPanelRegistrations(files: string[], findings: RegistryFinding[]): void {
    const tableList = tableFiles();
    const slicesFile = path.join(repoRoot, 'packages/contracts/src/slices.ts');
    if (tableList.length === 0 || !existsSync(slicesFile)) {
        return;
    }
    const methodByKey = new Map<string, string>();
    let currentKey = '';
    for (const tableFile of tableList) {
        const apiText = readFileSync(tableFile, 'utf8');
        for (const match of apiText.matchAll(/(key|method):\s*'([^']+)'/g)) {
            if (match[1] === 'key') {
                currentKey = match[2]!;
            } else if (currentKey !== '') {
                methodByKey.set(currentKey, match[2]!);
            }
        }
    }
    const sliceText = readFileSync(slicesFile, 'utf8');
    const sliceBlock = /export const sliceKeys = \[([\s\S]*?)\]/.exec(sliceText);
    const sliceNames = new Set(
        sliceBlock === null ? [] : [...sliceBlock[1]!.matchAll(/'([^']+)'/g)].map((item) => item[1]!)
    );

    const writtenByPanels = new Set<string>();
    for (const file of files) {
        const rel = path.relative(repoRoot, file).split(path.sep).join('/');
        if (!rel.startsWith('packages/ui/src/') || rel === 'packages/ui/src/register.ts') {
            continue;
        }
        checkOnePanel(file, sliceNames, methodByKey, writtenByPanels, findings);
    }
    // 壳的写入方也算数：面板登记不是唯一的写入口·顶栏书库菜单（`shell/bookSwitch`／`bookPop`）、
    // 建书卡（`common/newBookCard`）、右栏会话（`shell/aiRailAsk`）都直接调 `requestApi('POST …')`。
    // 不纳入就会误报「界面缺入口」（实测误报三条：`POST /api/book`／`/api/sessions`／`/api/delivlog`）。
    // 口径：面板登记＝有意的入口声明（写错名字照样红）；源码里的实际调用＝补上壳那一类调用方·
    // 只用来判「这个写回口到底有没有人写」·不替代面板登记。
    checkShellWriters(files, methodByKey, writtenByPanels, findings);
    checkWriteEndpointsHavePanels(methodByKey, writtenByPanels, findings);
}

/** 一个面板文件的声明核对（拆出来是为了不把嵌套堆到五层·只看登记对不对）。 */
function checkOnePanel(
    file: string,
    sliceNames: ReadonlySet<string>,
    methodByKey: ReadonlyMap<string, string>,
    writtenByPanels: Set<string>,
    findings: RegistryFinding[]
): void {
    const text = readFileSync(file, 'utf8');
    if (!text.includes('PanelModule')) {
        return;
    }
    for (const field of ['slices', 'writes'] as const) {
        const pattern = new RegExp(`${field}:\\s*\\[([\\s\\S]*?)\\]`, 'g');
        for (const match of text.matchAll(pattern)) {
            const line = text.slice(0, match.index).split('\n').length;
            const items = [...match[1]!.matchAll(/'([^']+)'/g)].map((item) => item[1]!);
            for (const declared of items) {
                checkDeclaredName(file, line, field, declared, sliceNames, methodByKey, writtenByPanels, findings);
            }
        }
    }
}

/** 一条声明的名字对不对：切片名在名单里·写回端点在契约表里且是 POST。 */
function checkDeclaredName(
    file: string,
    line: number,
    field: 'slices' | 'writes',
    declared: string,
    sliceNames: ReadonlySet<string>,
    methodByKey: ReadonlyMap<string, string>,
    writtenByPanels: Set<string>,
    findings: RegistryFinding[]
): void {
    if (field === 'slices') {
        if (!sliceNames.has(declared)) {
            findings.push({
                file,
                line,
                level: 'error',
                message: `面板声明的切片「${declared}」不在切片名单里（切片名写错＝取不到数）`,
            });
        }
        return;
    }
    const method = methodByKey.get(declared);
    if (method === undefined) {
        findings.push({ file, line, level: 'error', message: `面板声明的写回端点「${declared}」不在契约表里` });
        return;
    }
    if (method !== 'POST') {
        findings.push({
            file,
            line,
            level: 'error',
            message: `面板把只读端点「${declared}」登记成 writes（writes 只装写回口）`,
        });
        return;
    }
    writtenByPanels.add(declared);
}

/** 源码里对写回口的实际调用（`requestApi('POST /api/x', …)`）：把面板之外的调用方（壳、共用件）也算成写入方。 */
function checkShellWriters(
    files: readonly string[],
    methodByKey: ReadonlyMap<string, string>,
    written: Set<string>,
    findings: RegistryFinding[]
): void {
    for (const file of files) {
        const rel = path.relative(repoRoot, file).split(path.sep).join('/');
        if (!rel.startsWith('packages/ui/src/') || rel === 'packages/ui/src/register.ts') {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        // 只认真实口名（`/api/<词>`）：`requestApi.ts` 头注里的示例写的是 `POST /api/…`·不能当调用算。
        for (const match of text.matchAll(/requestApi\(\s*['"](POST \/api\/[a-zA-Z][\w-]*)['"]/g)) {
            const key = match[1]!;
            const line = text.slice(0, match.index).split('\n').length;
            if (methodByKey.get(key) !== 'POST') {
                findings.push({
                    file,
                    line,
                    level: 'error',
                    message: `代码里调的写回口「${key}」不在契约表里（或不是 POST）——契约改名没跟上就是运行期 404`,
                });
                continue;
            }
            written.add(key);
        }
    }
}

/** 契约里的写回口必须有人写（面板登记或壳／共用件的实际调用）·两处都没有＝界面缺入口。 */
function checkWriteEndpointsHavePanels(
    methodByKey: ReadonlyMap<string, string>,
    written: Set<string>,
    findings: RegistryFinding[]
): void {
    for (const [key, method] of methodByKey) {
        if (method !== 'POST' || written.has(key)) {
            continue;
        }
        findings.push({
            file: path.join(repoRoot, 'packages/contracts/src/api.ts'),
            line: 1,
            level: 'warn',
            message: `契约里的写回口「${key}」没有任何面板登记要写它（界面缺入口）`,
        });
    }
}
