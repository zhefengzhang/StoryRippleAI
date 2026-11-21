/** 批注功能域＝本章批注切片＋六道写回（`GET /api/notes`、`POST /api/note`、`POST /api/note/status`、`POST /api/note/edit`、
 *  `POST /api/note/delete`、`POST /api/note/reply`）。改会话绑定那道在 `features/sessions/register.ts`（它同时要算批注计数）。
 *  插槽＝`register(router, ctx)`。
 *  限制：批注件是一个数组（旧基线同形）·缺件读回空表、写回报 404；`side` 由 `target` 派生（剧情侧／正文侧合一档）；
 *        未收口与已收口的计数只在这里算一次，正文面与剧情面的「批注派生」那一级读的是同一份规则（不再分叉）；
 *        写回只页面同源（回复那道按署名判：署「负责人」须页面同源·AI 会话可署自己角色名）·改正文与删除带条目指纹（`h`）做 409；
 *        落盘、写前备份、留痕与发事件的口径在 `commitNoteFile` 一处。 */
import { existsSync, statSync } from 'node:fs';
import {
    isOpenNote,
    noteCreateRequestSchema,
    noteDeleteRequestSchema,
    noteEditWriteRequestSchema,
    noteReplyRequestSchema,
    noteStatusWriteRequestSchema,
    slicesOfDataFile,
    toChapterRef,
} from '@contracts';
import {
    atomicWriteLf,
    defaultJsonStyle,
    nowStamp,
    noteHash,
    planNoteCreate,
    planNoteDelete,
    planNoteReply,
    planNoteWrite,
    renderJson,
    type JsonStyle,
} from '@runtime';
import type {
    ChapterNotesFile,
    NoteCreateRequest,
    NoteCreateResult,
    NoteDeleteRequest,
    NoteDeleteResult,
    NoteEditWriteRequest,
    NoteReplyRequest,
    NoteReplyResult,
    NoteRow,
    NoteRowView,
    NoteStatusWriteRequest,
    NotesSlice,
    NoteWriteResult,
    ParaRow,
} from '@contracts';
import type { IncomingMessage } from 'node:http';
import { isPageOrigin } from '@server/http/guards';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 一条批注落在哪一侧（`beat`／`scene`／`chapter`＝剧情侧，其余＝正文侧·旧基线 `_side` 同口径）。 */
function sideOf(note: { target?: string | undefined }): 'plot' | 'prose' {
    return note.target === 'beat' || note.target === 'scene' || note.target === 'chapter' ? 'plot' : 'prose';
}

/** 存进件里的条目 → 投影给界面的一行（`h`＝条目现值指纹·写回守卫用）。 */
function toView(note: NoteRow, chapter: string): NoteRowView {
    return { ...note, side: sideOf(note), chapter, open: isOpenNote(note), h: noteHash(note) };
}

/** 本章批注切片（缺件＝空表·不报错）。 */
export async function notesSlice(ctx: ServerContext, chapterRaw: string): Promise<NotesSlice | null> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        return null;
    }
    if (!ctx.store.exists('note', chapter)) {
        return { chapter, rows: [], open: 0, closed: 0 };
    }
    const items: ChapterNotesFile = (await ctx.store.readKind('note', chapter)).value;
    const rows: NoteRowView[] = items.map((note) => toView(note, chapter));
    const open = rows.filter((row) => row.open).length;
    return { chapter, rows, open, closed: rows.length - open };
}

/** 一笔批注写回要改的东西（状态与正文共用同一条链）。 */
interface NotePatch {
    readonly status?: NoteStatusWriteRequest['status'] | undefined;
    readonly text?: string | undefined;
}

/** 落这一笔批注写回（守卫→计划→原子写→留痕→发事件）。 */
/** 落盘＋留痕＋按登记发事件＝四道批注写回共用的尾巴（原子写 LF、写前备份、留痕、发事件带批注 id·口径只有一份）。 */
async function commitNoteFile(
    ctx: ServerContext,
    route: string,
    absPath: string,
    relPath: string,
    file: readonly NoteRow[],
    noteId: number,
    inputs: Record<string, string | number | boolean | null>,
    style: JsonStyle
): Promise<{ attempts: number; backupRel: string }> {
    const written = await atomicWriteLf(absPath, renderJson(file, style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route,
        ok: true,
        status: 200,
        relPath,
        inputs: { ...inputs, attempts: written.attempts },
    });
    for (const slice of slicesOfDataFile('note')) {
        ctx.ring.publish({ slice, ids: [String(noteId)], kind: 'note', origin: 'self', at: Date.now() });
    }
    return {
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
    };
}

