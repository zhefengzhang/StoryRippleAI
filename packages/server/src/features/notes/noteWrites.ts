/** 批注的写回管道＝五道写回的落盘那一半（守卫→计划→原子写＋写前备份→留痕→按登记发事件）。
 *  使用时机：`register.ts`（插槽与处理器）调这里的用例；路由登记与读侧切片不在这一份里。
 *  限制：改写这份件时读的是**件里原物**（`readKindRaw`·不套契约默认值）——不然第一次写就给每条批注添上默认字段·版本库 diff 成倍爆量；
 *        落盘照件里原有排版（`renderJson(value, raw.style)`·§九）；
 *        写回只页面同源（回复那道按署名判：署「负责人」须页面同源·AI 会话可署自己角色名）·改正文与删除带条目指纹（`h`）做 409；
 *        落盘、备份、留痕与发事件的口径只在 `commitNoteFile` 一处。 */
import { existsSync, statSync } from 'node:fs';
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
    NoteStatusWriteRequest,
    NoteWriteResult,
    ParaRow,
} from '@contracts';
import { slicesOfDataFile } from '@contracts';
import {
    atomicWriteLf,
    defaultJsonStyle,
    digest,
    nowStamp,
    noteHash,
    planNoteCreate,
    planNoteDelete,
    planNoteReply,
    planNoteWrite,
    renderJson,
    type JsonStyle,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import { toView } from './noteView';

/** 一笔批注写回要改的东西（状态与正文共用同一条链）。 */
interface NotePatch {
    readonly status?: NoteStatusWriteRequest['status'] | undefined;
    readonly text?: string | undefined;
}

/** 署「负责人」的回复只能由页面提交（旧基线 `_post_api_notes_reply` 同口径）。 */
const ownerSign = '负责人';

/** 落盘＋留痕＋按登记发事件＝五道批注写回共用的尾巴（原子写 LF、写前备份、留痕、发事件带批注 id·口径只有一份）。 */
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
    // 判 2：新建是往件里追加·锁＝这份件的现值指纹（`GET /api/notes` 切片上的 `rev`）。
    const forcedCreate = guardRev('这份批注件', request.rev, digest(current), request.force);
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
            force: forcedCreate,
        },
        rawCreate === null ? defaultJsonStyle : rawCreate.style
    );
    return {
        ok: true,
        chapter: request.chapter,
        note: toView(note, request.chapter),
        attempts: written.attempts,
        backupRel: written.backupRel,
        forced: forcedCreate,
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
    // 判 2：回复只动这一条条目·锁＝条目指纹（与状态／正文／删除三道同一把尺·界面行上的 `h`）。
    const hitReply = current.find((row) => row.id === request.noteId);
    const forcedReply =
        hitReply === undefined ? false : guardRev('这条批注', request.rev, noteHash(hitReply), request.force);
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
            force: forcedReply,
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
        forced: forcedReply,
    };
}
