/** md 载体（世界观设定／规则本体／规则索引／写作标准库）的索引与单文读取（文库切片的真源）。
 *  使用时机：`GET /api/library`（清单·只给索引）与 `GET /api/libraryfile`（点开一份才读全文）。
 *  限制：扫哪些目录、是单件还是子树，全部从项目登记的 md 行读（不写死目录名·B-03 的 `scope` 在这一处生效）；
 *        清单不读全文（标题行按件指纹缓存·尺寸超过 `maxHeadedBytes` 的件只标不抽）；
 *        单文读取保留 BOM（本书有的 md 带·落盘要原样留着·与旧基线 `read_text`/`write_lf` 同口径）。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { isLibraryKind, libraryHeadCapByKind, type LibraryHead, type LibraryKind, type LibraryRow } from '@contracts';
import { BoundedLru, digest } from '@runtime/core';
import type { ProjectHandle } from '@runtime/infra';
import type { DataRegistry } from '@runtime/data/registry';

/** 文库覆盖的种类＝登记里 carrier md 且不是资产／伏笔的那几类（那两类各有自己的屏与切片）。 */
const scannedKinds: readonly LibraryKind[] = ['worldview', 'rules', 'ruleIndex', 'standard'];

/** 超过这个尺寸的件不在清单里抽标题行（一次全扫别把几 MB 读进堆）。 */
const maxHeadedBytes = 200 * 1024;

/** 一份 md 的全文读数（`rev`＝全文指纹·写回时要带它做 409）。 */
export interface LibraryFileRead {
    kind: 'ok' | 'missing' | 'forbidden';
    path: string;
    /** 种类（不在文库范围＝空串）。 */
    libraryKind: LibraryKind;
    text: string;
    lines: number;
    size: number;
    bom: boolean;
    rev: string;
}

interface ScanTarget {
    kind: LibraryKind;
    dirAbs: string;
    recursive: boolean;
    /** 登记写的是具名文件时＝只收这一份；`{chapter}` 占位或子树＝null（按目录扫）。 */
    exactName: string | null;
    /** 登记行的 `exclude`（只对 `scope: 'tree'` 有意义）：`dir` 第一层这些子目录名整棵不扫。 */
    exclude: readonly string[];
}

/** 标题行缓存（键＝路径＋上限·值按 `mtimeMs:size` 换·改过才重读·上限 512 份）。 */
const headCache = new BoundedLru<{ stamp: string; heads: LibraryHead[] }>({
    maxEntries: 512,
    maxBytes: 2 * 1024 * 1024,
    bytesOf: (entry) =>
        (entry.stamp.length + entry.heads.reduce((sum, one) => sum + one.title.length + 12, 0) + 16) * 2,
});

function stampOf(absPath: string): string {
    try {
        const stat = statSync(absPath);
        return stat.isFile() ? `${Math.round(stat.mtimeMs)}:${stat.size}` : '';
    } catch {
        return '';
    }
}

/** 从登记里取文库的扫描目标（登记是唯一来源·不写死目录）。 */
function targetsOf(registry: DataRegistry, handle: ProjectHandle): ScanTarget[] {
    const out: ScanTarget[] = [];
    for (const entry of registry.entries) {
        if (entry.carrier !== 'md' || !isLibraryKind(entry.kind)) {
            continue;
        }
        if (!scannedKinds.includes(entry.kind)) {
            continue;
        }
        // 归档行不在读链里（5d：md 退役第一段·登记行标 `role: '归档'`·文件留盘不删）。
        if (entry.role === '归档') {
            continue;
        }
        const tree = entry.scope === 'tree';
        out.push({
            kind: entry.kind,
            dirAbs: handle.absOf(entry.dir),
            recursive: tree,
            // 登记成 `tree` 的行给的是人读名（`一X一档.md` 这类），不是真文件名：按目录扫。
            exactName: tree || entry.file.includes('{chapter}') ? null : entry.file,
            exclude: tree ? entry.exclude : [],
        });
    }
    return out;
}

/** 行数＝正文行数：末尾那一个换行不另算一行（`a\n` 是一行、不是两行）。 */
function countBodyLines(text: string): number {
    if (text.length === 0) {
        return 0;
    }
    const body = text.endsWith('\n') ? text.slice(0, -1) : text;
    return body.split('\n').length;
}

/** 一份 md 的标题行（旧 `md_headings()` 同形与同上限：行号 1 起·`title`＝行原文（带 `#`）·截 120 字）。 */
function headsOf(absPath: string, size: number, limit: number): LibraryHead[] {
    if (size > maxHeadedBytes) {
        return [];
    }
    const stamp = stampOf(absPath);
    if (stamp === '') {
        return [];
    }
    const cacheKey = `${absPath}|${limit}`;
    const cached = headCache.get(cacheKey);
    if (cached !== undefined && cached.stamp === stamp) {
        return cached.heads;
    }
    const heads: LibraryHead[] = [];
    try {
        const raw = readFileSync(absPath, 'utf8');
        // 带 BOM 的那几份 md：不先剔 BOM 就把第一行的 `#` 当成不是标题行（旧基线用 `utf-8-sig` 读·同一口径）
        const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
        let index = 0;
        for (const line of text.split('\n')) {
            index += 1;
            if (!line.startsWith('#')) {
                continue;
            }
            heads.push({ line: index, title: line.trim().slice(0, 120) });
            if (heads.length >= limit) {
                break;
            }
        }
    } catch {
        return [];
    }
    headCache.set(cacheKey, { stamp, heads });
    return heads;
}

