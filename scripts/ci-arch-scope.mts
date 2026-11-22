/** `ci:arch` 的契约维度闸门（判 1／判 2／判 6）：
 *  1) 每条端点行必须登记 `scope`（按项目／按章），且与生成物 `schemas/端点-*.request.json` 里有没有 `chapter` 字段对账；
 *  2) 每条写回端点（POST）的 request 生成物必须同时有 `rev` 与 `force`（写回协议统一·粒度可以不同）；
 *  3) 「改哪件→刷哪片」映射里的每个切片名，必须被**恰好一条** GET 行声明（没人能取的切片＝事件噪音；被两条声明＝取数源由书写顺序决定·C-03）；
 *  4) 切片名单与 `sliceTypes.ts` 的形状表必须互相覆盖（面板取一片要能推出形状）。
 *  使用时机：`ci-arch.mts` 调 `checkContractDimensions(findings)`。
 *  限制：正则取声明（零依赖·不做 AST）；生成物缺失只报 warn（先跑 `npm run schemas` 再判红）。 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { RegistryFinding } from './ci-arch-registry.mts';

const repoRoot = path.resolve(import.meta.dirname, '..');
const contractsDir = path.join(repoRoot, 'packages/contracts/src');
const schemasDir = path.join(repoRoot, 'schemas');

interface TableRow {
    key: string;
    method: string;
    route: string;
    body: string;
    line: number;
    file: string;
}

/** 表体文件＝`api.ts` 与 `api*Rows.ts`（表体分两份登记·这里跟着走，不写死文件名）。 */
function tableFiles(): readonly string[] {
    return readdirSync(contractsDir)
        .filter((name) => /^api([A-Z]\w*Rows)?\.ts$/.test(name))
        .map((name) => path.join(contractsDir, name));
}

/** 把一份表体文件切成行对象（`key: 'GET /api/x',` 到下一条 `key:` 之间算一行）。 */
function rowsOfTable(file: string): TableRow[] {
    const text = readFileSync(file, 'utf8');
    const marks = [...text.matchAll(/key: '([A-Z]+) (\/api\/[^']+)',/g)];
    const rows: TableRow[] = [];
    for (let index = 0; index < marks.length; index += 1) {
        const mark = marks[index]!;
        const next = marks[index + 1];
        rows.push({
            key: `${mark[1]} ${mark[2]}`,
            method: mark[1]!,
            route: mark[2]!,
            body: text.slice(mark.index, next?.index ?? text.length),
            line: text.slice(0, mark.index).split('\n').length,
            file,
        });
    }
    return rows;
}

/** 生成物里的 request JSON（不存在＝null·调用侧报 warn）。 */
function requestShape(row: TableRow): Record<string, unknown> | null {
    const name = `端点-${row.method}-${row.route.replace(/\//g, '-')}.json.request.json`;
    const abs = path.join(schemasDir, name);
    if (!existsSync(abs)) {
        return null;
    }
    return JSON.parse(readFileSync(abs, 'utf8')) as Record<string, unknown>;
}

function propertyNames(shape: Record<string, unknown> | null): Set<string> {
    const properties = shape === null ? undefined : (shape['properties'] as Record<string, unknown> | undefined);
    return new Set(properties === undefined ? [] : Object.keys(properties));
}

function checkScope(rows: TableRow[], findings: RegistryFinding[]): void {
    for (const row of rows) {
        const scopeMatch = /scope: '(project|chapter)'/.exec(row.body);
        if (scopeMatch === null) {
            findings.push({
                file: row.file,
                line: row.line,
                level: 'error',
                message: `端点行「${row.key}」没登记 scope（判 1：按项目还是按章要从契约表里读）`,
            });
            continue;
        }
        const scope = scopeMatch[1]!;
        const shape = requestShape(row);
        if (shape === null) {
            findings.push({
                file: row.file,
                line: row.line,
                level: 'warn',
                message: `端点「${row.key}」没有 request 生成物（跑 npm run schemas 再对账）`,
            });
            continue;
        }
        const hasChapter = propertyNames(shape).has('chapter');
        if (hasChapter && scope !== 'chapter') {
            findings.push({
                file: row.file,
                line: row.line,
                level: 'error',
                message: `端点「${row.key}」的 scope 写成 ${scope}，但生成物里有 chapter 字段（按章端点要标 scope: 'chapter'）`,
            });
        }
        if (!hasChapter && scope === 'chapter') {
            findings.push({
                file: row.file,
                line: row.line,
                level: 'error',
                message: `端点「${row.key}」的 scope 写成 chapter，但生成物里没有 chapter 字段（入参没有章号＝不是按章）`,
            });
        }
    }
}

