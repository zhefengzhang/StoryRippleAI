/** 按条改一件事（`POST /api/factdoc`）：事实档的一条 `facts` 或一条 `openQuestions` 就地改／删／加。
 *  插槽＝`register(router, ctx)`（与资产卡同一个功能域：改的就是资产屏点开的那一份档）。
 *  口径（判 2 同一把尺）：锁＝`GET /api/asset` 给的那份全文指纹（`rev`），不符且无 `force` ＝ 409 带 `{now}`；
 *        写前备份（`atomicWriteLf` 的 `backupRel`）·写完清这一张卡的缓存并按 `asset` 那条发事件刷屏。
 *  限制：只改 `事实档`（`docType: 'fact'`）——试点目录、世界观与五库那几棵都在这一族（`isStoryGraphPath`）；
 *        五库的路径按**当前书目录**解析（资产库每本书一份·负责人 2026-11-27 定）。
 *        写的是 JSON 而不是 md：一条一条地动，别的条目的字节不被重排。 */
import type { FactDocWriteRequest, FactDocWriteResult } from '@contracts';
import { factDocSchema, slicesOfDataFile } from '@contracts';
import {
    absOfGraphDocPath,
    assetIdsOfBook,
    atomicWriteLf,
    digest,
    isStoryGraphPath,
    planFactDocWrite,
    readStoryGraphText,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';

/** 一份试点事实档的现值文本（读不到＝404）。 */
function readParts(ctx: ServerContext, rel: string): { text: string; raw: Record<string, unknown> } {
    const text = readStoryGraphText(ctx.handle, rel);
    if (text === null) {
        throw new ClientRequestError(404, `这一份试点档不在盘上：${rel}`);
    }
    let raw: unknown;
    try {
        raw = JSON.parse(text);
    } catch {
        throw new ClientRequestError(400, `这一份读不成 JSON，改不了：${rel}`);
    }
    if (typeof raw !== 'object' || raw === null) {
        throw new ClientRequestError(400, `这一份不是 JSON 对象，改不了：${rel}`);
    }
    return { text, raw: raw as Record<string, unknown> };
}

/** 按条写。`force` 只在 409 之后由页面显式带（与所有写回口同一套）。 */
export async function writeFactDoc(ctx: ServerContext, request: FactDocWriteRequest): Promise<FactDocWriteResult> {
    if (!isStoryGraphPath(request.path)) {
        throw new ClientRequestError(
            403,
            `这一份不在可改范围：按条改只开给世界观与事实档：${request.path}——其余档走各自的写回口`
        );
    }
    const { text, raw } = readParts(ctx, request.path);
    if ((raw as { docType?: unknown }).docType !== 'fact') {
        throw new ClientRequestError(400, `这一份不是能按条改的档：${request.path}`);
    }
    const nowHash = digest(text);
    const forced = guardRev(`这一份档（${request.path}）`, request.rev, nowHash, request.force);
    if (request.rev !== '' && request.rev !== nowHash && !forced) {
        throw new ClientRequestError(409, `${request.path} 在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: nowHash,
        });
    }
    const plan = planFactDocWrite(raw, request);
    if (plan.next === null) {
        throw new ClientRequestError(400, plan.error === '' ? '这一笔没排下去' : plan.error);
    }
    // 关系写的对方必须在**本书的资产库**里有档（负责人 2026-11-27 定：没建档就不给写·不是报疑点）。
    if (request.list === 'relations' && request.op === 'update') {
        const rows = Array.isArray(plan.next['relations']) ? (plan.next['relations'] as unknown[]) : [];
        const row = rows[request.index === -1 ? rows.length - 1 : request.index];
        const to = typeof row === 'object' && row !== null ? (row as { to?: unknown }).to : undefined;
        const target = typeof to === 'string' ? to.trim() : '';
        const selfId = typeof plan.next['id'] === 'string' ? plan.next['id'] : '';
        if (target !== '' && target !== selfId && !assetIdsOfBook(ctx.handle.bookDirAbs()).has(target)) {
            throw new ClientRequestError(
                400,
                `关系里的对方「${target}」在这本书的资产库里还没有档——先在对应的库里给它建一张卡，再写这一条关系`
            );
        }
    }
    // 写完必须仍是一份合法的事实档：形状歪了就整笔不落（宁可 400 也不写坏）。
    const checked = factDocSchema.safeParse(plan.next);
    if (!checked.success) {
        throw new ClientRequestError(
            400,
            `改完不合契约：${checked.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    const nextText = `${JSON.stringify(plan.next, null, 2)}\n`;
    let abs: string;
    try {
        abs = absOfGraphDocPath(ctx.handle, request.path);
    } catch {
        throw new ClientRequestError(403, `这一份不在当前书目录里（资产库按当前书解析）：${request.path}`);
    }
    const written = await atomicWriteLf(abs, nextText, {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: request.path,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/factdoc',
        ok: true,
        status: 200,
        relPath: request.path,
        inputs: {
            list: request.list,
            op: request.op,
            index: request.index,
            attempts: written.attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('asset')) {
        ctx.ring.publish({ slice, ids: [request.path], kind: 'asset', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        path: request.path,
        list: request.list,
        index: request.index,
        rev: digest(nextText),
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced,
    };
}
