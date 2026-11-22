/** 会话请求功能域＝队列切片（`GET /api/sessreq`）＋整份替换写回（`POST /api/sessreq`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：这一件的唯一写入方＝页面（旧 `viz_server.py:1406` 同口径·AI 会话不得代写），
 *        派发层按契约 `guard: 'rev'` 挡同源，处理器内再拿队列指纹做 409（旧基线没有这一道·新平台补上：
 *        多个标签页同时开平台时，后写的不能把先写的队列盖掉）；
 *        同内容不重写（旧口径·省一堆备份与一次广播）；
 *        「等的回件到没到」是派生态，只在投影层现算、不落盘（§四 原则 5）——判定要读盘，
 *        所以这里先把这一批条目要看的件一次读齐（≤12 条·走仓储的有界解析缓存），投影器本身保持纯函数。 */
import { existsSync } from 'node:fs';
import { sessReqWriteRequestSchema, slicesOfDataFile, toChapterRef } from '@contracts';
import type { SessReqSlice, SessReqWriteRequest, SessReqWriteResult } from '@contracts';
import type { SessReqFile, SessReqItem } from '@contracts';
import {
    assembleSessReqSlice,
    atomicWriteLf,
    DataFileMissingError,
    defaultJsonStyle,
    nowStamp,
    planSessReqWrite,
    renderJson,
    type JsonStyle,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 项目根内的路径在位与否；越界或非法＝这一条判不了（不进事实表·投影回 unknown）。 */
function pathPresent(ctx: ServerContext, rel: string): boolean {
    try {
        return existsSync(ctx.handle.absOf(rel));
    } catch {
        return false;
    }
}

/** 这一批条目要看的回件在位事实（一次读齐·投影器只查这张表）。 */
interface SessReqFacts {
    /** 有任一按章件在位＝这一章已在章表里。 */
    chapters: Set<string>;
    /** 有剧情件。 */
    designs: Set<string>;
    /** 骨架件里有带拍的候选。 */
    skeletonWithBeats: Set<string>;
    /** 骨架件里有选型（负责人判过）。 */
    skeletonChosen: Set<string>;
    /** 章＋拍号在剧情件里。 */
    beatIds: Set<string>;
    /** 章＋段号在正文件里。 */
    paraIds: Set<string>;
    /** 项目内相对路径在位（世界观条目／资产档这类不带章号的请求）。 */
    paths: Set<string>;
}

function chapterOf(item: SessReqItem): string {
    const chapter = toChapterRef(item.name);
    return chapter === null ? '' : chapter;
}

/** 按条目把要看的件读齐（同一章只读一次·缺件不报错，只是不进事实表）。 */
async function collectFacts(ctx: ServerContext, items: readonly SessReqItem[]): Promise<SessReqFacts> {
    const facts: SessReqFacts = {
        chapters: new Set<string>(),
        designs: new Set<string>(),
        skeletonWithBeats: new Set<string>(),
        skeletonChosen: new Set<string>(),
        beatIds: new Set<string>(),
        paraIds: new Set<string>(),
        paths: new Set<string>(),
    };
    for (const kind of ['body', 'design', 'flow', 'note', 'state', 'skeleton'] as const) {
        for (const chapter of ctx.registry.chaptersOf(kind)) {
            facts.chapters.add(chapter);
        }
    }
    const wanted = new Set<string>();
    for (const item of items) {
        const chapter = chapterOf(item);
        if (chapter !== '') {
            wanted.add(chapter);
        }
        if (item.kind === 'world' || item.kind === 'asset') {
            const rel = item.expectId !== '' ? item.expectId : item.name;
            if (rel !== '' && !facts.paths.has(rel) && pathPresent(ctx, rel)) {
                facts.paths.add(rel);
            }
        }
    }
    for (const chapter of wanted) {
        if (ctx.store.exists('design', chapter)) {
            facts.designs.add(chapter);
            const design = (await ctx.store.readKind('design', chapter)).value;
            // 拍在剧情件里挂在批下（`scenes[].beats[]`·文档序·§0.1 拍号是位置标识）
            for (const scene of design.scenes) {
                for (const beat of scene.beats) {
                    facts.beatIds.add(`${chapter}|${beat.id}`);
                }
            }
        }
        if (ctx.store.exists('body', chapter)) {
            const prose = (await ctx.store.readKind('body', chapter)).value;
            for (const para of prose.paras) {
                facts.paraIds.add(`${chapter}|${para.pid}`);
            }
        }
        if (ctx.store.exists('skeleton', chapter)) {
            const skeleton = (await ctx.store.readKind('skeleton', chapter)).value;
            if (skeleton.options.some((option) => option.beats.length > 0)) {
                facts.skeletonWithBeats.add(chapter);
            }
            if (skeleton.choice !== undefined && skeleton.choice !== null && skeleton.choice.id !== '') {
                facts.skeletonChosen.add(chapter);
            }
        }
    }
    return facts;
}

/** 回件在位判定（纯查表·判不了回 null）。 */
function presentOf(facts: SessReqFacts, item: SessReqItem): boolean | null {
    const chapter = chapterOf(item);
    switch (item.kind) {
        case 'chap':
            return chapter === '' ? null : facts.chapters.has(chapter);
        case 'design':
            return chapter === '' ? null : facts.designs.has(chapter);
        case 'skel':
            return chapter === '' ? null : facts.skeletonWithBeats.has(chapter);
        case 'choice':
            return chapter === '' ? null : facts.skeletonChosen.has(chapter);
        case 'beat':
            return chapter === '' || item.expectId === '' ? null : facts.beatIds.has(`${chapter}|${item.expectId}`);
        case 'para':
            return chapter === '' || item.expectId === '' ? null : facts.paraIds.has(`${chapter}|${item.expectId}`);
        case 'world':
        case 'asset': {
            const rel = item.expectId !== '' ? item.expectId : item.name;
            return rel === '' ? null : facts.paths.has(rel);
        }
        default:
            return null;
    }
}

/** 队列切片：件不在位＝空队列（旧 `load_sessreq` 同口径·这一件由页面自己起头）。 */
export async function sessReqSlice(ctx: ServerContext): Promise<SessReqSlice> {
    const relPath = ctx.handle.relOf(ctx.handle.dataFileOf('sessreq'));
    let file: SessReqFile = { schemaVersion: 1, updatedAt: '', items: [] };
    try {
        file = (await ctx.store.readKind('sessreq')).value;
    } catch (error) {
        if (!(error instanceof DataFileMissingError)) {
            throw error;
        }
    }
    const facts = await collectFacts(ctx, file.items);
    return assembleSessReqSlice({
        relPath,
        file,
        presentOf: (item) => presentOf(facts, item),
    });
}

/** 整份替换写回：归一→同内容不写→指纹不符且没强写＝409→原子写＋备份＋留痕＋发事件。 */
export async function writeSessReqQueue(ctx: ServerContext, request: SessReqWriteRequest): Promise<SessReqWriteResult> {
    const absPath = ctx.handle.dataFileOf('sessreq');
    let raw: { absPath: string; relPath: string; value: SessReqFile; style: JsonStyle } | null = null;
    try {
        raw = await ctx.store.readKindRaw('sessreq');
    } catch (error) {
        if (!(error instanceof DataFileMissingError)) {
            throw error;
        }
    }
    const relPath = raw === null ? ctx.handle.relOf(absPath) : raw.relPath;
    const plan = planSessReqWrite({
        current: raw === null ? null : raw.value,
        items: request.items,
        rev: request.rev,
        at: nowStamp(),
        // 条目投递时刻＝秒（旧 `int(time.time())` 口径·两个页面共读这一件·单位只能跟旧页一致）
        atSeconds: Math.floor(Date.now() / 1000),
    });
    if (plan.conflict && !request.force) {
        throw new ClientRequestError(409, '会话请求队列在载入后又被别处改过——先重取再改，不盖别人的改动', {
            now: plan.nowRev,
        });
    }
    if (plan.unchanged) {
        // 旧口径：同内容不落盘不备份（页面起页都会对一次账）
        return {
            ok: true,
            file: relPath,
            items: plan.items,
            dropped: plan.dropped,
            unchanged: true,
            forced: false,
            attempts: 0,
            backupRel: null,
        };
    }
    const written = await atomicWriteLf(absPath, renderJson(plan.file, raw === null ? defaultJsonStyle : raw.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/sessreq',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            items: plan.items.length,
            dropped: plan.dropped,
            kinds: plan.items.map((item) => item.kind).join(','),
            attempts: written.attempts,
            ...(request.force ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('sessreq')) {
        ctx.ring.publish({ slice, ids: [], kind: 'sessreq', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        file: relPath,
        items: plan.items,
        dropped: plan.dropped,
        unchanged: false,
        forced: request.force && plan.conflict,
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? null : ctx.handle.relOf(written.backupAbs),
    };
}

/** 处理器入口：body 再过一次写入契约（拿窄化与默认值·写回口宁可多校一次）。 */
export function sessReqWriteHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<SessReqWriteResult> {
    const parsed = sessReqWriteRequestSchema.safeParse(body);
    if (!parsed.success) {
        const detail = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ClientRequestError(400, `入参不合契约：${detail}`);
    }
    return writeSessReqQueue(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/sessreq', () => sessReqSlice(ctx));
    router.post('POST /api/sessreq', (body) => sessReqWriteHandler(ctx, body));
}
