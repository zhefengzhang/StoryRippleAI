/** 会话分区切片＝登记件读数＋按分区聚合的批注计数（旧基线 `viz_server.py:876 _get_api_sessions` 同口径）。
 *  使用时机：会话分区屏取数（哪条批注交给哪个会话处理·平台现在绑着谁）。
 *  限制：这里不读盘——计数由调用方从各章批注件聚好递进来（批注的真源在批注档里·§0.8）；
 *        排序照旧：批注多的在前，同数按标题；归档的排在活会话之后。 */
import type {
    SessionCounts,
    SessionPartitionFile,
    SessionsSlice,
    SessionRowView,
    SessionWorkspaceRow,
} from '@contracts';

const zeroCounts: SessionCounts = { total: 0, open: 0, closed: 0 };

function countsOf(counts: ReadonlyMap<string, SessionCounts>, sid: string): SessionCounts {
    return counts.get(sid) ?? zeroCounts;
}

/** 批注多的在前，同数按标题（标题空的按 `sid`）。 */
function compareRow(a: SessionRowView, b: SessionRowView): number {
    if (a.counts.total !== b.counts.total) {
        return b.counts.total - a.counts.total;
    }
    const ka = a.title === '' ? a.sid : a.title;
    const kb = b.title === '' ? b.sid : b.title;
    return ka < kb ? -1 : ka > kb ? 1 : 0;
}

export interface SessionsSliceSources {
    /** 会话分区登记件（`可视化/数据/会话分区.json`）。 */
    readonly file: SessionPartitionFile;
    /** 登记件的相对路径（界面要写明数据落在哪）。 */
    readonly relPath: string;
    /** 按 `sid` 聚合的批注计数（键 `''`＝未绑定）。 */
    readonly counts: ReadonlyMap<string, SessionCounts>;
    /** 这份登记件的现值指纹（写回锁·由调用侧算好递进来·这里不读盘）。 */
    readonly rev: string;
}

/** 拼出会话分区切片（纯装配·不读盘不写盘）。 */
export function assembleSessionsSlice(sources: SessionsSliceSources): SessionsSlice {
    const archivedTitles = new Map<string, string>();
    for (const item of sources.file.archived) {
        if (item.sid !== '') {
            archivedTitles.set(item.sid, item.title);
        }
    }
    type KnownRow = SessionPartitionFile['sessions'][number];
    const byId = new Map<string, KnownRow>();
    for (const row of sources.file.sessions) {
        if (row.sid !== '') {
            byId.set(row.sid, row);
        }
    }
    const rows: SessionRowView[] = [];
    for (const row of sources.file.sessions) {
        if (row.sid === '' || archivedTitles.has(row.sid)) {
            continue;
        }
        rows.push({
            sid: row.sid,
            title: row.title,
            role: row.role,
            cwd: row.cwd,
            created: row.created,
            lastSeen: row.lastSeen,
            running: row.running,
            archived: false,
            ws: row.ws,
            wsPath: row.wsPath,
            counts: countsOf(sources.counts, row.sid),
        });
    }
    rows.sort(compareRow);
    const archivedRows: SessionRowView[] = [];
    for (const [sid, title] of archivedTitles) {
        const known: KnownRow | undefined = byId.get(sid);
        archivedRows.push({
            sid,
            title: title !== '' ? title : known === undefined ? sid : known.title,
            role: known === undefined ? '' : known.role,
            cwd: known === undefined ? '' : known.cwd,
            created: known === undefined ? '' : known.created,
            lastSeen: known === undefined ? '' : known.lastSeen,
            running: false,
            archived: true,
            ws: known === undefined ? '' : known.ws,
            wsPath: known === undefined ? '' : known.wsPath,
            counts: countsOf(sources.counts, sid),
        });
    }
    archivedRows.sort(compareRow);

    const bound = sources.file.bound;
    let ws = '';
    for (const row of rows) {
        if (row.sid === bound && row.cwd !== '') {
            ws = row.cwd;
            break;
        }
    }
    if (ws === '') {
        for (const row of rows) {
            if (row.cwd !== '') {
                ws = row.cwd;
                break;
            }
        }
    }
    /** 区名单：登记件里有就用那份；没上报过就从会话行现推一份（旧登记件过渡期里别选不出区）。 */
    const named = sources.file.workspaces ?? [];
    const workspaces: SessionWorkspaceRow[] = [...named];
    if (workspaces.length === 0) {
        const byName = new Map<string, SessionWorkspaceRow>();
        for (const row of rows) {
            if (row.ws === '') {
                continue;
            }
            const one = byName.get(row.ws) ?? { ws: row.ws, wsPath: row.wsPath, count: 0 };
            one.count += 1;
            byName.set(row.ws, one);
        }
        workspaces.push(...byName.values());
    }
    return {
        bound,
        ws,
        file: sources.relPath,
        unbound: countsOf(sources.counts, ''),
        rows: [...rows, ...archivedRows],
        workspaces,
        rev: sources.rev,
    };
}
