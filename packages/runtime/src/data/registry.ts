/** 数据件登记索引：把 `项目.json` 的 `dataFiles[]` 折成「绝对路径 ↔ kind」双向表（§8.1 §8.5）。
 *  使用时机：写回白名单（不在表里的路径＝403）、watcher 扫盘目录清单、事件流「改了这个文件→刷哪些片」。
 *  限制：登记与实际文件对平才算完（§十五 风险 5）——本文件只解释登记，不猜路径。 */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { isChapterName, type ChapterName, type DataFileEntry, type DataFileKind } from '@contracts';
import type { ProjectHandle } from '@runtime/infra';

/** 登记索引：路径 ↔ kind 双向可查，写回白名单与 watcher 都读它。 */
export interface DataRegistry {
    readonly entries: readonly DataFileEntry[];
    /** 这个绝对路径属于登记里的哪一类？不在登记内＝null（写回即拒）。 */
    kindOf(absPath: string): DataFileKind | null;
    /** 该去扫哪些目录（绝对路径·watcher 只扫这些）。 */
    watchedDirs(): readonly string[];
    /** 这一类带 `{chapter}` 的数据件在盘上实际有哪些章名（按登记目录扫·章号降序）。 */
    chaptersOf(kind: DataFileKind): readonly ChapterName[];
}

/** 内部编译结果：登记条目 → 目录绝对路径＋精确文件名或 `{chapter}` 匹配式。 */
interface CompiledEntry {
    entry: DataFileEntry;
    dirAbs: string;
    /** 精确文件名（无占位）或按 `{chapter}` 编译出的匹配式。 */
    exactName: string | null;
    pattern: RegExp | null;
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

function compile(handle: ProjectHandle, entry: DataFileEntry): CompiledEntry {
    const dirAbs = handle.absOf(entry.dir);
    if (!entry.file.includes('{chapter}')) {
        return { entry, dirAbs, exactName: entry.file, pattern: null };
    }
    const source = entry.file.split('{chapter}').map(escapeForRegExp).join('([^\\/]+)');
    return { entry, dirAbs, exactName: null, pattern: new RegExp('^' + source + '$') };
}

/** 由项目句柄的登记生成索引（登记为空＝空索引·不猜路径）。 */
export function buildDataRegistry(handle: ProjectHandle): DataRegistry {
    const compiled: CompiledEntry[] = handle.file.dataFiles.map((entry) => compile(handle, entry));
    const dirs: string[] = [];
    for (const item of compiled) {
        if (!dirs.includes(item.dirAbs)) {
            dirs.push(item.dirAbs);
        }
    }

    return {
        entries: handle.file.dataFiles,
        kindOf: (absPath: string): DataFileKind | null => {
            const abs = path.resolve(absPath);
            const base = path.basename(abs);
            const parent = path.dirname(abs);
            for (const item of compiled) {
                if (parent !== item.dirAbs) {
                    continue;
                }
                if (item.exactName !== null ? item.exactName === base : item.pattern?.test(base)) {
                    return item.entry.kind;
                }
            }
            return null;
        },
        watchedDirs: (): readonly string[] => dirs,
        chaptersOf: (kind: DataFileKind): readonly ChapterName[] => {
            const found: ChapterName[] = [];
            // 去重用 Set（D-26）：「查在不在」不能拿数组扫·章数×六种件×目录项会退成 O(n²)。
            const seen = new Set<string>();
            for (const item of compiled) {
                if (item.entry.kind !== kind || item.pattern === null || !existsSync(item.dirAbs)) {
                    continue;
                }
                for (const base of readdirSync(item.dirAbs, { withFileTypes: true })) {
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
