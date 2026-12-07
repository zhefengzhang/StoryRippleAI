/** 文库切片的装配（纯函数·不碰盘）：全量行 → 按种类计数 → 筛 → 分页 → 清单指纹。
 *  使用时机：`features/library/register.ts` 把 `listLibrary()` 扫出的行交给这里投影。
 *  限制：计数不受筛影响（界面要知道「全库有多少」）；`rev` 按全量行现算（与筛无关·给外部改动与写回做对照）。 */
import {
    libraryKinds,
    type LibraryCountRow,
    type LibraryRequest,
    type LibraryRow,
    type LibrarySlice,
} from '@contracts';
import { digest } from '@runtime/core';

export interface LibrarySliceSources {
    /** 扫盘得到的全量行（未筛未分页）。 */
    readonly rows: readonly LibraryRow[];
    /** 界面传来的筛与分页（形状由契约的 request 校）。 */
    readonly kind?: LibraryRequest['kind'] | undefined;
    readonly q?: string | undefined;
    readonly offset: number;
    readonly limit: number;
}

function matches(row: LibraryRow, needle: string): boolean {
    if (needle === '') {
        return true;
    }
    if (row.name.toLowerCase().includes(needle)) {
        return true;
    }
    for (const entry of row.entries) {
        if (entry.title.toLowerCase().includes(needle)) {
            return true;
        }
    }
    return row.path.toLowerCase().includes(needle);
}

export function assembleLibrarySlice(sources: LibrarySliceSources): LibrarySlice {
    const needle = (sources.q ?? '').trim().toLowerCase();
    const counts: LibraryCountRow[] = libraryKinds.map((kind) => ({
        kind,
        count: sources.rows.reduce((sum, row) => (row.kind === kind ? sum + 1 : sum), 0),
    }));
    const filtered = sources.rows.filter(
        (row) => (sources.kind === undefined || row.kind === sources.kind) && matches(row, needle)
    );
    const offset = sources.offset > 0 ? sources.offset : 0;
    const limit = sources.limit > 0 ? sources.limit : 200;
    return {
        ok: true,
        rows: filtered.slice(offset, offset + limit),
        total: filtered.length,
        counts,
        rev: digest(sources.rows.map((row) => [row.path, row.size, row.mtimeMs])),
    };
}
