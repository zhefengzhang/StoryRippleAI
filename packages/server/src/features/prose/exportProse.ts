/** 正文导出功能＝两步：先弹系统文件夹窗让用户选保存处，再按选中的目录写这一章的 txt。
 *  使用时机：页面正文面「导出」钮（`POST /api/prose/export` 的 `pick` 与 `export` 两笔）。
 *  限制：只页面同源（契约 `guard: 'pageOrigin'`）·AI 会话不得代负责人往外写文件；
 *        写文件前再次核对目标目录是绝对路径且在盘上真是目录（不信页面随手拼的路径）；
 *        正文只从登记件读（§8.5）·导出不改任何数据件、不发切片事件；
 *        txt 一律 UTF-8 无 BOM、段间不空行（拼文本的那一段在 `runtime/domain/prose/exportProseTxt.ts`）。 */
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { toChapterRef, type ProseExportRequest, type ProseExportResult } from '@contracts';
import { pickFolderDialog, proseTxtFileName, renderProseTxt } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';

/** 正文件不在盘上＝请求本身没错但没这一章（404）；章号认不出＝400。 */
async function readChapterProse(ctx: ServerContext, raw: string) {
    const chapter = toChapterRef(raw);
    if (chapter === null) {
        throw new ClientRequestError(400, `章号认不出：${raw}`);
    }
    if (!ctx.store.exists('body', chapter)) {
        throw new ClientRequestError(404, `正文件不存在：${ctx.handle.relOf(ctx.handle.dataFileOf('body', chapter))}`);
    }
    const prose = (await ctx.store.readKind('body', chapter)).value;
    return { chapter, prose };
}

/** 第一步：弹系统文件夹窗，让用户自由挑保存这一章的文件夹（不替他定默认目录）。 */
async function pickExportDir(ctx: ServerContext): Promise<ProseExportResult> {
    const picked = await pickFolderDialog({
        title: '选一个文件夹保存正文 txt',
        startAbs: ctx.handle.rootAbs,
    });
    return {
        ok: true,
        picked: picked.picked ? picked.absPath : '',
        pickError: picked.error,
        written: '',
        chapter: '',
        fileName: '',
        paras: 0,
        chars: 0,
    };
}

/** 第二步：往选中的目录写 txt。目录不存在就当场建（用户在窗口里新建的那一格可能被系统提前收掉）。 */
async function writeExport(ctx: ServerContext, request: ProseExportRequest): Promise<ProseExportResult> {
    const { chapter, prose } = await readChapterProse(ctx, request.chapter);
    const dir = request.dir.trim();
    if (!path.isAbsolute(dir)) {
        throw new ClientRequestError(400, `保存目录要绝对路径：${dir}`);
    }
    const targetDir = path.resolve(dir);
    if (!existsSync(targetDir)) {
        mkdirSync(targetDir, { recursive: true });
    } else if (!statSync(targetDir).isDirectory()) {
        throw new ClientRequestError(400, `选中的不是文件夹：${targetDir}`);
    }
    const fileName = proseTxtFileName(chapter, request.name);
    const abs = path.join(targetDir, fileName);
    const text = renderProseTxt(chapter, prose);
    // 无 BOM 的 UTF-8：传统小说软件对 BOM 的兼容参差，写纯字节最稳；行尾用 LF，不插空行。
    writeFileSync(abs, text, { encoding: 'utf8', flag: 'w' });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/prose/export',
        ok: true,
        status: 200,
        relPath: abs,
        inputs: {
            op: 'export',
            chapter,
            fileName,
            paras: prose.paras.length,
            chars: Array.from(text).length,
        },
    });
    return {
        ok: true,
        picked: '',
        pickError: '',
        written: abs,
        chapter,
        fileName,
        paras: prose.paras.length,
        chars: prose.paras.reduce((sum, para) => sum + Array.from(para.t).length, 0),
    };
}

/** 用例出口（契约 `usecase` 登记的就是这个名字）。 */
export async function exportProseTxt(ctx: ServerContext, request: ProseExportRequest): Promise<ProseExportResult> {
    if (request.op === 'pick') {
        return await pickExportDir(ctx);
    }
    return await writeExport(ctx, request);
}
