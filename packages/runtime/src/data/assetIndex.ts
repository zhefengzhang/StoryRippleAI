/** 资产库索引与卡面读器＝五库同构（`<书目录>/资产库/<库>/<区>/<一X一档>`）的扫盘取数（旧基线 `platform_data.py:968 assets()` 同口径）。
 *  使用时机：资产面按「库＋区＋名称」筛、服务端分页；点开一份才读全文。
 *  口径（负责人 2026-11-27 定）：资产库**每本书一份**——扫的根是当前书目录（`handle.bookDirAbs()`·单书期就是项目根），
 *        卡面路径是**当前书目录内**的相对写法（`资产库/<库>/<区>/<档>.json`）·书建在库外也不变这一形。
 *  限制：索引行不读正文（1,500 行一次读不起）——`category`／`tags`／`hash` 留空，卡面才有全文指纹 `rev`；
 *        卡面只认当前书目录内且在 `资产库/` 前缀里的路径（越界由项目句柄抛错·折成拒读）；
 *        扫盘结果按相对路径排序（不靠目录遍历顺序·同样输入同样输出）。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { AssetArea, AssetCardView, AssetIndexRow, AssetLib } from '@contracts';
import { assetAreas, assetLibs } from '@contracts';
import { digest } from '@runtime/core';
import type { ProjectHandle } from '@runtime/infra';

/** 资产档的目录前缀（卡面可读的唯一范围·相对**当前书目录**·旧基线 `READ_PREFIXES` 里与资产相关的那一条）。 */
const assetPrefix = '资产库/';

export interface AssetFilter {
    /** 不填＝五库全扫。 */
    lib?: AssetLib | undefined;
    /** 不填＝三区全扫。 */
    area?: AssetArea | undefined;
    /** 名称子串（大小写不敏感）。 */
    name: string;
    offset: number;
    limit: number;
}

export interface AssetIndexResult {
    /** 在册的库（盘上真有的那几库·旧基线 `asset_libs()` 同口径）。 */
    libs: AssetLib[];
    rows: AssetIndexRow[];
    /** 筛后总数（不是本页数）。 */
    total: number;
}

function presentLibs(bookAbs: string): AssetLib[] {
    return assetLibs.filter((lib) => existsSync(path.join(bookAbs, assetPrefix, lib)));
}

/** 一个区目录下的全部 .md/.json 档（递归·相对路径·排序）。 */
function filesUnder(dirAbs: string, rootAbs: string): string[] {
    const found: string[] = [];
    let names: string[];
    try {
        names = readdirSync(dirAbs, { withFileTypes: true })
            .map((entry) => entry.name)
            .sort();
    } catch {
        return found;
    }
    for (const name of names) {
        const abs = path.join(dirAbs, name);
        let stat;
        try {
            stat = statSync(abs);
        } catch {
            continue;
        }
        if (stat.isDirectory()) {
            found.push(...filesUnder(abs, rootAbs));
        } else if (name.endsWith('.md') || name.endsWith('.json')) {
            found.push(handleRel(abs, rootAbs));
        }
    }
    return found;
}

function handleRel(abs: string, rootAbs: string): string {
    return abs
        .slice(rootAbs.length)
        .replace(/^[\\/]+/, '')
        .split(path.sep)
        .join('/');
}

/** 扫盘出资产索引（筛与分页都在这一处·`total` 是筛后总数）。 */
export function listAssetIndex(handle: ProjectHandle, filter: AssetFilter): AssetIndexResult {
    const bookAbs = handle.bookDirAbs();
    const libs = presentLibs(bookAbs);
    const needle = filter.name.trim().toLowerCase();
    const matched: string[] = [];
    for (const lib of libs) {
        if (filter.lib !== undefined && lib !== filter.lib) {
            continue;
        }
        for (const area of assetAreas) {
            if (filter.area !== undefined && area !== filter.area) {
                continue;
            }
            const dirAbs = path.join(bookAbs, assetPrefix, lib, area);
            if (!existsSync(dirAbs)) {
                continue;
            }
            for (const rel of filesUnder(dirAbs, bookAbs)) {
                if (needle !== '' && !rel.toLowerCase().includes(needle)) {
                    continue;
                }
                matched.push(rel);
            }
        }
    }
    // 不重排：旧基线 `platform_data.py:968` 就是按「库序（角色→种族→组织→场景→道具）× 区序（已入文→待入文→候选）× 区内文件名序」扫出来的序，
    // 再按整条路径 `sort()` 会把中文码位序插进来（场景库排到角色库前），资产屏的卡片墙就跟旧窗对不上行。
    const rows: AssetIndexRow[] = [];
    for (let index = filter.offset; index < matched.length && rows.length < filter.limit; index += 1) {
        const rel = matched[index];
        if (rel === undefined) {
            continue;
        }
        const lib = rel.slice(assetPrefix.length).split('/')[0] ?? '';
        const area = rel.slice(assetPrefix.length).split('/')[1] ?? '';
        const base = rel.split('/').pop() ?? rel;
        const isJson = rel.endsWith('.json');
        let sizeBytes = 0;
        let mtimeMs = 0;
        try {
            const stat = statSync(path.join(bookAbs, rel));
            sizeBytes = stat.size;
            mtimeMs = Math.trunc(stat.mtimeMs);
        } catch {
            continue;
        }
        rows.push({
            path: rel,
            lib: (assetLibs as readonly string[]).includes(lib) ? (lib as AssetLib) : '角色库',
            area: (assetAreas as readonly string[]).includes(area) ? (area as AssetArea) : '已入文',
            title: base.slice(0, base.length - (isJson ? 5 : 3)),
            category: '',
            tags: [],
            carrier: isJson ? 'json' : 'md',
            hash: '',
            mtimeMs,
            sizeBytes,
        });
    }
    return { libs, rows, total: matched.length };
}

/** 卡面读结果（`forbidden`＝不在资产库前缀内或越界·`missing`＝盘上没有）。 */
export type AssetCardRead =
    { kind: 'ok'; card: AssetCardView } | { kind: 'forbidden'; path: string } | { kind: 'missing'; path: string };

/** 读一份资产档全文（md 给原文文本·json 给结构化字段·都带全文指纹）·路径按当前书目录解析。 */
export function readAssetCard(handle: ProjectHandle, relRaw: string): AssetCardRead {
    const rel = relRaw
        .split('\\')
        .join('/')
        .replace(/^[./]+/, '');
    if (!rel.startsWith(assetPrefix)) {
        return { kind: 'forbidden', path: rel };
    }
    let abs: string;
    try {
        abs = handle.bookFileOf(rel);
    } catch {
        return { kind: 'forbidden', path: rel };
    }
    if (!existsSync(abs) || !statSync(abs).isFile()) {
        return { kind: 'missing', path: rel };
    }
    const text = readFileSync(abs, 'utf8');
    const isJson = rel.endsWith('.json');
    if (isJson) {
        let fields: Record<string, unknown> = {};
        try {
            const parsed: unknown = JSON.parse(text);
            fields = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
        } catch {
            fields = { 读不出: text.slice(0, 400) };
        }
        return { kind: 'ok', card: { path: rel, carrier: 'json', text: '', fields, rev: digest(text) } };
    }
    return { kind: 'ok', card: { path: rel, carrier: 'md', text, fields: null, rev: digest(text) } };
}
