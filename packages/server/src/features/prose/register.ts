/** 正文功能域＝正文面切片（`GET /api/prose?chapter=第18章`）＋正文段写回（`POST /api/para`）＋章标题写回（`POST /api/prose/title`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：路径只从登记件读（`ctx.store.readKind(kind, 章名)`·§8.5），这里不拼路径；
 *        剧情件可以不存在（尚未拆拍）＝传 null，投影层回「待验收」，不报错；
 *        正文件不存在＝抛错，由派发层回 500 信封并留痕（界面显性报错·禁静默）；
 *        段写回只页面同源（派发层按契约 `guard: 'rev'` 挡）＋带**这一段自己的内容指纹**做 409
 *        （旧基线 `viz_server.py:1449 _post_api_para` 同口径：AI 会话不得代写）、
 *        改写读的是件里原物并按件里原有排版落盘（`readKindRaw`＋`renderJson(value, style)`），
 *        改字后顺手抹掉这一段的显式验收判定（判定内联在这一段上·同一次写回里收口·实体变了旧判定不再作数）。 */
import type {
    ChapterProseFile,
    ProseExportRequest,
    ProseSlice,
    ProseTitleWriteRequest,
    ProseTitleWriteResult,
    ProseWriteRequest,
    ProseWriteResult,
} from '@contracts';
import { proseTitleWriteRequestSchema, proseWriteRequestSchema, slicesOfDataFile, toChapterRef } from '@contracts';
import { assembleProseSlice, atomicWriteLf, nowStamp, planProseTitle, planProseWrite, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';
import { exportProseTxt } from '@server/features/prose/exportProse';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 正文切片：按登记取正文件＋剧情件＋批注件，交给投影器拼成一片（判定内联在那两件里）。 */
export async function proseSlice(ctx: ServerContext, chapterRaw: string): Promise<ProseSlice | null> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        return null;
    }
    const prose = await ctx.store.readKind('body', chapter);
    const design = ctx.store.exists('design', chapter) ? (await ctx.store.readKind('design', chapter)).value : null;
    const notes = ctx.store.exists('note', chapter) ? (await ctx.store.readKind('note', chapter)).value : [];
    return assembleProseSlice({ chapter, prose: prose.value, design, notes });
}

/** 写一段正文（改字或删段·旧基线 `POST /api/para` 同口径：按 `pid` 定位·改后重算段指纹与章级统计）。 */
export async function writeProsePara(ctx: ServerContext, request: ProseWriteRequest): Promise<ProseWriteResult> {
    const absPath = ctx.handle.dataFileOf('body', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('body', request.chapter)) {
        throw new ClientRequestError(404, `正文件不存在：${relPath}`);
    }
    const raw = await ctx.store.readKindRaw('body', request.chapter);
    const current: ChapterProseFile = raw.value;
    const plan = planProseWrite({
        current,
        pid: request.pid,
        text: request.text,
        del: request.del,
        rev: request.rev,
        at: nowStamp(),
    });
    if (plan.conflict && !request.force) {
        throw new ClientRequestError(409, `${request.pid} 在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowHash,
        });
    }
    if (plan.file === null) {
        const notFound = plan.error.includes('不在这一章的正文里');
        throw new ClientRequestError(notFound ? 404 : 400, plan.error === '' ? '这一段没排下去' : plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file, raw.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/para',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter: request.chapter,
            pid: request.pid,
            ...(request.del ? { del: true } : { chars: Array.from(request.text).length }),
            attempts: written.attempts,
            ...(request.force && plan.conflict ? { force: 'rev-mismatch' } : {}),
        },
    });
    const cleared = plan.reviewCleared;
    for (const slice of slicesOfDataFile('body')) {
        ctx.ring.publish({ slice, ids: [request.pid], kind: 'para', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        chapter: request.chapter,
        pid: request.pid,
        deleted: request.del,
        para: plan.para,
        stats: plan.stats,
        reviewCleared: cleared,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: request.force && plan.conflict,
    };
}

/** 写章标题（只改正文件 `title` 那一格·作者 2026-12-03 提：正文面要能看与改章节名称）。
 *  锁＝整件指纹（与正文切片的 `rev` 同一把尺）·写前备份·只页面同源。 */
export async function writeProseTitle(
    ctx: ServerContext,
    request: ProseTitleWriteRequest
): Promise<ProseTitleWriteResult> {
    const absPath = ctx.handle.dataFileOf('body', request.chapter);
    const relPath = ctx.handle.relOf(absPath);
    if (!ctx.store.exists('body', request.chapter)) {
        throw new ClientRequestError(404, `正文件不存在：${relPath}`);
    }
    const raw = await ctx.store.readKindRaw('body', request.chapter);
    const plan = planProseTitle({
        current: raw.value,
        title: request.title,
        rev: request.rev,
        at: nowStamp(),
    });
    if (plan.conflict && !request.force) {
        throw new ClientRequestError(
            409,
            `${request.chapter} 的正文在载入后又被别处改过——先重取再改标题，不盖别人的改动`,
            { now: plan.nowHash }
        );
    }
    if (plan.file === null) {
        throw new ClientRequestError(400, plan.error === '' ? '这一笔标题没排下去' : plan.error);
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file, raw.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/prose/title',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            chapter: request.chapter,
            titleChars: Array.from(plan.title).length,
            attempts: written.attempts,
            ...(request.force && plan.conflict ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('body')) {
        ctx.ring.publish({ slice, ids: [request.chapter], kind: 'title', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        chapter: request.chapter,
        title: plan.title,
        stats: plan.stats,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced: request.force && plan.conflict,
    };
}

/** 处理器入口：body 再过一次写入契约（拿品牌与窄化·写回口宁可多校一次）。 */
function paraHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<ProseWriteResult> {
    const parsed = proseWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeProsePara(ctx, parsed.data);
}

/** 章标题写回的处理器入口（同样先过一遍契约）。 */
function titleHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<ProseTitleWriteResult> {
    const parsed = proseTitleWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writeProseTitle(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/prose', (query) => proseSlice(ctx, query.chapter ?? ''));
    router.post('POST /api/para', (body) => paraHandler(ctx, body));
    router.post('POST /api/prose/title', (body) => titleHandler(ctx, body));
    router.post('POST /api/prose/export', (body) => exportProseTxt(ctx, body as ProseExportRequest));
}
