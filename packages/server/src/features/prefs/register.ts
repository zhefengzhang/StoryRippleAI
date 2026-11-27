/** 偏好功能域＝偏好档的只读切片与按块写回（`GET /api/prefs`、`POST /api/prefs`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  写回口径（判 2·旧基线 `tools/viz_server.py:1347` 是整文件重写无守卫·那条不搬）：
 *        每一块各锁各的（块指纹＝件里原物那一块现算·读侧切片块视图上的 `h` 就是它·两侧同一处算）；
 *        页面把编辑后的节与块交回来，端口只把真变了的那几块换下去·没动的块连字节都不改；
 *        件级还有一道 `rev`（这份件的现值指纹）兜底：节本身有增删／改标题时只认这一道；
 *        「没变不动盘」按要落的那一份与件里原物现算比（不按块数·删节这类也是 0 块）。
 *  限制：偏好档归书籍项目侧（负责人 2026-11-28 定：平台不登记不持有·按当前书目录的约定名读）：缺件＝ 404（「这本书目录下没有 章节创作偏好.json」）；
 *        切片上的 `raw`＝件里原物的文本（按件自己的 JSON 样式重排）·编辑页签改的就是这一份，不是界面投影。 */
import { existsSync } from 'node:fs';
import {
    normalizePrefsFile,
    normalizePrefsSections,
    prefsFileSchema,
    prefsWriteRequestSchema,
    slicesOfDataFile,
    type PrefsSlice,
    type PrefsWriteRequest,
    type PrefsWriteResult,
} from '@contracts';
import { assemblePrefsSlice, atomicWriteLf, detectJsonStyle, digest, planPrefsWrite, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';
import type { Router } from '@server/http/router';

/** 件里原物一次取齐（读侧与写侧都从这一处拿·判 2 那条「同源」靠的就是它）。
 *  路径按当前书目录的约定名（`章节创作偏好.json`）——这一族不在登记里（平台不持有·负责人 2026-11-28 定）。 */
async function readPrefsRaw(ctx: ServerContext): Promise<{
    absPath: string;
    relPath: string;
    value: unknown;
    style: Parameters<typeof renderJson>[1];
}> {
    const absPath = ctx.handle.bookFileOf('章节创作偏好.json');
    if (!existsSync(absPath)) {
        throw new ClientRequestError(404, `这本书目录下没有 章节创作偏好.json（${ctx.handle.relOf(absPath)}）`);
    }
    const text = await ctx.store.readText(absPath);
    let value: unknown;
    try {
        value = JSON.parse(text);
    } catch (error) {
        throw new ClientRequestError(
            500,
            `章节创作偏好.json 解析失败：${error instanceof Error ? error.message : String(error)}`
        );
    }
    return { absPath, relPath: ctx.handle.relOf(absPath), value, style: detectJsonStyle(text) };
}

/** 偏好切片：节与块分形投影＋每块指纹＋件指纹（都按件里原物现算）。 */
export async function prefsSlice(ctx: ServerContext): Promise<PrefsSlice> {
    const raw = await readPrefsRaw(ctx);
    // 简写形的节（`{topic, preference}`·创作会话落笔那一形）先折成规范形再过契约：件里原物 `raw.value` 不动·
    // `rev` 与每块 `h` 仍按盘上那一份现算（写回侧同一把尺·见契约 `normalizePrefsFile` 的「这是视图不是落盘」）。
    const parsed = prefsFileSchema.safeParse(normalizePrefsFile(raw.value));
    if (!parsed.success) {
        throw new ClientRequestError(
            500,
            `章节创作偏好.json 不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return assemblePrefsSlice({
        relPath: raw.relPath,
        file: parsed.data,
        rawFile: raw.value,
        rawText: renderJson(raw.value, raw.style),
    });
}

/** 按块写回偏好：只动真变了的那几块（旧那套整文件重写不搬）。 */
export async function writePrefsBlocks(ctx: ServerContext, request: PrefsWriteRequest): Promise<PrefsWriteResult> {
    const raw = await readPrefsRaw(ctx);
    const parsed = prefsFileSchema.safeParse(normalizePrefsFile(raw.value));
    if (!parsed.success) {
        throw new ClientRequestError(500, '章节创作偏好.json 读不出结构·先修件再写');
    }
    const plan = planPrefsWrite({
        current: parsed.data,
        rawFile: raw.value,
        sections: request.sections,
        blockRevs: request.blockRevs,
        rev: request.rev,
    });
    if (plan.error !== '') {
        throw new ClientRequestError(400, plan.error);
    }
    if (plan.conflict && !request.force) {
        throw new ClientRequestError(409, `${plan.conflictLabel}在载入后又被别处改过——先重取再改，不盖别人的改动`, {
            now: plan.nowHash,
        });
    }
    const forced = guardRev(plan.conflictLabel, request.rev, plan.nowHash, request.force);
    if (plan.file === null) {
        throw new ClientRequestError(400, '这一笔没排下去');
    }
    const relPath = raw.relPath;
    // 「一字都没变」按**要落的那一份**与件里原物比（不按块数·块数会骗人：删掉最后一节也是 0 块，得落盘）。
    if (digest(plan.file) === digest(raw.value)) {
        // 一个字都没变：不动盘（也不留一份跟自己一样的备份）。
        return {
            ok: true,
            file: relPath,
            written: 0,
            skipped: plan.skipped,
            sections: plan.file.sections.length,
            rev: digest(raw.value),
            attempts: 0,
            backupRel: '',
            forced: false,
        };
    }
    const written = await atomicWriteLf(raw.absPath, renderJson(plan.file, raw.style), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: relPath,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/prefs',
        ok: true,
        status: 200,
        relPath,
        inputs: {
            written: plan.written,
            skipped: plan.skipped,
            attempts: written.attempts,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    for (const slice of slicesOfDataFile('prefs')) {
        ctx.ring.publish({ slice, ids: [], kind: 'prefs', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        file: relPath,
        written: plan.written,
        skipped: plan.skipped,
        sections: plan.file.sections.length,
        rev: digest(plan.file),
        attempts: written.attempts,
        backupRel: written.backupAbs === null ? '' : ctx.handle.relOf(written.backupAbs),
        forced,
    };
}

function prefsWriteHandler(ctx: ServerContext, body: Record<string, unknown>): Promise<PrefsWriteResult> {
    // 入参里的节也折一次（编辑页签交回的可能就是件里那份简写形）·与读侧同一个口径。
    const parsed = prefsWriteRequestSchema.safeParse({ ...body, sections: normalizePrefsSections(body.sections) });
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    return writePrefsBlocks(ctx, parsed.data);
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/prefs', () => prefsSlice(ctx));
    router.post('POST /api/prefs', (body) => prefsWriteHandler(ctx, body));
}