/** 扫一棵目录里的 md（`recursive`＝登记为 `tree` 的那一行）。`exclude` 只比登记目录**第一层**的子目录名
 *  （不做通配·深层同名目录照扫）：与 `scripts/audit-data-contract.mts` 的 `filesInTree` 同一把尺。 */
function walk(dirAbs: string, recursive: boolean, into: string[], exclude: readonly string[], top: boolean): void {
    let items;
    try {
        items = readdirSync(dirAbs, { withFileTypes: true });
    } catch {
        return;
    }
    for (const item of items) {
        if (item.isFile() && item.name.endsWith('.md')) {
            into.push(path.join(dirAbs, item.name));
        } else if (item.isDirectory() && recursive) {
            if (top && exclude.includes(item.name)) {
                continue;
            }
            walk(path.join(dirAbs, item.name), true, into, exclude, false);
        }
    }
}

/** 文库清单（按种类分组·每类内部按路径排序·不含全文）。 */
export function listLibrary(registry: DataRegistry, handle: ProjectHandle): LibraryRow[] {
    const rows: LibraryRow[] = [];
    const seen = new Set<string>();
    for (const target of targetsOf(registry, handle)) {
        const files: string[] = [];
        if (target.exactName !== null) {
            const exact = path.join(target.dirAbs, target.exactName);
            if (existsSync(exact)) {
                files.push(exact);
            }
        } else if (existsSync(target.dirAbs)) {
            walk(target.dirAbs, target.recursive, files, target.exclude, true);
        }
        for (const abs of files) {
            if (seen.has(abs)) {
                continue;
            }
            seen.add(abs);
            const stamp = stampOf(abs);
            if (stamp === '') {
                continue;
            }
            const size = Number(stamp.split(':')[1] ?? '0');
            rows.push({
                path: handle.relOf(abs),
                kind: target.kind,
                name: path.basename(abs),
                heads: headsOf(abs, size, libraryHeadCapByKind[target.kind]),
                size,
                mtimeMs: Math.round(statSync(abs).mtimeMs),
            });
        }
    }
    return rows.sort((a, b) => (a.kind === b.kind ? a.path.localeCompare(b.path) : a.kind.localeCompare(b.kind)));
}

/** 这一条路径在登记目录下是不是落在 `exclude` 的那几个第一层子目录里（清单不列·单文读也不给）。 */
function excludedUnder(dirAbs: string, abs: string, exclude: readonly string[]): boolean {
    if (exclude.length === 0) {
        return false;
    }
    const first = path.relative(dirAbs, abs).split(path.sep)[0];
    return first !== undefined && first !== '' && exclude.includes(first);
}

/** 这一份在不在文库范围内（登记里的 md 行才是范围·归档行与 `exclude` 的子树不在范围内）。 */
function targetFor(registry: DataRegistry, handle: ProjectHandle, abs: string): ScanTarget | null {
    for (const target of targetsOf(registry, handle)) {
        if (target.exactName !== null) {
            if (path.join(target.dirAbs, target.exactName) === abs) {
                return target;
            }
            continue;
        }
        if (
            abs.startsWith(target.dirAbs + path.sep) &&
            abs.endsWith('.md') &&
            !excludedUnder(target.dirAbs, abs, target.exclude)
        ) {
            return target;
        }
    }
    return null;
}

/** 读一份文库 md 的全文（保留 BOM 信息·越界与不在范围＝forbidden）。 */
export function readLibraryFile(registry: DataRegistry, handle: ProjectHandle, rel: string): LibraryFileRead {
    const posix = rel.replace(/\\/g, '/');
    let abs: string;
    try {
        abs = handle.absOf(posix);
    } catch {
        return {
            kind: 'forbidden',
            path: posix,
            libraryKind: 'worldview',
            text: '',
            lines: 0,
            size: 0,
            bom: false,
            rev: '',
        };
    }
    const target = targetFor(registry, handle, abs);
    if (target === null || !posix.endsWith('.md')) {
        return {
            kind: 'forbidden',
            path: posix,
            libraryKind: 'worldview',
            text: '',
            lines: 0,
            size: 0,
            bom: false,
            rev: '',
        };
    }
    let raw: string;
    try {
        raw = readFileSync(abs, 'utf8');
    } catch {
        return {
            kind: 'missing',
            path: posix,
            libraryKind: target.kind,
            text: '',
            lines: 0,
            size: 0,
            bom: false,
            rev: '',
        };
    }
    const bom = raw.charCodeAt(0) === 0xfeff;
    const text = bom ? raw.slice(1) : raw;
    return {
        kind: 'ok',
        path: posix,
        libraryKind: target.kind,
        text,
        lines: countBodyLines(text),
        size: Buffer.byteLength(raw, 'utf8'),
        bom,
        rev: digest(text),
    };
}
