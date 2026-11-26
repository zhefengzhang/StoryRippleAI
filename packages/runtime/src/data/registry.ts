/** 数据件登记索引：把 `项目.json` 的 `dataFiles[]` 折成「绝对路径 ↔ kind」双向表（§8.1 §8.5）。
 *  使用时机：写回白名单（不在表里的路径＝403）、watcher 扫盘目录清单、事件流「改了这个文件→刷哪些片」。
 *  限制：登记与实际文件对平才算完（§十五 风饩 5）——本文件只解释登记，不猜路径。
 *  多书（P6）：目录不预先钉死，每次按当前书现算（`handle.dataDirAbs`）；切书后只要重挂监听（`watcher.stop(); start()`）。 */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isChapterName, type ChapterName, type DataFileEntry, type DataFileKind, type ProjectFile } from '@contracts';
import type { ProjectHandle } from '@runtime/infra';

/** 登记索引：路径 ↔ kind 双向可查，写回白名单与 watcher 都读它。 */
export interface DataRegistry {
    readonly entries: readonly DataFileEntry[];
    /** 这个绝对路径属于登记里的哪一类？不在登记内＝null（写回即拒）。
     *  先认登记行的具名/占位写法（`dir` 的直接子文件），再认 `scope: 'tree'` 那一类的子树。 */
    kindOf(absPath: string): DataFileKind | null;
    /** 该去监听哪些目录（绝对路径）·`recursive` 只对登记为 `tree` 的那一类打开（B-03：
     *  不写这一项就会把 `dir: '.'` 的根目录递归挂上·项目根几千份档与 `.git` 全进监听集）。 */
    watchedDirs(): readonly WatchedDir[];
    /** 这一类带 `{chapter}` 的数据件在盘上实际有哪些章名（按登记目录扫·章号降序）。 */
    chaptersOf(kind: DataFileKind): readonly ChapterName[];
}

/** 内部编译结果：登记条目 → 精确文件名或 `{chapter}` 匹配式（目录不在这一处钉死：
 *  章级行按当前书目录现算＝`handle.dataDirAbs(entry)`，切书后登记索引不用重建）。 */
interface CompiledEntry {
    entry: DataFileEntry;
    /** 精确文件名（无占位）或按 `{chapter}` 编译出的匹配式。 */
    exactName: string | null;
    pattern: RegExp | null;
    /** 这一类在盘上是单件还是子树（登记里的 `scope`）。 */
    scope: 'file' | 'tree';
}

/** 一个要监听的登记目录·`recursive` 只对 `tree` 那一类打开。 */
export interface WatchedDir {
    dirAbs: string;
    recursive: boolean;
}

function insideDir(abs: string, dirAbs: string): boolean {
    return abs.startsWith(dirAbs + path.sep) && abs !== dirAbs;
}

function escapeForRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 章名排序：`第N章` 按 N 降序（最新的在前），`序章` 排末；逐章清单与章况总览共用同一个排序（§十七 3）。 */
export function compareChapterDesc(a: string, b: string): number {
    const numOf = (name: string): number => {
        const digits = /^第(\d+)章$/.exec(name)?.[1];
        return digits === undefined ? -1 : Number(digits);
    };
    return numOf(b) - numOf(a);
}

function compile(entry: DataFileEntry): CompiledEntry {
    const scope: 'file' | 'tree' = entry.scope ?? 'file';
    if (!entry.file.includes('{chapter}')) {
        return { entry, exactName: entry.file, pattern: null, scope };
    }
    const source = entry.file.split('{chapter}').map(escapeForRegExp).join('([^\\/]+)');
    return { entry, exactName: null, pattern: new RegExp('^' + source + '$'), scope };
}

/** 载体对应的后缀（`tree` 那一类只认同载体的档）。 */
function matchesCarrier(base: string, carrier: string): boolean {
    return carrier === 'md' ? base.endsWith('.md') : base.endsWith('.json');
}

/** 由项目句柄的登记生成索引（登记为空＝空索引·不猜路径）。
 *  编译结果按登记件现值缓存：切书换读那一本的 `项目.json`（`handle.openBook`）才重编一次，
 *  只指目录不换件（同形登记）＝照旧用缓存；目录仍每次现算（`handle.dataDirAbs`）。 */
export function buildDataRegistry(handle: ProjectHandle): DataRegistry {
    let sourceFile: ProjectFile | null = null;
    let compiled: CompiledEntry[] = [];
    const current = (): CompiledEntry[] => {
        if (sourceFile !== handle.file) {
            sourceFile = handle.file;
            compiled = sourceFile.dataFiles.map((entry) => compile(entry));
        }
        return compiled;
    };
    /** 这一行落在哪个目录（按当前书现算）：切书之后登记索引不用重建·监听重挂就行。 */
    const dirOf = (item: CompiledEntry): string => handle.dataDirAbs(item.entry);

    return {
        get entries(): readonly DataFileEntry[] {
            return handle.file.dataFiles;
        },
        kindOf: (absPath: string): DataFileKind | null => {
            const abs = path.resolve(absPath);
            const base = path.basename(abs);
            const parent = path.dirname(abs);
            for (const item of current()) {
                if (parent !== dirOf(item)) {
                    continue;
                }
                if (item.exactName !== null ? item.exactName === base : item.pattern?.test(base)) {
                    return item.entry.kind;
                }
            }
            // 具名写法没命中再看 `tree`：登记说子树时，这一棵里的同载体档都算这一类（资产库 1,636 份就在三层下）。
            for (const item of current()) {
                const itemDir = dirOf(item);
                if (item.scope !== 'tree' || !insideDir(abs, itemDir) || !matchesCarrier(base, item.entry.carrier)) {
                    continue;
                }
                return item.entry.kind;
            }
            return null;
        },
        watchedDirs: (): readonly WatchedDir[] => {
            const out: WatchedDir[] = [];
            for (const item of current()) {
                const dirAbs = dirOf(item);
                const found = out.find((dir) => dir.dirAbs === dirAbs);
                if (found === undefined) {
                    out.push({ dirAbs, recursive: item.scope === 'tree' });
                } else if (item.scope === 'tree') {
                    found.recursive = true;
                }
            }
            return out;
        },
        chaptersOf: (kind: DataFileKind): readonly ChapterName[] => {
            const found: ChapterName[] = [];
            // 去重用 Set（D-26）：「查在不在」不能拿数组扫·章数×六种件×目录项会退成 O(n²)。
            const seen = new Set<string>();
            for (const item of current()) {
                const dirAbs = dirOf(item);
                if (item.entry.kind !== kind || item.pattern === null || !existsSync(dirAbs)) {
                    continue;
                }
                for (const base of readdirSync(dirAbs, { withFileTypes: true })) {
                    if (!base.isFile()) {
                        continue;
                    }
                    const matched = item.pattern.exec(base.name);
                    const chapter = matched?.[1];
                    if (chapter !== undefined && isChapterName(chapter) && !seen.has(chapter)) {
                        seen.add(chapter);
                        found.push(chapter);
                    }
                }
            }
            return found.sort(compareChapterDesc);
        },
    };
}
