/** 宿主会话目录上报的用例计划（旧基线 `viz_server.py:926 _post_api_sessions` 同口径）。
 *  使用时机：会话侧插件把「全部未归档的宿主会话」（跳工作区·每条带自己的归属）报上来（`POST /api/sessions`·只页面与插件写·AI 会话不得写）——
 *            插件不直发平台，这一笔由页面同源代发。
 *  限制：这里只出「要落盘的整件」不写盘；未改动的条目保持原样（不套契约默认值·判 2 的落盘侧）；
 *        归档名单整份替换（上限 4000·旧基线同尺）；`replace` ＝本次上报是这本书登记的全部会话（跳工作区·不在清单里的摘掉，
 *        绑定跟着会话走（不在清单里＝回到未绑定）；上报里的会话按 `sid` 合并填 `title`／`cwd`／`updatedAt`／`running`，
 *        每条都刷 `lastSeen`；归档名单里的 `sid` 不收（旧基线同口径）。 */
import type { ArchivedSession, SessionPartitionFile, SessionReportRow, SessionRow } from '@contracts';

/** 字段落盘上限（旧基线同尺：sid／title 120·cwd 200·updatedAt 32·ws 60·归档 4000 条）。 */
const sidMax = 120;
const titleMax = 120;
const cwdMax = 200;
const updatedAtMax = 32;
const wsMax = 60;
const archivedMax = 4000;

export interface SessionReportPlanInput {
    readonly current: SessionPartitionFile;
    readonly sessions: readonly SessionReportRow[];
    readonly archived: readonly ArchivedSession[];
    /** 本次上报＝这本书所在工作区的完整清单（不在清单里的摘掉）。 */
    readonly replace: boolean;
    /** 工作区名（给这一批会话打上·新条目也打）。 */
    readonly ws: string;
    /** 落盘时刻（`nowStamp()`·与旧基线同一格式）。 */
    readonly at: string;
}

export interface SessionReportPlan {
    /** 空串＝可写；否则是给用户看的错误（调用方折成 400）。 */
    readonly error: string;
    /** 要落盘的整件（未改动的条目原样保留）。 */
    readonly next: SessionPartitionFile;
    /** 这一笔改到几条（新建＋更新都算·旧基线 `touched` 同口径）。 */
    readonly touched: number;
}

/** 归档名单归一（旧基线：`sid` 空串丢掉·`sid`／`title` 截 120·上限 4000 条）。 */
function normalizeArchived(rows: readonly ArchivedSession[]): ArchivedSession[] {
    const out: ArchivedSession[] = [];
    for (const row of rows) {
        const sid = String(row.sid ?? '')
            .trim()
            .slice(0, sidMax);
        if (sid === '') {
            continue;
        }
        out.push({ sid, title: String(row.title ?? '').slice(0, titleMax) });
        if (out.length >= archivedMax) {
            break;
        }
    }
    return out;
}

/** 把上报的会话目录并进分区件（纯函数·不改入参）。 */
export function planSessionReport(input: SessionReportPlanInput): SessionReportPlan {
    if (input.sessions.length === 0 && input.archived.length === 0) {
        return { error: '会话上报空着（sessions 或 archived 至少有一样）', next: input.current, touched: 0 };
    }
    const sessions: SessionRow[] = input.current.sessions.map((row) => ({ ...row }));
    const archived = normalizeArchived(input.archived);
    const archivedIds = new Set(archived.map((row) => row.sid));
    for (const row of sessions) {
        if (archivedIds.has(String(row.sid ?? ''))) {
            row.archived = true;
        } else {
            const kept: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(row)) {
                if (key !== 'archived') {
                    kept[key] = value;
                }
            }
            // 滤掉重建而不是 `delete`（§陷阱 7：`delete` 让对象掉出快模式）。
            Object.assign(row, kept);
        }
    }
    let bound = String(input.current.bound ?? '');
    if (archivedIds.has(bound)) {
        bound = '';
    }
    const wsName = String(input.ws ?? '')
        .trim()
        .slice(0, wsMax);
    if (input.replace) {
        const keep = new Set<string>();
        for (const item of input.sessions) {
            const sid = String(item.sid ?? '')
                .trim()
                .slice(0, sidMax);
            if (sid !== '') {
                keep.add(sid);
            }
        }
        const keptRows: SessionRow[] = [];
        for (const row of sessions) {
            if (keep.has(String(row.sid ?? ''))) {
                keptRows.push(row);
            }
        }
        sessions.length = 0;
        sessions.push(...keptRows);
        if (!keep.has(bound)) {
            bound = '';
        }
    }
    const byId = new Map<string, SessionRow>();
    for (const row of sessions) {
        const sid = String(row.sid ?? '');
        if (sid !== '') {
            byId.set(sid, row);
        }
    }
    let touched = 0;
    for (const item of input.sessions) {
        const sid = String(item.sid ?? '')
            .trim()
            .slice(0, sidMax);
        if (sid === '' || archivedIds.has(sid)) {
            continue;
        }
        let row = byId.get(sid);
        if (row === undefined) {
            row = {
                sid,
                title: '',
                created: input.at,
                cwd: '',
                updatedAt: input.at,
                lastSeen: input.at,
                running: false,
                role: '',
                ws: '',
                wsPath: '',
            };
            sessions.push(row);
            byId.set(sid, row);
        }
        const title = String(item.title ?? '').trim();
        if (title !== '') {
            row.title = title.slice(0, titleMax);
        }
        const cwd = String(item.cwd ?? '').trim();
        if (cwd !== '') {
            row.cwd = cwd.slice(0, cwdMax);
        }
        const updatedAt = String(item.updatedAt ?? '').trim();
        if (updatedAt !== '') {
            row.updatedAt = updatedAt.slice(0, updatedAtMax);
        }
        row.running = item.running === true;
        row.lastSeen = input.at;
        const ownWs = String(item.ws ?? '')
            .trim()
            .slice(0, wsMax);
        if (ownWs !== '') {
            // 上报侧每条带自己的归属（§4 L：一份清单可能跨几个工作区）·带不上才用本次的批次名。
            row.ws = ownWs;
        } else if (wsName !== '') {
            row.ws = wsName;
        }
        const ownPath = String(item.wsPath ?? '')
            .trim()
            .slice(0, cwdMax);
        if (ownPath !== '') {
            row.wsPath = ownPath;
        }
        touched += 1;
    }
    return {
        error: '',
        next: { ...input.current, sessions, archived, bound, updatedAt: input.at },
        touched,
    };
}
