/** 批注功能域＝本章批注切片（读侧）＋六道写回的插槽与处理器：`GET /api/notes`、`POST /api/note`、
 *  `POST /api/note/status`、`POST /api/note/edit`、`POST /api/note/delete`、`POST /api/note/reply`。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  分工：这一份只管「路由登记＋body 过契约＋调用例」；落盘那一半（守卫→计划→原子写＋备份→留痕→发事件）在 `noteWrites.ts`，
 *        投影（`side`／`open`／`h`）在 `noteView.ts`；改会话绑定那道在 `features/sessions/register.ts`（它同时要算批注计数）。
 *  限制：批注件是一个数组（旧基线同形）·缺件读回空表、写回报 404；未收口／已收口的计数只在投影里算一次。 */
import type { IncomingMessage } from 'node:http';
import type {
    ChapterNotesFile,
    NoteCreateResult,
    NoteDeleteResult,
    NoteReplyResult,
    NoteRow,
    NoteRowView,
    NotesSlice,
    NoteWriteResult,
} from '@contracts';
import {
    noteCreateRequestSchema,
    noteDeleteRequestSchema,
    noteEditWriteRequestSchema,
    noteReplyRequestSchema,
    noteStatusWriteRequestSchema,
    toChapterRef,
} from '@contracts';
import type { ServerContext } from '@server/context';
import { digest, noteHash } from '@runtime';
import { ClientRequestError } from '@server/http/errors';
import { isPageOrigin } from '@server/http/guards';
import type { Router } from '@server/http/router';
import { toView } from './noteView';
import { createNote, deleteNote, replyNote, writeNoteStatus, writeNoteText } from './noteWrites';

/** 本章批注切片（缺件＝空表·不报错）。 */
export async function notesSlice(ctx: ServerContext, chapterRaw: string): Promise<NotesSlice | null> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        return null;
    }
    if (!ctx.store.exists('note', chapter)) {
        return { chapter, rows: [], open: 0, closed: 0, rev: digest([]) };
    }
    const items: ChapterNotesFile = (await ctx.store.readKind('note', chapter)).value;
    // 锁用件里原物（不是套上契约默认值的视图）·追加型与条目型写回都拿它对账·判 2：
    // 视图上的 `h` 必须与写侧同一把尺——件里缺可选字段时（旧条目没写 `updated`/`replies`），
    // 套上默认值的视图与件里原物指纹不同，会把页面自己带的 `rev` 顶成永远 409。
    const rawItems: ChapterNotesFile = (await ctx.store.readKindRaw('note', chapter)).value;
    const rawById = new Map<number, NoteRow>(rawItems.map((row) => [row.id, row]));
    const rawRev = digest(rawItems);
    const rows: NoteRowView[] = items.map((note) => ({
        ...toView(note, chapter),
        h: noteHash(rawById.get(note.id) ?? note),
    }));
    const open = rows.filter((row) => row.open).length;
    return { chapter, rows, open, closed: rows.length - open, rev: rawRev };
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
    return replyNote(ctx, parsed.data, isPageOrigin(req, ctx.allowedOrigins));
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/notes', (query) => notesSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/note/status', (body) => statusHandler(ctx, body));
    router.post('POST /api/note/edit', (body) => editHandler(ctx, body));
    router.post('POST /api/note', (body) => createHandler(ctx, body));
    router.post('POST /api/note/delete', (body) => deleteHandler(ctx, body));
    router.post('POST /api/note/reply', (body, req) => replyHandler(ctx, body, req));
}
