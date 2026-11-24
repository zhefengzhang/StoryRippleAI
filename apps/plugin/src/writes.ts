/** 写回与同步＝插件这一侧的动作都改成「请页面代发」（旧 `client.js` 里那六道直发 `/api/…` 的对应物）。
 *  为什么：从 DSH 宿主页直接往平台发请求属跨站·新平台判 3 的同源守卫会直接拒；锁也不由插件带（插件看不到件的现值）——
 *        页面那侧按读侧同一把尺现取实体指纹再写（`packages/ui/src/shell/embedProxy.ts`·判 2）。
 *  使用时机：批注栏每一枚动作钮、页面推来的 `flow:status`、以及投递现场日志（`POST /api/delivlog`·这一批新开的口）。
 *  限制：一律显性报错（`notifyFail`·不静默）；上报宿主会话目录节流 4 秒；`flow:status` 触发的重拉节流 0.8 秒。 */
import { apiCall, postToPage } from './bridge';
import { currentSessionId, hostDirectory } from './host';
import { locateRow } from './marks';
import {
    mergeFlowNotes,
    noteKeyOf,
    patchPageStatus,
    removePending,
    savePending,
    setNoteText,
    setRowState,
    loadPending,
} from './pending';
import { pageStatusFromRailState } from './protocol';
import { notifyFail } from './state';
import type { PageNote, PendingRow } from './types';

/** 上报宿主会话目录的节流（旧 `LAST_SESS_REPORT`）。 */
let lastSessReport = 0;
/** 页面推「批注账变了」→ 重拉本会话分区的节流（旧 `LAST_PUSH_SYNC`）。 */
let lastPushSync = 0;

export function pushSyncAllowed(): boolean {
    const now = Date.now();
    if (now - lastPushSync < 800) {
        return false;
    }
    lastPushSync = now;
    return true;
}

function notesOf(raw: unknown): PageNote[] {
    if (typeof raw !== 'object' || raw === null) {
        return [];
    }
    const list: unknown = (raw as { notes?: unknown }).notes;
    if (!Array.isArray(list)) {
        return [];
    }
    return list.filter((item): item is PageNote => typeof item === 'object' && item !== null);
}

/** 这一章这一条的身份（页面写回入参要的形）。 */
function noteRef(row: PendingRow | null): { chapter: string; id: number } | null {
    const chapter = String((row && row.ch) ?? '');
    const id = Number(row && row.noteId) || 0;
    if (chapter === '' || !id) {
        return null;
    }
    return { chapter, id };
}

/** 历史批注同步：把页面批注档里属于本会话分区的那一圈并进清单。 */
export async function syncFlowAnnotations(sid: string): Promise<number> {
    if (sid === '') {
        return 0;
    }
    try {
        const changed = mergeFlowNotes(sid, notesOf(await apiCall('notes.all', { sid })));
        await reconcileRailRows(sid);
        return changed;
    } catch (error) {
        try {
            console.warn(
                '[novel-creator] 历史批注同步失败：' + (error instanceof Error ? error.message : String(error))
            );
        } catch {
            /* 没有 console 环境就算了 */
        }
        return 0;
    }
}

/** 栏里那行与页面分区对账：页面删掉的→已移出（平台已删除）；分区换走的→已移出（分区不在本会话）；换回本会话的→放回。 */
export async function reconcileRailRows(sid: string): Promise<number> {
    if (sid === '') {
        return 0;
    }
    const rows = loadPending(sid);
    if (!rows.some((row) => noteKeyOf(row) !== '')) {
        return 0;
    }
    let all: PageNote[] = [];
    try {
        all = notesOf(await apiCall('notes.all'));
    } catch {
        return 0;
    }
    const byKey = new Map<string, PageNote>();
    for (const note of all) {
        const ch = note._ch ?? note.ch ?? '';
        const id = Number(note.id) || 0;
        if (ch !== '' && id) {
            byKey.set(`${ch}#${id}`, note);
        }
    }
    let changed = 0;
    for (const row of rows) {
        const key = noteKeyOf(row);
        if (key === '') {
            continue;
        }
        const note = byKey.get(key);
        const nsid = note ? String(note.sid ?? '') : '';
        const want = !note ? '平台已删除' : nsid !== '' && nsid !== sid ? '分区不在本会话' : '';
        if (want !== '') {
            if ((row.state ?? 'active') === 'parked' && row.parkReason === want) {
                continue;
            }
            row.state = 'parked';
            row.parkReason = want;
            changed += 1;
        } else if ((row.state ?? 'active') === 'parked' && row.parkReason) {
            row.state = 'active';
            row.parkReason = '';
            changed += 1;
        }
    }
    if (changed > 0) {
        savePending(sid, rows);
    }
    return changed;
}

