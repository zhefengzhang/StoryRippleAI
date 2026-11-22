/** 剧情件功能域＝改这一拍的字面（`POST /api/design/beat`）＋改一句台词（`POST /api/design/dialogue`）
 *  ＋改台词用的按需详情（`GET /api/beatdialogue`·台词不进逐拍列表）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：剧情件的写入方＝剧情总监（§0.2），页面只改负责人在详情面板上点到的那几个字面字段（旧白名单同尺）；
 *        旧 `POST /api/beat` 的加拍／删拍不迁——那是结构改动（拍号是位置标识·删拍要重排·§0.1 例外），归剧情总监写设计件；
 *        删台词句同样不迁（旧句「台词原句不能清空（要删句走设计件侧）」）；
 *        锁＝整拍指纹（旧 `_rev_bad(body, digest(beat))` 同位）·不符 409 带回现值·`force` 可强写并记留痕；
 *        落盘照件里原有排版（`readKindRaw`＋`renderJson(value, style)`）·写前备份·每一笔尝试落留痕（§0.2 ②）。 */
import type {
    BeatDialogueSlice,
    ChapterDesignFile,
    ContentHash,
    DesignBeatWriteRequest,
    DesignDialogueWriteRequest,
    DesignWriteResult,
} from '@contracts';
import {
    designBeatWriteRequestSchema,
    designDialogueWriteRequestSchema,
    slicesOfDataFile,
    toChapterRef,
} from '@contracts';
import {
    assembleBeatDialogue,
    atomicWriteLf,
    DataFileMissingError,
    digest,
    planDesignBeatWrite,
    planDesignDialogueWrite,
    renderJson,
    type DesignWritePlan,
    type JsonStyle,
    type RawRecord,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 件里原物与契约视图各读一份：视图用来算指纹（与切片行同一把尺），原物用来落盘（不添默认字段）。 */
interface DesignPair {
    readonly view: ChapterDesignFile;
    readonly raw: RawRecord;
    readonly absPath: string;
    readonly relPath: string;
    readonly style: JsonStyle;
}

async function readDesignPair(ctx: ServerContext, chapter: string): Promise<DesignPair> {
    try {
        const raw = await ctx.store.readKindRaw('design', chapter);
        const view = (await ctx.store.readKind('design', chapter)).value;
        return {
            view,
            raw: raw.value,
            absPath: raw.absPath,
            relPath: raw.relPath,
            style: raw.style,
        };
    } catch (error) {
        if (error instanceof DataFileMissingError) {
            throw new ClientRequestError(
                404,
                `该章无剧情件（${ctx.handle.relOf(ctx.handle.dataFileOf('design', chapter))}）`
            );
        }
        throw error;
    }
}

/** 这一拍的现值指纹（按契约视图现算）。找不到那一拍＝null。 */
function beatRevOf(view: ChapterDesignFile, beatId: string): ContentHash | null {
    for (const scene of view.scenes) {
        for (const beat of scene.beats) {
            if (String(beat.id) === beatId) {
                return digest(beat);
            }
        }
    }
    return null;
}

/** 两条写回链共用的落盘尾巴（守卫→原子写＋备份→留痕→按登记发事件）。 */
async function commitDesignWrite(
    ctx: ServerContext,
    route: string,
    chapter: string,
    pair: DesignPair,
    plan: DesignWritePlan,
    beatId: string,
    did: string,
    force: boolean,
    inputs: Record<string, unknown>
): Promise<DesignWriteResult> {
    if (plan.error !== '' || plan.file === null) {
        // 找不到实体＝404·入参不合＝400（与旧平台同位·错误句同字）
        throw new ClientRequestError(
            plan.status === 404 ? 404 : 400,
            plan.error === '' ? '没有可落盘的内容' : plan.error
        );
    }
    if (plan.conflict && !force) {
        throw new ClientRequestError(409, `这一拍（${beatId}）在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowRev,
        });
    }
    const written = await atomicWriteLf(pair.absPath, renderJson(plan.file, pair.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: pair.relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route,
        ok: true,
        status: 200,
        relPath: pair.relPath,
        inputs: {
            ...inputs,
            beatId,
            ...(did === '' ? {} : { did }),
            attempts: written.attempts,
            ...(force ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('design')) {
        ctx.ring.publish({ slice, ids: [beatId], kind: 'design', origin: 'self', at: Date.now() });
    }
    // 落盘后重读一遍算新的整拍指纹回给界面（写缓存按大小与修改时刻换键·这里读到的是新值）
    const after = (await ctx.store.readKind('design', chapter)).value;
    const nextRev = beatRevOf(after, beatId) ?? plan.nowRev;
    return {
        ok: true,
        file: pair.relPath,
        beatId,
        did,
        beatRev: nextRev,
        backupRel: written.backupAbs === null ? null : ctx.handle.relOf(written.backupAbs),
        attempts: written.attempts,
        forced: force && plan.conflict,
    };
}

/** 改台词用的按需详情（件里怎么存的就怎么显·归一后的句子放编辑框）。 */
export async function beatDialogueSlice(
    ctx: ServerContext,
    chapterRaw: unknown,
    beatId: string
): Promise<BeatDialogueSlice> {
    const chapter = toChapterRef(chapterRaw);
    if (chapter === null) {
        throw new ClientRequestError(400, '章号不合法（认 18／10／第18章 三种写法）');
    }
    const pair = await readDesignPair(ctx, chapter);
    const slice = assembleBeatDialogue({ chapter, design: pair.view, beatId });
    if (slice === null) {
        throw new ClientRequestError(404, `该章没有拍 ${beatId}`);
    }
    return slice;
}

/** 改这一拍的字面（白名单由契约挡·这里只管排新件与守卫）。 */
export async function writeDesignBeatFields(
    ctx: ServerContext,
    request: DesignBeatWriteRequest
): Promise<DesignWriteResult> {
    const chapter = request.chapter;
    const pair = await readDesignPair(ctx, chapter);
    const nowRev = beatRevOf(pair.view, request.beatId);
    if (nowRev === null) {
        throw new ClientRequestError(404, `该章没有拍 ${request.beatId}`);
    }
    const plan = planDesignBeatWrite({
        raw: pair.raw,
        nowRev,
        beatId: request.beatId,
        fields: request.fields,
        rev: request.rev,
    });
    return commitDesignWrite(
        ctx,
        'POST /api/design/beat',
        request.chapter,
        pair,
        plan,
        request.beatId,
        '',
        request.force,
        {
            fields: Object.keys(request.fields).join(','),
        }
    );
}

/** 改一句台词（锁的是整拍·与旧口径同位）。 */
export async function writeDesignDialogueFields(
    ctx: ServerContext,
    request: DesignDialogueWriteRequest
): Promise<DesignWriteResult> {
    const chapter = request.chapter;
    const pair = await readDesignPair(ctx, chapter);
    const nowRev = beatRevOf(pair.view, request.beatId);
    if (nowRev === null) {
        throw new ClientRequestError(404, `该章没有拍 ${request.beatId}`);
    }
    const plan = planDesignDialogueWrite({
        raw: pair.raw,
        nowRev,
        beatId: request.beatId,
        did: request.did,
        fields: request.fields,
        rev: request.rev,
    });
    return commitDesignWrite(
        ctx,
        'POST /api/design/dialogue',
        request.chapter,
        pair,
        plan,
        request.beatId,
        request.did,
        request.force,
        {
            fields: Object.keys(request.fields).join(','),
        }
    );
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/beatdialogue', (query) => beatDialogueSlice(ctx, query.chapter, String(query.beatId ?? '')));
    router.post('POST /api/design/beat', (body) => {
        const parsed = designBeatWriteRequestSchema.safeParse(body);
        if (!parsed.success) {
            throw new ClientRequestError(
                400,
                `入参不合契约：${parsed.error.issues.map((issue) => `${issue.path.join('.')}：${issue.message}`).join('；')}`
            );
        }
        return writeDesignBeatFields(ctx, parsed.data);
    });
    router.post('POST /api/design/dialogue', (body) => {
        const parsed = designDialogueWriteRequestSchema.safeParse(body);
        if (!parsed.success) {
            throw new ClientRequestError(
                400,
                `入参不合契约：${parsed.error.issues.map((issue) => `${issue.path.join('.')}：${issue.message}`).join('；')}`
            );
        }
        return writeDesignDialogueFields(ctx, parsed.data);
    });
}
