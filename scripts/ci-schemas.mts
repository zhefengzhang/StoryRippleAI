/** `schemas/` 生成与对平＝契约表与 schema 名单的可读对照（§三 3·不手写第二份文档）。
 *  使用时机：`npm run schemas` 重生成；`npm run ci:schemas` 对平（磁盘与契约不一致＝红）。
 *  限制：先把 `contracts` 连 zod 打成临时单件再 import（工作区别名 Node 不解析·zod 只此一份）；
 *        产物不带时间戳与顺序抖动（每次生成字节级一致·对平才有意义）。 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadContracts, type ContractsModule } from './contracts-loader.mts';

const root = path.resolve(import.meta.dirname, '..');
const schemasDir = path.join(root, 'schemas');

function safeName(text: string): string {
    return text.replace(/[\\/:*?"<>| ]/g, '-');
}

function render(json: unknown): string {
    return `${JSON.stringify(json, null, 2)}\n`;
}

function buildExpected(mod: ContractsModule): Map<string, string> {
    const files = new Map<string, string>();
    for (const row of mod.schemaCatalog) {
        const name = `${row.group}-${safeName(row.name)}.json`;
        files.set(name, render(mod.schemaToJsonSchema(row.schema)));
    }
    for (const row of mod.apiRowsByRoute) {
        const base = `端点-${row.method}-${safeName(row.route)}.json`;
        files.set(`${base}.request.json`, render(mod.schemaToJsonSchema(row.req)));
        files.set(`${base}.response.json`, render(mod.schemaToJsonSchema(row.res)));
    }
    const index = mod.schemaCatalog.map((row) => ({
        group: row.group,
        name: row.name,
        file: `${row.group}-${safeName(row.name)}.json`,
    }));
    files.set(
        '_索引.json',
        render({
            生成自: 'packages/contracts/src/{catalog,api,apiViews}.ts',
            名单: index,
            端点数: mod.apiRowsByRoute.length,
        })
    );
    return files;
}

async function main(): Promise<void> {
    const write = process.argv.includes('--write');
    const mod = await loadContracts(root);
    const expected = buildExpected(mod);
    const diffs: string[] = [];
    for (const [name, text] of expected) {
        const abs = path.join(schemasDir, name);
        let current: string | null = null;
        try {
            current = await readFile(abs, 'utf8');
        } catch {
            current = null;
        }
        if (current === text) {
            continue;
        }
        diffs.push(name);
        if (write) {
            await mkdir(schemasDir, { recursive: true });
            await writeFile(abs, text, 'utf8');
        }
    }
    if (diffs.length === 0) {
        console.log(`ci:schemas 对平通过：${expected.size} 份对照件与契约一致`);
        return;
    }
    const verb = write ? '已重生成' : '与契约不一致（跑 `npm run schemas` 重生成）';
    console.error(
        `ci:schemas ${verb}：${diffs.length} 份 → ${diffs.slice(0, 8).join('、')}${diffs.length > 8 ? '…' : ''}`
    );
    if (!write) {
        process.exitCode = 1;
    }
}

await main();
