/** 章况功能域＝跨章总览（`GET /api/chapterstatus`·第十二屏之后的第十三屏数据源）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：章清单由登记与盘上文件对平得出（六种按章件取并集·同一排序 `compareChapterDesc`·§十七 3）；
 *        每一章的读数一律走各章切片的装配器现算（不在这里另写一套计数）；
 *        这里只读不写（判定与状态的写回归各章面上的写回口）。 */
import type { ChapterName, ChapterStatusSlice } from '@contracts';
import { assembleChapterStatusSlice, compareChapterDesc, type ChapterStatusSource } from '@runtime';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 并集要看六种按章件（验收件只标在位·不参与计数——计数从段与拍的行里来）。 */
const chapterKinds = ['body', 'design', 'note', 'flow', 'state', 'review'] as const;

export async function chapterStatusSlice(ctx: ServerContext): Promise<ChapterStatusSlice> {
    const seen = new Set<ChapterName>();
    const chapters: ChapterName[] = [];
    for (const kind of chapterKinds) {
        for (const chapter of ctx.registry.chaptersOf(kind)) {
            if (seen.has(chapter)) {
                continue;
            }
            seen.add(chapter);
            chapters.push(chapter);
        }
    }
    chapters.sort(compareChapterDesc);

    const sources: ChapterStatusSource[] = [];
    for (const chapter of chapters) {
        sources.push({
            chapter,
            prose: ctx.store.exists('body', chapter) ? (await ctx.store.readKind('body', chapter)).value : null,
            design: ctx.store.exists('design', chapter) ? (await ctx.store.readKind('design', chapter)).value : null,
            review: ctx.store.exists('review', chapter) ? (await ctx.store.readKind('review', chapter)).value : null,
            notes: ctx.store.exists('note', chapter) ? (await ctx.store.readKind('note', chapter)).value : null,
            flow: ctx.store.exists('flow', chapter) ? (await ctx.store.readKind('flow', chapter)).value : null,
            state: ctx.store.exists('state', chapter) ? (await ctx.store.readKind('state', chapter)).value : null,
        });
    }
    return assembleChapterStatusSlice({ chapters: sources });
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/chapterstatus', () => chapterStatusSlice(ctx));
}
