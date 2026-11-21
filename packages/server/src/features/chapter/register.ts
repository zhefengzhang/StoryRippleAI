/** 章功能域＝章名清单（页面的章选择器读这一片·章号不写死在代码里·§十七 2 数据驱动）。
 *  插槽＝`register(router, ctx)`。
 *  限制：清单由「登记里带 `{chapter}` 的那一行」与盘上实际文件对平生成（登记没有这一类＝回空表）；
 *        本期只列有正文件的章（kind 默认 `body`），别的种类同一入口传 `kind` 取；
 *        段数按登记逐份读出来（十几章·一次面板载入读一遍）——常驻章索引归 P3（§十二）。 */
import type { ChapterListSlice, ChapterRow } from '@contracts';
import { isDataFileKind, toChapterName, type DataFileKind } from '@contracts';
import type { ServerContext } from '@server/context';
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
        try {
            const value = (await ctx.store.readKind('body', chapter)).value;
            paras = value.stats?.paras ?? value.paras.length;
        } catch {
            paras = 0;
        }
        chapters.push({ chapter, paras });
    }
    return { ok: true, kind, chapters };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/chapters', (query) => chapterList(ctx, query.kind ?? 'body'));
}
