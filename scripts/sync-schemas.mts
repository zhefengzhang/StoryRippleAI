/** `npm run sync:schemas`＝把平台仓 `schemas/` 单向镜像一份到数据仓 `.schemas/`（§4 H：数据仓里的人／AI 不用切仓就能读到契约形状）。
 *  使用时机：`npm run sync:schemas -- --project "D:\\Work\\Git\\novel-platform"`（登记件住在平台仓根·§5 第 23 条）——契约重生成（`npm run schemas`）之后跑一次。
 *  限制：平台仓 `schemas/` 是唯一真源，目标里多出来的旧件一并删掉（镜像不是累加：契约删了字段、数据仓还留着旧对照件＝读的人被骗）；
 *        不挂进 `npm run ci`：闸门不往别的仓写文件（跑一次 ci 顺手改了数据仓＝意外副作用）；
 *        写盘＝同名临时件＋rename＋LF：脚本引不动 `@runtime` 的工作区别名（Node 不解析 tsconfig 的 paths），
 *        同一口径在脚本里写一份最小版（同 `init-project.mts:263-265`）。 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { walkFiles } from './fsOps.mts';

const root = path.resolve(import.meta.dirname, '..');
const schemasDir = path.join(root, 'schemas');
const targetName = '.schemas';

/** Windows 上目标件可能正被数据仓的会话读着：改名临时 `EPERM`，按退避重试（同 `atomicWriteLf` 的手法）。 */
const backoffMs: readonly number[] = [25, 50, 100, 200, 400];
const retryableCodes: readonly string[] = ['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'];

/** 命令行读数（照 `audit-data-contract.mts:43` 那一套：`--名 值` 取值、光 `--名` 记 true）。 */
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

function errorCode(error: unknown): string {
    return error instanceof Error && 'code' in error ? String((error as { code: unknown }).code) : '';
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}

/** 原子写：先写同名临时件再改名（半截件不会留在盘上·换行一律折成 LF）。 */
async function atomicWriteLf(absPath: string, text: string): Promise<void> {
    await mkdir(path.dirname(absPath), { recursive: true });
    const tempAbs = `${absPath}.tmp-${process.pid}-${Date.now()}`;
    await writeFile(tempAbs, text, 'utf8');
    let attempts = 0;
    for (;;) {
        attempts += 1;
        try {
            await rename(tempAbs, absPath);
            return;
        } catch (error) {
            if (!retryableCodes.includes(errorCode(error)) || attempts > backoffMs.length) {
                await rm(tempAbs, { force: true });
                throw error;
            }
            await sleep(backoffMs[attempts - 1] ?? 100);
        }
    }
}

/** 一个目录里的文件 → 相对这个目录的路径（`/` 分隔·镜像两边按同一条键比对）。 */
function relKey(dirAbs: string, abs: string): string {
    return path.relative(dirAbs, abs).split(path.sep).join('/');
}

/** 目标里源没有的目录整个删掉（镜像不留多余）；源里有的目录钻进去接着清。 */
async function pruneExtraDirs(dirAbs: string, srcDirs: ReadonlySet<string>): Promise<number> {
    let removed = 0;
    for (const entry of await readdir(dirAbs, { withFileTypes: true })) {
        if (!entry.isDirectory()) {
            continue;
        }
        const abs = path.join(dirAbs, entry.name);
        if (srcDirs.has(relKey(dirAbs, abs))) {
            removed += await pruneExtraDirs(abs, srcDirs);
            continue;
        }
        await rm(abs, { recursive: true, force: true });
        removed += 1;
    }
    return removed;
}

async function main(): Promise<void> {
    const args = parseArgs(process.argv.slice(2));
    const projectArg = args.get('project');
    if (typeof projectArg !== 'string') {
        console.error('用法：node scripts/sync-schemas.mts --project <小说项目根>');
        process.exitCode = 2;
        return;
    }
    const projectRoot = path.resolve(projectArg);
    // 认登记件再写：这一句挡住「把 `.schemas/` 镜像到某个不是小说项目的目录」
    if (!existsSync(path.join(projectRoot, '平台登记.json'))) {
        console.error(`项目根没有 平台登记.json：${projectRoot}`);
        process.exitCode = 2;
        return;
    }
    const srcFiles = existsSync(schemasDir)
        ? (await walkFiles(schemasDir)).map((abs) => relKey(schemasDir, abs)).sort()
        : [];
    if (srcFiles.length === 0) {
        // 源是空的＝生成侧出了错，这时候「镜像」会把数据仓那一份清空，所以先拦下
        console.error(`平台仓 schemas/ 里没有对照件：${schemasDir}（先跑 npm run schemas 生成）`);
        process.exitCode = 1;
        return;
    }
    const srcSet = new Set(srcFiles);
    const srcDirs = new Set(srcFiles.map((rel) => path.posix.dirname(rel)).filter((dir) => dir !== '.'));
    const targetDir = path.join(projectRoot, targetName);
    await mkdir(targetDir, { recursive: true });

    let written = 0;
    let same = 0;
    for (const rel of srcFiles) {
        const text = (await readFile(path.join(schemasDir, rel), 'utf8')).replace(/\r\n?/g, '\n');
        const abs = path.join(targetDir, rel);
        let current: string | null = null;
        try {
            current = await readFile(abs, 'utf8');
        } catch {
            current = null;
        }
        if (current === text) {
            same += 1;
            continue;
        }
        await atomicWriteLf(abs, text);
        written += 1;
    }

    let removed = 0;
    for (const abs of await walkFiles(targetDir)) {
        if (srcSet.has(relKey(targetDir, abs))) {
            continue;
        }
        await rm(abs, { force: true });
        removed += 1;
    }
    removed += await pruneExtraDirs(targetDir, srcDirs);

    console.log(`同步 ${srcFiles.length} 份 → ${targetDir}（新写 ${written}·原样 ${same}·清除 ${removed}）`);
}

await main();
