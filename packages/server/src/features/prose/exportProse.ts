/** 正文导出功能＝两步：先弹系统文件夹窗让用户选保存处，再按选中的目录写 txt（按章一份·或整本书拼一份）。
 *  使用时机：页面正文面「导出本章」与「导出本书」两枚钮（`POST /api/prose/export` 的 `pick` 与 `export` 两笔·`scope` 带在哪一圏）。
 *  限制：只页面同源（契约 `guard: 'pageOrigin'`）·AI 会话不得代负责人往外写文件；
 *        写文件前再次核对目标目录是绝对路径且在盘上真是目录（不信页面随手拼的路径）；
 *        正文只从登记件读（§8.5）·导出不改任何数据件、不发切片事件；
 *        txt 一律 UTF-8 无 BOM、段间不空行（拼文本的那一段在 `runtime/domain/prose/exportProseTxt.ts`）。
 *        全书那一圏按章号升序拼（序章排首·没正文件的章跳过），章名不写进请求（这一圏不按章取数）。 */
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
    toChapterRef,
    type ChapterName,
    type ChapterProseFile,
    type ProseExportRequest,
    type ProseExportResult,
} from '@contracts';
import { compareChapterDesc, pickFolderDialog, proseTxtFileName, renderProseBookTxt, renderProseTxt } from '@runtime';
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

/** 第一步：弹系统文件夹窗，让用户自由挑保存这一章（或这一本）的文件夹（不替他定默认目录）。 */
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
        chapters: 0,
        fileName: '',
        paras: 0,
        chars: 0,
    };
}

/** 第二步的共用尾巴：把文本写进选中的目录（目录不在就当场建·选中的不是文件夹＝400）。 */
function saveTxt(dir: string, fileName: string, text: string): string {
    if (!path.isAbsolute(dir)) {
        throw new ClientRequestError(400, `保存目录要绝对路径：${dir}`);
    }
    const targetDir = path.resolve(dir);
    if (!existsSync(targetDir)) {
        mkdirSync(targetDir, { recursive: true });
    } else if (!statSync(targetDir).isDirectory()) {
        throw new ClientRequestError(400, `选中的不是文件夹：${targetDir}`);
    }
    const abs = path.join(targetDir, fileName);
    // 无 BOM 的 UTF-8：传统小说软件对 BOM 的兼容参差，写纯字节最稳；行尾用 LF，不插空行。
    writeFileSync(abs, text, { encoding: 'utf8', flag: 'w' });
    return abs;
}

/** 按章导：往选中的目录写这一章的 txt。 */
async function writeExport(ctx: ServerContext, request: ProseExportRequest): Promise<ProseExportResult> {
    const { chapter, prose } = await readChapterProse(ctx, request.chapter);
    const fileName = proseTxtFileName(chapter, request.name);
    const text = renderProseTxt(chapter, prose);
    const abs = saveTxt(request.dir.trim(), fileName, text);
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/prose/export',
        ok: true,
        status: 200,
        relPath: abs,
        inputs: {
            op: 'export',
            scope: 'chapter',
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
        chapters: 1,
        fileName,
        paras: prose.paras.length,
        chars: prose.paras.reduce((sum, para) => sum + Array.from(para.t).length, 0),
    };
}

/** 按全书导（作者 2026-12-03 提「导出本书」）：把当前这本书在盘上有正文件的章按章号升序拼成一份 txt，
 *  默认文件名＝书名。一本都没正文＝404（不写一份空档骗人）。 */
async function writeBookExport(ctx: ServerContext, request: ProseExportRequest): Promise<ProseExportResult> {
    const ordered = [...ctx.registry.chaptersOf('body')].sort(compareChapterDesc).reverse();
    const chapters: { chapter: ChapterName; prose: ChapterProseFile }[] = [];
    let files = 0;
    for (const chapter of ordered) {
        if (!ctx.store.exists('body', chapter)) {
            continue; // 扫盘与读之间那一章被删了：跳过它、不让整本导不出来
        }
        files += 1;
        const prose = (await ctx.store.readKind('body', chapter)).value;
        if ((prose.paras ?? []).length === 0) {
            continue; // 这一章还没落正文：不进这一圈（导出的章数＝真有内容的章）
        }
        chapters.push({ chapter, prose });
    }
    if (chapters.length === 0) {
        throw new ClientRequestError(404, '这本书还没有正文（各章正文件里一段正文都没有）');
    }
    const text = renderProseBookTxt(chapters);
    const fileName = proseTxtFileName(ctx.handle.name, request.name);
    const abs = saveTxt(request.dir.trim(), fileName, text);
    const paras = chapters.reduce((sum, item) => sum + item.prose.paras.length, 0);
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/prose/export',
        ok: true,
        status: 200,
        relPath: abs,
        inputs: {
            op: 'export',
            scope: 'book',
            chapters: chapters.length,
            files,
            fileName,
            paras,
            chars: Array.from(text).length,
        },
    });
    return {
        ok: true,
        picked: '',
        pickError: '',
        written: abs,
        chapter: '',
        chapters: chapters.length,
        fileName,
        paras,
        chars: Array.from(text).length,
    };
}

/** 用例出口（契约 `usecase` 登记的就是这个名字）。 */
export async function exportProseTxt(ctx: ServerContext, request: ProseExportRequest): Promise<ProseExportResult> {
    if (request.op === 'pick') {
        return await pickExportDir(ctx);
    }
    if (request.scope === 'book') {
        return await writeBookExport(ctx, request);
    }
    return await writeExport(ctx, request);
}
