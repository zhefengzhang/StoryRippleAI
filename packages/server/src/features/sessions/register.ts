/** 会话分区功能域＝分区清单的读与四处写（`GET /api/sessions`、`POST /api/sessions/bind`、`POST /api/note/bind`、`POST /api/sessions`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  分工：这一份只管「路由登记＋body 过契约＋调用例」；落盘那一半（守卫→计划→原子写＋备份→留痕→发事件）在 `runtime/domain/sessions`。
 *  限制：分区登记件里的会话清单由插件上报（`POST /api/sessions`·插件不直发、由页面同源代发），页面只写两样——
 *        平台绑定（`bound`）与批注落在哪个分区（批注件里的 `sid/stit/srole`）；
 *        写都只页面同源（AI 会话不得代写·旧基线同口径），写盘走原子写 LF＋写前备份＋留痕；
 *        批注计数每次现聚（真源在批注档里·这里不落第二份计数）。 */
import type {
    ChapterNotesFile,
    NoteBindRequest,
    NoteBindResult,
    SessionBindRequest,
    SessionBindResult,
    SessionCounts,
    SessionPartitionFile,
    SessionReportRequest,
    SessionReportResult,
    SessionsSlice,
    SliceKey,
} from '@contracts';
import {
    isOpenNote,
    noteBindRequestSchema,
    sessionBindRequestSchema,
    sessionReportRequestSchema,
    slicesOfDataFile,
} from '@contracts';
import {
    assembleSessionsSlice,
    atomicWriteLf,
    BoundedLru,
    defaultJsonStyle,
    digest,
    nowStamp,
    planNoteBind,
    planSessionBind,
    planSessionReport,
    renderJson,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 缺登记件时的空壳（旧基线 `load_sessions` 同口径：读不到就给空清单·不报错）。 */
function emptyPartition(): SessionPartitionFile {
    return { schema: 'note-sessions-v1', bound: '', sessions: [], archived: [], workspaces: [], updatedAt: '' };
}

/** 按分区聚合的批注计数缓存（判 9）：每次全量重扫所有章批注是「随章数线性增长」的那类·
 *  键＝各章批注件的 `mtimeMs:size` 拼串（改一笔即换键·不手工失效）。 */
const noteCountCache = new BoundedLru<Map<string, SessionCounts>>({
    maxEntries: 4,
    maxBytes: 1024 * 1024,
    bytesOf: (counts) => counts.size * 128,
});

/** 全书批注按分区聚合的计数（键 `''`＝未绑定·旧基线 `sess_counts(all_notes())` 同口径）。 */
async function noteCountsBySid(ctx: ServerContext): Promise<Map<string, SessionCounts>> {
    const stampParts: string[] = [];
    for (const chapter of ctx.registry.chaptersOf('note')) {
        stampParts.push(`${chapter}=${await ctx.store.stampOf('note', chapter)}`);
    }
    const stamp = stampParts.join(';');
    const cached = noteCountCache.get(stamp);
    if (cached !== undefined) {
        return cached;
    }
    const counts = new Map<string, SessionCounts>();
    for (const chapter of ctx.registry.chaptersOf('note')) {
        const notes: ChapterNotesFile = (await ctx.store.readKindRaw('note', chapter)).value;
        for (const note of notes) {
            const sid = note.sid ?? '';
            const row = counts.get(sid) ?? { total: 0, open: 0, closed: 0 };
            row.total += 1;
            if (isOpenNote(note)) {
                row.open += 1;
            } else {
                row.closed += 1;
            }
            counts.set(sid, row);
        }
    }
    noteCountCache.set(stamp, counts);
    return counts;
}

/** 会话分区切片（缺登记件＝空清单·不报错）。 */
export async function sessionsSlice(ctx: ServerContext): Promise<SessionsSlice> {
    const counts = await noteCountsBySid(ctx);
    if (!ctx.store.exists('noteSession')) {
        return assembleSessionsSlice({
            file: emptyPartition(),
            relPath: ctx.handle.relOf(ctx.handle.dataFileOf('noteSession')),
            counts,
            rev: digest(emptyPartition()),
        });
    }
    const read = await ctx.store.readKind('noteSession');
    // 锁用件里原物（不套契约默认值）·两处写回拿它对账·判 2。
    const rawRev = digest((await ctx.store.readKindRaw('noteSession')).value);
    return assembleSessionsSlice({ file: read.value, relPath: read.relPath, counts, rev: rawRev });
}

/** 一笔写回的收尾（留痕＋按登记发事件）。 */
function journalAndPublish(
    ctx: ServerContext,
    route: string,
    relPath: string,
    kind: string,
    ids: readonly string[],
    slices: readonly SliceKey[],
    inputs: Record<string, string | number | boolean | null>
): void {
    void ctx.journal.append({ at: new Date().toISOString(), route, ok: true, status: 200, relPath, inputs });
    for (const slice of slices) {
        ctx.ring.publish({ slice, ids: [...ids], kind, origin: 'self', at: Date.now() });
    }
}

/** 绑定／解绑平台当前会话（只页面同源·旧基线 `/api/sessions/bind` 同口径）。 */
export async function bindSession(ctx: ServerContext, request: SessionBindRequest): Promise<SessionBindResult> {
    const absPath = ctx.handle.dataFileOf('noteSession');
    const relPath = ctx.handle.relOf(absPath);
    const rawSession = ctx.store.exists('noteSession') ? await ctx.store.readKindRaw('noteSession') : null;
    const current: SessionPartitionFile = rawSession === null ? emptyPartition() : rawSession.value;
    // 判 2：绑定只改这一份分区件·锁＝件的现值指纹（`GET /api/sessions` 切片上的 `rev`）。
    const forcedBind = guardRev('这份会话分区件', request.rev, digest(current), request.force);
    const style = rawSession === null ? defaultJsonStyle : rawSession.style;
    const plan = planSessionBind({ current, sid: request.sid, title: request.title, at: nowStamp() });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.next, style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    journalAndPublish(
        ctx,
        'POST /api/sessions/bind',
        relPath,
        'noteSession',
        [plan.bound],
        slicesOfDataFile('noteSession'),
        {
            bound: plan.bound,
            attempts: written.attempts,
            force: forcedBind,
        }
    );
    return {
        ok: true,
        bound: plan.bound,
        title: plan.title,
        rel: relPath,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: forcedBind,
    };
}

/** 把一批批注归到某个会话分区（空 `sid`＝退回未绑定·旧基线 `/api/notes/bind` 同口径）。 */
export async function bindNotes(ctx: ServerContext, request: NoteBindRequest): Promise<NoteBindResult> {
    const absPath = ctx.handle.dataFileOf('note', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('note', request.chapter)) {
        throw new ClientRequestError(404, `这一章还没有批注件：${relPath}`);
    }
    const rawNotes = await ctx.store.readKindRaw('note', request.chapter);
    const current: ChapterNotesFile = rawNotes.value;
    // 判 2：改绑是批量改这份件里的若干条·锁＝件的现值指纹。
    const forcedNoteBind = guardRev('这份批注件', request.rev, digest(current), request.force);
    const plan = planNoteBind({
        current,
        ids: request.ids,
        sid: request.sid,
        stit: request.stit,
        srole: request.srole,
        at: nowStamp(),
    });
    if (plan.error !== '') {
        throw new ClientRequestError(404, plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.next, rawNotes.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    journalAndPublish(
        ctx,
        'POST /api/note/bind',
        relPath,
        'note',
        plan.bound.map((id) => String(id)),
        [...slicesOfDataFile('note'), 'sessions'],
        {
            chapter: request.chapter,
            sid: request.sid.trim(),
            bound: plan.bound.length,
            attempts: written.attempts,
            force: forcedNoteBind,
        }
    );
    return {
        ok: true,
        chapter: request.chapter,
        bound: plan.bound,
        missing: plan.missing,
        sid: request.sid.trim(),
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: forcedNoteBind,
    };
}

/** 处理器入口：body 再过一次写入契约（写回口宁可多校一次）。 */
function bindSessionHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<SessionBindResult> {
    const parsed = sessionBindRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return bindSession(ctx, parsed.data);
}

/** 插件上报宿主会话目录（旧基线 `/api/sessions` 同口径·只页面与插件写·AI 会话不得写）。
 *  锁＝这份分区件的现值指纹（读侧 `GET /api/sessions` 的 `rev` 算的是 `readKindRaw` 的原物·判 2）。 */
export async function reportSessions(ctx: ServerContext, request: SessionReportRequest): Promise<SessionReportResult> {
    const absPath = ctx.handle.dataFileOf('noteSession');
    const relPath = ctx.handle.relOf(absPath);
    const rawSession = ctx.store.exists('noteSession') ? await ctx.store.readKindRaw('noteSession') : null;
    const current: SessionPartitionFile = rawSession === null ? emptyPartition() : rawSession.value;
    const forcedReport = guardRev('这份会话分区件', request.rev, digest(current), request.force);
    const style = rawSession === null ? defaultJsonStyle : rawSession.style;
    const plan = planSessionReport({
        current,
        sessions: request.sessions,
        archived: request.archived,
        workspaces: request.workspaces,
        scope: request.scope,
        replace: request.replace,
        ws: request.ws,
        at: nowStamp(),
    });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.next, style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    const ids = plan.next.sessions.map((row) => String(row.sid ?? '')).filter((sid) => sid !== '');
    journalAndPublish(ctx, 'POST /api/sessions', relPath, 'noteSession', ids, slicesOfDataFile('noteSession'), {
        touched: plan.touched,
        replace: request.replace,
        scope: request.scope,
        ws: request.ws,
        workspaces: request.workspaces.length,
        attempts: written.attempts,
        force: forcedReport,
    });
    return {
        ok: true,
        touched: plan.touched,
        file: relPath,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: forcedReport,
        rev: digest(plan.next),
    };
}

function bindNotesHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<NoteBindResult> {
    const parsed = noteBindRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return bindNotes(ctx, parsed.data);
}

function reportSessionsHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<SessionReportResult> {
    const parsed = sessionReportRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => `${issue.path.join('.')}：${issue.message}`).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return reportSessions(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/sessions', () => sessionsSlice(ctx));
    router.post('POST /api/sessions', (body) => reportSessionsHandler(ctx, body));
    router.post('POST /api/sessions/bind', (body) => bindSessionHandler(ctx, body));
    router.post('POST /api/note/bind', (body) => bindNotesHandler(ctx, body));
}
