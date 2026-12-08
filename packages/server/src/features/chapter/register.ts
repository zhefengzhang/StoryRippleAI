/** 章功能域＝章名清单＋建章（页面的章选择器读这一片·章号不写死在代码里·§十七 2 数据驱动）。
 *  插槽＝`register(router, ctx)`。
 *  限制：清单由「登记里带 `{chapter}` 的那一行」与盘上实际文件对平生成（登记没有这一类＝回空表）；
 *        本期只列有正文件的章（kind 默认 `body`），别的种类同一入口传 `kind` 取；
 *        段数按登记逐份读出来（十几章·一次面板载入读一遍）——常驻章索引归 P3（§十二）；
 *        建章走直建（`POST /api/chapter`·负责人 2026-11-26 定：不再走会话请求队列）：
 *        落盘与建书首章同一把尺（`planBookCreate` 的 `chapterSeeds`），流程件从通用流程模板件种（真源在登记·不拿某一章的流程件当源头）。 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { ChapterCreateResult, ChapterListSlice, ChapterRow } from '@contracts';
import { chapterCreateRequestSchema, isDataFileKind, toChapterName, type DataFileKind } from '@contracts';
import { atomicWriteLf, nowStamp, planChapterCreate, renderJson } from '@runtime';
import { flowTemplateOf } from '@server/features/book/flowTemplate';
import { readRegistrySection } from '@server/features/book/registryFile';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

/** 章名清单：按登记扫盘（章号降序·最新的在前）·带段数读数。 */
export async function chapterList(ctx: ServerContext, kindRaw: string): Promise<ChapterListSlice> {
    const kind: DataFileKind = isDataFileKind(kindRaw) ? kindRaw : 'body';
    const chapters: ChapterRow[] = [];
    for (const raw of ctx.registry.chaptersOf(kind)) {
        const chapter = toChapterName(raw);
        if (chapter === null) {
            continue;
        }
        let paras = 0;
        let title = '';
        try {
            const value = (await ctx.store.readKind('body', chapter)).value;
            paras = value.stats?.paras ?? value.paras.length;
            // 章节名（没起名＝空串）：阅读页的页内标题、目录项、上一章／下一章钮都读它。
            title = value.title ?? '';
        } catch {
            paras = 0;
        }
        chapters.push({ chapter, paras, title });
    }
    return { ok: true, kind, chapters };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/chapters', (query) => chapterList(ctx, query.kind ?? 'body'));
    router.post('POST /api/chapter', (body) => createChapter(ctx, body));
}

/** 建一章：按常见新章流程把五件落进当前书目录（剧情件不种·第⑥步剧情设计落件；章名自动排下一个号·不默认造序章）。
 *  已有同名件不动（重入安全）·写回留痕·发事件让章轨与章况重取（页面据此切到新章）。 */
export async function createChapter(ctx: ServerContext, body: Record<string, unknown>): Promise<ChapterCreateResult> {
    const parsed = chapterCreateRequestSchema.safeParse(body);
    if (!parsed.success) {
        throw new ClientRequestError(
            400,
            `入参不合契约：${parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    // 书目段住在登记件里（旧 `书目.json` 已并入·负责人 2026-11-28 定）：现读现写拿当前书那一行。
    const section = (await readRegistrySection(ctx)).section;
    const curBook = section.books.find((row) => row.id === section.cur);
    if (curBook === undefined) {
        // 没有当前书＝章没有家（句柄还指在项目根）：先建书·章要落在书的目录里。
        throw new ClientRequestError(400, '先建一本书再开新章——这一本的书名与目录还没定，章没有落脚处');
    }
    const existing = new Set<string>();
    for (const kind of ['body', 'design', 'flow'] as const) {
        for (const raw of ctx.registry.chaptersOf(kind)) {
            const name = toChapterName(raw);
            if (name !== null) {
                existing.add(name);
            }
        }
    }
    const flowTpl = await flowTemplateOf(ctx);
    const plan = planChapterCreate({
        dir: ctx.handle.bookDir(),
        existing: [...existing],
        flowTemplate: flowTpl.steps,
        flowTemplateEight: flowTpl.eight,
        at: nowStamp(),
    });
    if (plan.error !== '') {
        throw new ClientRequestError(409, plan.error);
    }
    const seeded: string[] = [];
    for (const seed of plan.seeds) {
        const abs = ctx.handle.absOfBook(seed.relPath);
        if (existsSync(abs)) {
            continue;
        }
        mkdirSync(path.dirname(abs), { recursive: true });
        await atomicWriteLf(abs, renderJson(seed.value, { indent: 1, trailingNewline: true, eol: '\n' }));
        seeded.push(seed.relPath);
    }
    ctx.logger.info('已建章（章级五件已种）', { chapter: plan.chapter, seeded: seeded.length });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/chapter',
        ok: true,
        status: 200,
        relPath: `${ctx.handle.bookDir()}/章节创作`,
        inputs: { chapter: plan.chapter, seeded: seeded.length, ...(parsed.data.force ? { force: true } : {}) },
    });
    ctx.ring.publish({ slice: 'chapters', ids: [plan.chapter], kind: 'body', origin: 'self', at: Date.now() });
    ctx.ring.publish({ slice: 'chapterstatus', ids: [plan.chapter], kind: 'body', origin: 'self', at: Date.now() });
    return { ok: true, chapter: plan.chapter, seeded, forced: false };
}