async function applyNoteWrite(
    ctx: ServerContext,
    route: string,
    chapter: string,
    id: number,
    patch: NotePatch,
    rev: string,
    force: boolean
): Promise<NoteWriteResult> {
    const absPath = ctx.handle.dataFileOf('note', chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('note', chapter)) {
        throw new ClientRequestError(404, `这一章还没有批注件：${relPath}`);
    }
    // 改写这份件时读的是件里原物（不套契约默认值）：不然第一次写就给每条批注添上默认字段·版本库 diff 成倍爆量。
    const rawNotes = await ctx.store.readKindRaw('note', chapter);
    const current: ChapterNotesFile = rawNotes.value;
    const plan = planNoteWrite({ current, id, ...patch, rev, at: nowStamp() });
    if (plan.conflict && !force) {
        throw new ClientRequestError(409, `批注 #${id} 在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowHash,
        });
    }
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await commitNoteFile(
        ctx,
        route,
        absPath,
        relPath,
        plan.file,
        id,
        {
            chapter,
            id,
            ...(patch.status === undefined ? {} : { status: patch.status }),
            ...(patch.text === undefined ? {} : { textChars: patch.text.trim().length }),
            ...(force && plan.conflict ? { force: 'rev-mismatch' } : {}),
        },
        rawNotes.style
    );
    const note = plan.note as NoteRow;
    return {
        ok: true,
        chapter,
        note: toView(note, chapter),
        attempts: written.attempts,
        backupRel: written.backupRel,
        forced: force && plan.conflict,
    };
}

/** 翻一条批注的状态（只页面同源·带条目指纹）。 */
export function writeNoteStatus(ctx: ServerContext, request: NoteStatusWriteRequest): Promise<NoteWriteResult> {
    return applyNoteWrite(
        ctx,
        'POST /api/note/status',
        request.chapter,
        request.id,
        { status: request.status },
        request.rev,
        request.force
    );
}

/** 改一条批注的正文（只页面同源·带条目指纹）。 */
export function writeNoteText(ctx: ServerContext, request: NoteEditWriteRequest): Promise<NoteWriteResult> {
    return applyNoteWrite(
        ctx,
        'POST /api/note/edit',
        request.chapter,
        request.id,
        { text: request.text },
        request.rev,
        request.force
    );
}

/** 本章正文件的段清单（缺正文件＝空表·段类批注的落点据此校）。 */
async function parasOf(ctx: ServerContext, chapter: string): Promise<readonly ParaRow[]> {
    if (!ctx.store.exists('body', chapter)) {
        return [];
    }
    return (await ctx.store.readKind('body', chapter)).value.paras;
}

/** 资产档路径在不在项目内且在盘上（越界由项目句柄抛错·这里折成「不存在」）。 */
function fileInProject(ctx: ServerContext, rel: string): boolean {
    try {
        const abs = ctx.handle.absOf(rel);
        return existsSync(abs) && statSync(abs).isFile();
    } catch {
        return false;
    }
}

/** 新建一条批注（只页面同源·id＝本章最大值＋1·旧基线 `/api/notes` 同口径）。 */
export async function createNote(ctx: ServerContext, request: NoteCreateRequest): Promise<NoteCreateResult> {
    const absPath = ctx.handle.dataFileOf('note', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    const rawCreate = ctx.store.exists('note', request.chapter)
        ? await ctx.store.readKindRaw('note', request.chapter)
        : null;
    const current: ChapterNotesFile = rawCreate === null ? [] : rawCreate.value;
    const paras = request.target === 'para' ? await parasOf(ctx, request.chapter) : [];
    const assetExists = request.target === 'asset' ? fileInProject(ctx, request.path) : false;
    const plan = planNoteCreate({ current, paras, assetExists, input: request, at: nowStamp() });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const note = plan.note as NoteRow;
    const written = await commitNoteFile(
        ctx,
        'POST /api/note',
        absPath,
        relPath,
        plan.file,
        note.id,
        {
            chapter: request.chapter,
            target: request.target,
            id: note.id,
        },
        rawCreate === null ? defaultJsonStyle : rawCreate.style
    );
    return {
        ok: true,
        chapter: request.chapter,
        note: toView(note, request.chapter),
        attempts: written.attempts,
        backupRel: written.backupRel,
    };
}

/** 删一条批注（只页面同源＋条目指纹·写前备份·旧基线 `/api/notes/delete` 同口径）。 */
export async function deleteNote(ctx: ServerContext, request: NoteDeleteRequest): Promise<NoteDeleteResult> {
    const absPath = ctx.handle.dataFileOf('note', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('note', request.chapter)) {
        throw new ClientRequestError(404, `这一章还没有批注件：${relPath}`);
    }
    const rawDelete = await ctx.store.readKindRaw('note', request.chapter);
    const current: ChapterNotesFile = rawDelete.value;
    const hit = current.find((row) => row.id === request.id);
    if (hit === undefined) {
        throw new ClientRequestError(404, `批注 #${request.id} 不在本章批注件里`);
    }
    const nowHash = noteHash(hit);
    let forced = false;
    if (request.rev !== '' && request.rev !== nowHash) {
        if (!request.force) {
            throw new ClientRequestError(409, `批注 #${request.id} 在载入后又被别处改过——先重取再删，不盖别人的改动`, {
                now: nowHash,
            });
        }
        forced = true;
    }
    const plan = planNoteDelete({ current, id: request.id });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await commitNoteFile(
        ctx,
        'POST /api/note/delete',
        absPath,
        relPath,
        plan.file,
        request.id,
        {
            chapter: request.chapter,
            id: request.id,
            left: plan.left,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
        rawDelete.style
    );
    return {
        ok: true,
        chapter: request.chapter,
        removed: request.id,
        left: plan.left,
        attempts: written.attempts,
        backupRel: written.backupRel,
    };
}

/** 署「负责人」的回复只能由页面提交（旧基线 `_post_api_notes_reply` 同口径）。 */
const ownerSign = '负责人';

/** 回一条批注（方案往来＝追加一条回复·不覆盖别人的往来）。
 *  署「负责人」时要页面同源（`pageOrigin` 由处理器从请求头算）；AI 会话署自己的角色名可写。 */
export async function replyNote(
    ctx: ServerContext,
    request: NoteReplyRequest,
    pageOrigin: boolean
): Promise<NoteReplyResult> {
    const absPath = ctx.handle.dataFileOf('note', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('note', request.chapter)) {
        throw new ClientRequestError(404, `这一章还没有批注件：${relPath}`);
    }
    if (request.by === ownerSign && !pageOrigin) {
        void ctx.journal.append({
            at: new Date().toISOString(),
            route: 'POST /api/note/reply',
            ok: false,
            status: 403,
            relPath,
            inputs: { chapter: request.chapter, id: request.noteId, by: request.by },
        });
        throw new ClientRequestError(403, '署名「负责人」只能由本机页面提交（AI 会话请署自己的角色名）');
    }
    const rawReply = await ctx.store.readKindRaw('note', request.chapter);
    const current: ChapterNotesFile = rawReply.value;
    const plan = planNoteReply({
        current,
        id: request.noteId,
        by: request.by,
        text: request.text,
        at: nowStamp(),
        ...(request.inReplyTo === undefined ? {} : { inReplyTo: request.inReplyTo }),
    });
    if (plan.error !== '') {
        throw new ClientRequestError(404, plan.error);
    }
    const touched = plan.note;
    const reply = plan.reply;
    if (touched === null || reply === null) {
        throw new ClientRequestError(500, '回复排错：条目在排写后消失');
    }
    const written = await commitNoteFile(
        ctx,
        'POST /api/note/reply',
        absPath,
        relPath,
        plan.file,
        request.noteId,
        {
            chapter: request.chapter,
            id: request.noteId,
            rid: reply.rid,
            by: request.by,
            chars: reply.text.length,
        },
        rawReply.style
    );
    return {
        ok: true,
        chapter: request.chapter,
        noteId: request.noteId,
        reply,
        note: toView(touched, request.chapter),
        attempts: written.attempts,
        backupRel: written.backupRel,
    };
}

/** 处理器入口：body 再过一次写入契约（拿品牌与窄化·写回口宁可多校一次）。 */
function statusHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<NoteWriteResult> {
    const parsed = noteStatusWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeNoteStatus(ctx, parsed.data);
}

function editHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<NoteWriteResult> {
    const parsed = noteEditWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeNoteText(ctx, parsed.data);
}

function createHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<NoteCreateResult> {
    const parsed = noteCreateRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return createNote(ctx, parsed.data);
}

function deleteHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<NoteDeleteResult> {
    const parsed = noteDeleteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return deleteNote(ctx, parsed.data);
}

function replyHandler(
    ctx: ServerContext,
    body: Record<string, unknown>,
    req: IncomingMessage
): Promise<NoteReplyResult> {
    const parsed = noteReplyRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return replyNote(ctx, parsed.data, isPageOrigin(req));
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/notes', (query) => notesSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/note/status', (body) => statusHandler(ctx, body));
    router.post('POST /api/note/edit', (body) => editHandler(ctx, body));
    router.post('POST /api/note', (body) => createHandler(ctx, body));
    router.post('POST /api/note/delete', (body) => deleteHandler(ctx, body));
    router.post('POST /api/note/reply', (body, req) => replyHandler(ctx, body, req));
}