function checkWriteProtocol(rows: TableRow[], findings: RegistryFinding[]): void {
    for (const row of rows) {
        if (row.method !== 'POST') {
            continue;
        }
        const shape = requestShape(row);
        if (shape === null) {
            continue;
        }
        const names = propertyNames(shape);
        for (const field of ['rev', 'force'] as const) {
            if (!names.has(field)) {
                findings.push({
                    file: row.file,
                    line: row.line,
                    level: 'error',
                    message: `写回端点「${row.key}」的入参没有 ${field}（判 2：写回协议统一——实体指纹与「仍要写入」每个写回口都要有）`,
                });
            }
        }
    }
}

/** 映射取值必须被恰好一条 GET 行声明；切片名单与形状表互相覆盖。 */
function checkSliceWiring(rows: TableRow[], findings: RegistryFinding[]): void {
    interface Declaration {
        count: number;
        keys: string[];
        file: string;
        line: number;
    }
    const declaredByGet = new Map<string, Declaration>();
    for (const row of rows) {
        if (row.method !== 'GET') {
            continue;
        }
        const block = /slices: \[([\s\S]*?)\]/.exec(row.body);
        for (const match of block?.[1]?.matchAll(/'([^']+)'/g) ?? []) {
            const name = match[1]!;
            const hit = declaredByGet.get(name);
            if (hit === undefined) {
                declaredByGet.set(name, { count: 1, keys: [row.key], file: row.file, line: row.line });
            } else {
                hit.count += 1;
                hit.keys.push(row.key);
            }
        }
    }
    for (const [name, hit] of declaredByGet) {
        if (hit.count > 1) {
            findings.push({
                file: hit.file,
                line: hit.line,
                level: 'error',
                message: `切片「${name}」被 ${hit.count} 条 GET 行声明（${hit.keys.join('、')}）——取数端点实际由书写顺序决定（判 1·与 D-01 同一类）。只读单件／单拍的端点不是切片生产者，请写 slices: []`,
            });
        }
    }

    const slicesFile = path.join(contractsDir, 'slices.ts');
    if (!existsSync(slicesFile)) {
        return;
    }
    const text = readFileSync(slicesFile, 'utf8');
    const sliceBlock = /export const sliceKeys = \[([\s\S]*?)\]/.exec(text);
    const sliceNames = new Set(
        sliceBlock === null ? [] : [...sliceBlock[1]!.matchAll(/'([^']+)'/g)].map((item) => item[1]!)
    );
    const mapBlock = /const slicesOfDataFileByKind[^=]*= \{([\s\S]*?)\n\};/.exec(text);
    if (mapBlock !== null) {
        for (const entry of mapBlock[1]!.matchAll(/(\w+): \[([\s\S]*?)\]/g)) {
            for (const value of entry[2]!.matchAll(/'([^']+)'/g)) {
                const slice = value[1]!;
                if (!sliceNames.has(slice)) {
                    findings.push({
                        file: slicesFile,
                        line: text.slice(0, mapBlock.index + entry.index).split('\n').length,
                        level: 'error',
                        message: `数据件「${entry[1]}」映射到切片「${slice}」，但切片名单里没有这一片`,
                    });
                }
                if (!declaredByGet.has(slice)) {
                    findings.push({
                        file: slicesFile,
                        line: text.slice(0, mapBlock.index + entry.index).split('\n').length,
                        level: 'error',
                        message: `映射里的切片「${slice}」没有任何 GET 端点声明它（判 6：取不到的切片＝事件噪音与误导）`,
                    });
                }
            }
        }
    }

    const typesFile = path.join(contractsDir, 'sliceTypes.ts');
    if (!existsSync(typesFile)) {
        findings.push({
            file: slicesFile,
            line: 1,
            level: 'error',
            message: '缺 sliceTypes.ts（切片→形状的那一份登记）',
        });
        return;
    }
    const typesText = readFileSync(typesFile, 'utf8');
    const mapTypes = /export interface SliceTypeMap \{([\s\S]*?)\n\}/.exec(typesText);
    const typed = new Set(
        mapTypes === null ? [] : [...mapTypes[1]!.matchAll(/^\s{4}(\w+):/gm)].map((match) => match[1]!)
    );
    for (const slice of sliceNames) {
        if (!typed.has(slice)) {
            findings.push({
                file: typesFile,
                line: 1,
                level: 'error',
                message: `切片「${slice}」没在 SliceTypeMap 里点到形状（面板取这一片推不出类型）`,
            });
        }
    }
    for (const slice of typed) {
        if (!sliceNames.has(slice)) {
            findings.push({
                file: typesFile,
                line: 1,
                level: 'error',
                message: `SliceTypeMap 里的「${slice}」不在切片名单里（两处名单要同源）`,
            });
        }
    }
}

/** 三条维度闸门的入口。 */
export function checkContractDimensions(findings: RegistryFinding[]): void {
    const rows: TableRow[] = [];
    for (const file of tableFiles()) {
        rows.push(...rowsOfTable(file));
    }
    if (rows.length === 0) {
        return;
    }
    checkScope(rows, findings);
    checkWriteProtocol(rows, findings);
    checkSliceWiring(rows, findings);
}
