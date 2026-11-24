/** 会话面板的工作区分组（从 `railSettings.ts` 拆出来：那边只管选择与绑定，这一份是纯读数）。
 *  口径＝§4 L：区名单由插件上报（`slice.workspaces`）——这会儿一条会话都没登记的区也要能选（选完就是去拉它）；
 *  会话行自带的 `ws`／`wsPath` 用来把会话落进桶里、并对上「当前区」。认不出归属的行归「未分组」。 */
import type { SessionsSlice } from '@contracts';

/** 会话行（面板只管这几样·不认契约里那一整行）。 */
export interface RailSessionRow {
    sid: string;
    title: string;
    role: string;
    archived?: boolean;
}

/** 一个工作区桶＝区名＋它那一区的会话＋可绑条数（面板先选区、再只列选中那区的会话）。 */
export interface RailSettingsGroup {
    readonly name: string;
    readonly rows: readonly RailSessionRow[];
    /** 这一区里可绑（未归档）的会话条数·选择器那一行带它。 */
    readonly count: number;
    /** 这一区是插件报上来的名单里的（哪怕这会儿没会话也选得到）。 */
    readonly known: boolean;
}

/** 认不出归属（上报里 `ws` 空串）的会话归这一组。 */
export const ungroupedName = '未分组';

/** 归一工作区根（旧基线里 `slice.ws` 存的其实是绑定会话的 `cwd`·反斜杠单截归一路径口径）。 */
function normRoot(value: string): string {
    return value.replace(/\\/g, '/').replace(/\/+$/, '');
}

/** 面板选中的那一桶对应上报里的哪个区名（「未分组」＝上报里的空串）。 */
export function wsKeyOf(name: string): string {
    return name === ungroupedName ? '' : name;
}

/** 切桶：先按上报的区名单立架子，再把会话行按归属落进去。
 *  当前工作区排第一——旧基线里 `slice.ws` 是个**根路径**而不是名字，所以名字对上、或该组里任一行的 `wsPath`
 *  对上都算当前区；其余按名字排、「未分组」永远排最后。 */
export function workspacesOf(slice: SessionsSlice): RailSettingsGroup[] {
    type Bucket = { rows: RailSessionRow[]; roots: Set<string>; known: boolean };
    const byName = new Map<string, Bucket>();
    for (const one of slice.workspaces ?? []) {
        if (one.ws === '' || one.ws === ungroupedName) {
            continue;
        }
        const roots = new Set<string>();
        if (one.wsPath !== '') {
            roots.add(normRoot(one.wsPath));
        }
        byName.set(one.ws, { rows: [], roots, known: true });
    }
    for (const row of slice.rows) {
        const name = row.ws === '' ? ungroupedName : row.ws;
        const bucket = byName.get(name) ?? { rows: [], roots: new Set<string>(), known: false };
        bucket.rows.push({ sid: row.sid, title: row.title, role: row.role, archived: row.archived });
        if (row.wsPath !== '') {
            bucket.roots.add(normRoot(row.wsPath));
        }
        byName.set(name, bucket);
    }
    const want = normRoot(slice.ws);
    const isCurrent = (name: string): boolean => {
        const bucket = byName.get(name);
        return name === slice.ws || (want !== '' && (bucket?.roots.has(want) ?? false));
    };
    const names = [...byName.keys()].sort((a, b) => {
        if (isCurrent(a) !== isCurrent(b)) {
            return isCurrent(a) ? -1 : 1;
        }
        if (a === ungroupedName) return 1;
        if (b === ungroupedName) return -1;
        return a < b ? -1 : a > b ? 1 : 0;
    });
    return names.map((name) => {
        const bucket = byName.get(name) ?? { rows: [], roots: new Set<string>(), known: false };
        return {
            name,
            rows: bucket.rows,
            count: bucket.rows.filter((row) => row.archived !== true).length,
            known: bucket.known,
        };
    });
}
