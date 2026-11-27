/** 绑定／解绑平台会话的用例计划（旧基线 `viz_server.py:1131 _post_api_sessions_bind` 同口径）。
 *  使用时机：页面顶栏那格绑定／解绑（`POST /api/sessions/bind`·只页面与插件写·AI 会话不得代写）。
 *  限制：这里只出「要落盘的整件」不写盘；空 `sid`＝解绑（只改 `bound`·不动会话清单）；
 *        清单里没有的 `sid` **明确拒**（§4 L：旧口径是「补一条」，补出来的幽灵条目没人上报过、
 *        下一次 `replace` 又会被摘掉，绑上去就成个指不到人的幽灵绑定）——要绑先刷新会话清单。
 *        旧基线（`viz_server.py:1131`）那一笔补条目在这里不再照搬。
 *  入参是**件里原物**（`readKindRaw`）：会话清单那一格老件里可能没有（空分区件），缺格按空表算。 */
import type { SessionPartitionFile, SessionRow } from '@contracts';

/** 会话 id 与标题的落盘上限（旧基线截 120）。 */
const fieldMax = 120;

export interface SessionBindPlanInput {
    readonly current: SessionPartitionFile;
    readonly sid: string;
    readonly title: string;
    /** 落盘时刻（`nowStamp()`·与旧基线同一格式）。 */
    readonly at: string;
}

export interface SessionBindPlan {
    /** 空串＝可写；否则是给用户看的错误（调用方折成 400）。 */
    readonly error: string;
    /** 要落盘的整件（未改动的条目保持原样·不套契约默认值）。 */
    readonly next: SessionPartitionFile;
    readonly bound: string;
    readonly title: string;
}

/** 算出绑定／解绑后的会话分区件（纯函数·不改入参）。 */
export function planSessionBind(input: SessionBindPlanInput): SessionBindPlan {
    const wanted = input.sid.trim();
    if (wanted.length > fieldMax) {
        return { error: `sid 太长（上限 ${fieldMax} 字）`, next: input.current, bound: '', title: '' };
    }
    const sid = wanted.slice(0, fieldMax);
    const sessions = (input.current.sessions ?? []).map((row) => ({ ...row }));
    if (sid === '') {
        return { error: '', next: { ...input.current, sessions, bound: '' }, bound: '', title: '' };
    }
    let hit: SessionRow | undefined;
    for (const row of sessions) {
        if (row.sid === sid) {
            hit = row;
            break;
        }
    }
    if (hit === undefined) {
        return {
            error: `这一笔的会话不在登记件里（sid ${sid}）·先刷新会话清单再绑`,
            next: input.current,
            bound: '',
            title: '',
        };
    }
    const title = input.title.trim().slice(0, fieldMax);
    if (title !== '') {
        hit.title = title;
    }
    hit.lastSeen = input.at;
    return { error: '', next: { ...input.current, sessions, bound: sid }, bound: sid, title: hit.title };
}
