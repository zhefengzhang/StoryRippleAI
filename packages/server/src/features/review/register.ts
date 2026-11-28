/** 验收功能域＝写一条显式判定（`POST /api/review`·只页面同源·与旧基线 `set_review` 同一口径）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  落点（负责人 2026-11-29 定）：判定**写进它判的那一处实体**——拍进 `章节创作/第N章剧情.json` 的 `beats[].review`、
 *  段进 `章节创作/第N章正文.json` 的 `paras[].review`；不再有单独的 `可视化/数据/第N章验收.json`。
 *  限制：条目锁的是**现算**实体指纹（段＝正文 `digest(t)`·拍＝审查面指纹），读侧比对不符即作废；
 *        写盘走原子写 LF＋写前备份，成败都落留痕（`写回.jsonl`）；实体不在件里＝400（不是 500）；
 *        落盘改的是**件里原物**（`readKindRaw`）：只动那一格，其余字段与件里排版原样带过；
 *        写完按被改的那一类（`design`／`body`）发事件（带被改的实体身份），页面据此重取那一格。 */
import type {
    ChapterDesignFile,
    ChapterProseFile,
    CheckSlice,
    ContentHash,
    ReviewWriteRequest,
    ReviewWriteResult,
} from '@contracts';
import { reviewWriteRequestSchema, slicesOfDataFile, toChapterRef } from '@contracts';
import {
    assembleCheckSlice,
    atomicWriteLf,
    beatReviewHash,
    digest,
    nowStamp,
    planReviewWrite,
    renderJson,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { beatsSlice } from '@server/features/beats/register';
import { proseSlice } from '@server/features/prose/register';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 这一笔判定该落进哪一件：拍在剧情件里、段在正文件里（种类名就是登记里那两行）。 */
type ReviewTargetKind = 'design' | 'body';

function targetKindOf(kind: ReviewWriteRequest['kind']): ReviewTargetKind {
    return kind === 'beat' ? 'design' : 'body';
}

/** 当前实体指纹（段＝正文现算·拍＝标题＋梗概＋台本）。找不到实体回空串。 */
async function entityHashOf(ctx: ServerContext, request: ReviewWriteRequest): Promise<ContentHash | ''> {
    if (request.kind === 'para') {
        const prose: ChapterProseFile = (await ctx.store.readKind('body', request.chapter)).value;
        for (const para of prose.paras) {
            if (para.pid === request.ident) {
                return digest(para.t);
            }
        }
        return '';
    }
    if (!ctx.store.exists('design', request.chapter)) {
        return '';
    }
    const design: ChapterDesignFile = (await ctx.store.readKind('design', request.chapter)).value;
    for (const scene of design.scenes) {
        for (const beat of scene.beats) {
            if (beat.id === request.ident) {
                return beatReviewHash(beat);
            }
        }
    }
    return '';
}

/** 写入一条判定（`state` 空＝撤销＝抹掉那一格）·返回写入读数（页面据此就地刷新那一格）。 */
export async function writeReviewEntry(ctx: ServerContext, request: ReviewWriteRequest): Promise<ReviewWriteResult> {
    const kind = targetKindOf(request.kind);
    if (!ctx.store.exists(kind, request.chapter)) {
        throw new ClientRequestError(
            404,
            kind === 'design'
                ? `这一章还没有剧情件，判不了拍：${ctx.handle.relOf(ctx.handle.dataFileOf('design', request.chapter))}`
                : `这一章还没有正文件，判不了段：${ctx.handle.relOf(ctx.handle.dataFileOf('body', request.chapter))}`
        );
    }
    const entityHash = await entityHashOf(ctx, request);
    // 判 2：这一格的锁＝实体当前指纹（段＝正文文字·拍＝拍评审指纹）·不符又没强写＝409。
    const forced = guardRev('这一格判定', request.rev, entityHash, request.force);
    const raw = await ctx.store.readKindRaw(kind, request.chapter);
    const plan = planReviewWrite({
        kind: request.kind,
        ident: request.ident,
        state: request.state,
        entityHash,
        current: raw.value,
        at: nowStamp(),
    });
    if (plan.ok === false) {
        throw new ClientRequestError(400, plan.reason);
    }
    const written = await atomicWriteLf(raw.absPath, renderJson(plan.file, raw.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: raw.relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/review',
        ok: true,
        status: 200,
        relPath: raw.relPath,
        inputs: {
            chapter: request.chapter,
            kind: request.kind,
            ident: request.ident,
            state: request.state,
            into: kind,
            attempts: written.attempts,
            force: forced,
        },
    });
    // 事件按被改的那一件发（`slicesOfDataFile` 里 `design`／`body` 两条都含 `check`·两面与台账一起刷）。
    for (const slice of slicesOfDataFile(kind)) {
        ctx.ring.publish({ slice, ids: [request.ident], kind, origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        rel: raw.relPath,
        chapter: request.chapter,
        kind: request.kind,
        writtenKind: kind,
        ident: request.ident,
        state: request.state,
        removed: plan.removed,
        entry: plan.entry,
        entityHash,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? null : ctx.handle.relOf(written.backupAbs),
        forced,
    };
}

/** 验收台账：拿两面已投影好的切片拼一片（不重算生效态·不存第二份）；
 *  这一章连正文件与剧情件都没有＝404（界面显性报错·不静默呈空台账）。 */
export async function checkSliceOfChapter(ctx: ServerContext, chapterRaw: string): Promise<CheckSlice | null> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        return null;
    }
    const hasBody = ctx.store.exists('body', chapter);
    const hasDesign = ctx.store.exists('design', chapter);
    if (!hasBody && !hasDesign) {
        throw new ClientRequestError(404, `这一章还没有正文件也没有剧情件：${chapter}`);
    }
    const prose = hasBody ? await proseSlice(ctx, chapterRaw) : null;
    const beats = hasDesign ? await beatsSlice(ctx, chapterRaw) : null;
    return assembleCheckSlice({ chapter, prose, beats });
}

/** 处理器入口：body 再过一次写入契约（拿品牌与窄化·写回口宁可多校一次）。 */
export function reviewWriteHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<ReviewWriteResult> {
    const parsed = reviewWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return writeReviewEntry(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/check', (query) => checkSliceOfChapter(ctx, query.chapter ?? ''));
    router.post('POST /api/review', (body) => reviewWriteHandler(ctx, body));
}
