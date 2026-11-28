/** 宿主会话目录上报＝插件这一侧唯一还留着的「写平台」动作（从旧 `writes.ts` 里留下的那一截·重写成本件）。
 *  为什么只剩这一笔：会话侧批注（划选、批注栏、写回页面批注档、对账、投递现场日志）已整个剥到独立插件
 *  `dsh-session-comment`；嵌页那一屏要把「哪些会话属于哪个工作区」说清楚，靠的还是这一笔上报。
 *  使用时机：页面点「刷新会话清单／获取工作区／刷新工作区会话」时由 `./flowView` 调（`flow:sessions:sync`）。
 *  限制：一律请页面代发（`apiCall`·跨站守卫不吃直发请求·锁由页面现取）；节流 4 秒；
 *        成／败与原因都回嵌页一句（台面状态条要说得出为什么没成·禁静默）。 */
import { apiCall, postToPage } from './bridge';
import { hostDirectory } from './host';

/** 上报宿主会话目录的节流（旧 `LAST_SESS_REPORT`）。 */
let lastSessReport = 0;

/** 上报的结果（页面点「刷新会话清单」时要看得见：多少条、为什么没成）。 */
export interface ReportOutcome {
    ok: boolean;
    /** 扫到的会话条数（上报体里的）。 */
    count: number;
    /** 这一笔改到几条（平台回体里的 `touched`）。 */
    touched: number;
    reason: string;
}

/** 上报动到哪一圈：`all`＝整份清单、`ws`＝只换那一区的会话、`wsOnly`＝只登记区名单。 */
export type ReportScope = 'all' | 'ws' | 'wsOnly';

/** 这会儿扫到的工作区名单（区名＋根＋可绑条数）——面板的选择器读这一份（这会儿一条会话都没有的区就不列）。 */
function rosterOf(items: readonly { ws: string; wsPath: string }[]): { ws: string; wsPath: string; count: number }[] {
    const byName = new Map<string, { ws: string; wsPath: string; count: number }>();
    for (const row of items) {
        if (row.ws === '') {
            continue;
        }
        const one = byName.get(row.ws) ?? { ws: row.ws, wsPath: row.wsPath, count: 0 };
        one.count += 1;
        byName.set(row.ws, one);
    }
    return [...byName.values()];
}

/** 把宿主会话目录上报给平台（分区清单真源·节流 4 秒）。口径＝§4 L：每条会话都带自己的归属 `ws`／`wsPath`。
 *  `scope` 决定这一笔动到哪一圈：`all`＝整份清单（挂载那一笔）、`ws`＝只换那一区的会话（面板上那枚「刷新工作区会话」）、
 *  `wsOnly`＝只登记区名单（那枚「获取工作区」·会话一行不动）；批次名 `ws: dir.wsName` 只在 `all` 那一笔当兜底。
 *  成／败与原因都回嵌页一句 `flow:sessions:done`（台面状态条要说得出为什么没成·禁静默）；
 *  报成了再回一句 `flow:sessions` 让台面重取切片。`force`＝点名要刷新（跳过节流：手点这一枚就是要现在扫一遍）。 */
export async function reportSessions(
    sid: string,
    force?: boolean,
    scope: ReportScope = 'all',
    ws: string = ''
): Promise<ReportOutcome> {
    const now = Date.now();
    if (!force && now - lastSessReport < 4000) {
        return { ok: false, count: 0, touched: 0, reason: '刚上报过（4 秒内不重复报）' };
    }
    lastSessReport = now;
    /** 每一笔上报（成与败）都说回台面一句：失败那一屏不能一脸茫然，成了才叫它重取切片。 */
    const tell = (out: ReportOutcome): ReportOutcome => {
        if (out.ok) {
            // 登记件变了：让嵌页去重取清单（否则页面一开始只能显裸会话 id）。
            postToPage({ type: 'flow:sessions' });
        }
        postToPage({
            type: 'flow:sessions:done',
            ok: out.ok,
            count: out.count,
            touched: out.touched,
            scope,
            reason: out.reason,
        });
        if (!out.ok) {
            try {
                console.warn('[novel-creator] 会话分区上报没成：' + out.reason);
            } catch {
                /* 没有 console 环境就算了 */
            }
        }
        return out;
    };
    const dir = hostDirectory(sid);
    if (dir.items.length === 0 && dir.archived.length === 0) {
        return tell({
            ok: false,
            count: 0,
            touched: 0,
            reason: '宿主会话目录这会儿扫不到东西（插件没拿到宿主那份清单）',
        });
    }
    try {
        // `ws` 那一笔只报选中那一区的会话；`wsOnly` 那一笔不报会话、只把区名单递上去。其余区的行在登记里照旧留。
        const items = scope === 'ws' ? dir.items.filter((row) => row.ws === ws) : scope === 'wsOnly' ? [] : dir.items;
        const out = (await apiCall('POST /api/sessions', {
            sessions: items,
            archived: dir.archived,
            workspaces: rosterOf(dir.items),
            scope,
            // 防版本错配：只认 `replace` 的旧服务见到 `replace:true` 会按整份清单摘行，而 `ws`／`wsOnly` 这一两笔只报了一部分。
            // 那一两笔的圈定由新服务的 `scope` 自己管，旧服务就只 upsert、不摘行。
            replace: scope === 'all',
            ws: scope === 'all' ? dir.wsName : ws,
        })) as { touched?: number } | null;
        const roster = rosterOf(dir.items);
        return tell({
            ok: true,
            count: scope === 'wsOnly' ? roster.length : items.length,
            touched: Number(out?.touched) || 0,
            reason: '',
        });
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        return tell({ ok: false, count: dir.items.length, touched: 0, reason });
    }
}