/** 全书镜像（只读）：批注栏的「全书」视图直接读页面代发·不落本会话行集。 */
export async function loadMirrorNotes(): Promise<PageNote[] | null> {
    try {
        return notesOf(await apiCall('notes.all'));
    } catch (error) {
        notifyFail(null, '全书批注清单读不出来：' + (error instanceof Error ? error.message : String(error)));
        return null;
    }
}

/** 把一条批注改绑到本会话（全书视图里的唯一动作）。 */
export async function bindNoteToSession(note: PageNote, sid: string): Promise<boolean> {
    const chapter = String(note._ch ?? note.ch ?? '');
    const id = Number(note.id) || 0;
    if (chapter === '' || !id || sid === '') {
        return false;
    }
    try {
        await apiCall('POST /api/note/bind', { chapter, ids: [id], sid: String(sid), stit: '', srole: '' });
        return true;
    } catch (error) {
        notifyFail(null, '改绑失败：' + (error instanceof Error ? error.message : String(error)));
        return false;
    }
}

export async function setFlowNoteText(row: PendingRow, text: string): Promise<boolean> {
    const ref = noteRef(row);
    const t = String(text ?? '');
    if (ref === null || t.trim() === '') {
        return false;
    }
    try {
        await apiCall('POST /api/note/edit', { chapter: ref.chapter, id: ref.id, text: t });
        return true;
    } catch (error) {
        notifyFail(null, '批注正文写回失败：' + (error instanceof Error ? error.message : String(error)));
        return false;
    }
}

export async function setFlowNoteStatus(row: PendingRow, status: string): Promise<boolean> {
    const ref = noteRef(row);
    if (ref === null) {
        return false;
    }
    try {
        await apiCall('POST /api/note/status', { chapter: ref.chapter, id: ref.id, status });
        const sid = row.sessionId || currentSessionId();
        patchPageStatus(sid, Number(row.number) || 0, status);
        return true;
    } catch (error) {
        notifyFail(null, '批注状态写回失败：' + (error instanceof Error ? error.message : String(error)));
        return false;
    }
}

export async function deleteFlowNote(row: PendingRow): Promise<boolean> {
    const ref = noteRef(row);
    if (ref === null) {
        return true;
    }
    try {
        await apiCall('POST /api/note/delete', { chapter: ref.chapter, id: ref.id });
        return true;
    } catch (error) {
        notifyFail(null, '批注删除写回失败：' + (error instanceof Error ? error.message : String(error)));
        return false;
    }
}

/** 改一条批注的正文（本地先落·页面批注档里的正文才是真相：不写回就会被下一次同步盖掉）。 */
export function setNotePending(sid: string, number: number, note: string): void {
    const row = setNoteText(sid, number, note);
    if (row && row.noteId && row.ch) {
        void setFlowNoteText(row, note);
    }
}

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

/** 投递现场日志：每一笔尝试（成／败）由页面代发一行到 `可视化/事件/投递.jsonl`。 */
export function delivLog(rec: Record<string, unknown>): void {
    void apiCall('POST /api/delivlog', rec).catch(() => {
        /* 诊断件·不挡正事 */
    });
}

/** 批注栏那一排动作钮的总入口（状态流转＋写回＋定位）。 */
export function rowAction(sid: string, row: PendingRow, action: string): boolean {
    const number = Number(row && row.number) || 0;
    if (!number) {
        return false;
    }
    if (action === 'accept') {
        setRowState(sid, number, 'accepted');
        void setFlowNoteStatus(row, '☑ 验收');
        return true;
    }
    if (action === 'undoAccept') {
        const stored = loadPending(sid).find((item) => (Number(item.number) || 0) === number) || row;
        const back = stored.acceptedFrom ? stored.acceptedFrom : stored.sentAt ? 'processing' : 'active';
        setRowState(sid, number, back);
        void setFlowNoteStatus(row, pageStatusFromRailState(back));
        return true;
    }
    if (action === 'reopen') {
        setRowState(sid, number, 'active');
        void setFlowNoteStatus(row, '☐ 待处理');
        return true;
    }
    if (action === 'park') {
        setRowState(sid, number, 'parked');
        return true;
    }
    if (action === 'remove') {
        removePending(sid, number);
        void deleteFlowNote(row);
        return true;
    }
    if (action === 'locate') {
        return locateRow(sid, row);
    }
    return false;
}
