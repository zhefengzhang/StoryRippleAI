/** 批注功能域＝本章批注切片＋翻状态与改正文两条写回（`GET /api/notes`、`POST /api/note/status`、`POST /api/note/edit`）。
 *  插槽＝`register(router, ctx)`。
 *  限制：批注件是一个数组（旧基线同形）·缺件读回空表、写回报 404；`side` 由 `target` 派生（剧情侧／正文侧合一档）；
 *        未收口与已收口的计数只在这里算一次，正文面与剧情面的「批注派生」那一级读的是同一份规则（不再分叉）；
 *        两条写回都只页面同源＋带条目指纹（`h`）做 409（状态只由负责人翻·正文只由负责人改），
 *        写盘走原子写 LF＋写前备份，成败都落 `写回.jsonl`，写完按登记发事件（带被改的批注 id）。 */
import { existsSync, statSync } from 'node:fs';
import type {
    ChapterNotesFile,
    NoteCreateRequest,
    NoteCreateResult,
    NoteDeleteRequest,
    NoteDeleteResult,
    NoteEditWriteRequest,
    NoteRow,
    NoteRowView,
    NoteStatusWriteRequest,
    NotesSlice,
    NoteWriteResult,
    ParaRow,
} from '@contracts';
import {
    isOpenNote,
    noteCreateRequestSchema,
    noteDeleteRequestSchema,
    noteEditWriteRequestSchema,
    noteStatusWriteRequestSchema,
    slicesOfDataFile,
    toChapterName,
} from '@contracts';
import { atomicWriteLf, nowStamp, noteHash, planNoteCreate, planNoteDelete, planNoteWrite, renderJson } from '@runtime';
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
    const chapter = toChapterName(chapterRaw);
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
    const current: ChapterNotesFile = (await ctx.store.readKindRaw('note', chapter)).value;
    const plan = planNoteWrite({ current, id, ...patch, rev, at: nowStamp() });
    if (plan.conflict && !force) {
        throw new ClientRequestError(409, `批注 #${id} 在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowHash,
        });
    }
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route,
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter,
            id,
            ...(patch.status === undefined ? {} : { status: patch.status }),
            ...(patch.text === undefined ? {} : { textChars: patch.text.trim().length }),
            attempts: written.attempts,
            ...(force && plan.conflict ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('note')) {
        ctx.ring.publish({ slice, ids: [String(id)], kind: 'note', origin: 'self', at: Date.now() });
    }
    const note = plan.note as NoteRow;
    return {
        ok: true,
        chapter,
        note: toView(note, chapter),
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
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
    const current: ChapterNotesFile = ctx.store.exists('note', request.chapter)
        ? (await ctx.store.readKindRaw('note', request.chapter)).value
        : [];
    const paras = request.target === 'para' ? await parasOf(ctx, request.chapter) : [];
    const assetExists = request.target === 'asset' ? fileInProject(ctx, request.path) : false;
    const plan = planNoteCreate({ current, paras, assetExists, input: request, at: nowStamp() });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    const note = plan.note as NoteRow;
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/note',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter: request.chapter,
            target: request.target,
            id: note.id,
            attempts: written.attempts,
        },
    });
    for (const slice of slicesOfDataFile('note')) {
        ctx.ring.publish({ slice, ids: [String(note.id)], kind: 'note', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        chapter: request.chapter,
        note: toView(note, request.chapter),
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
    };
}

/** 删一条批注（只页面同源＋条目指纹·写前备份·旧基线 `/api/notes/delete` 同口径）。 */
export async function deleteNote(ctx: ServerContext, request: NoteDeleteRequest): Promise<NoteDeleteResult> {
    const absPath = ctx.handle.dataFileOf('note', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('note', request.chapter)) {
        throw new ClientRequestError(404, `这一章还没有批注件：${relPath}`);
    }
    const current: ChapterNotesFile = (await ctx.store.readKindRaw('note', request.chapter)).value;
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
    const written = await atomicWriteLf(absPath, renderJson(plan.file), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/note/delete',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter: request.chapter,
            id: request.id,
            left: plan.left,
            attempts: written.attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('note')) {
        ctx.ring.publish({ slice, ids: [String(request.id)], kind: 'note', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        chapter: request.chapter,
        removed: request.id,
        left: plan.left,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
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

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/notes', (query) => notesSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/note/status', (body) => statusHandler(ctx, body));
    router.post('POST /api/note/edit', (body) => editHandler(ctx, body));
    router.post('POST /api/note', (body) => createHandler(ctx, body));
    router.post('POST /api/note/delete', (body) => deleteHandler(ctx, body));
}
