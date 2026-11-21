/** 正文功能域＝正文面切片（`GET /api/prose?chapter=第18章`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：路径只从登记件读（`ctx.store.readKind(kind, 章名)`·§8.5），这里不拼路径；
 *        剧情件与验收件可以不存在（尚未拆拍／尚未验收）＝传 null，投影层回「待验收」，不报错；
 *        正文件不存在＝抛错，由派发层回 500 信封并留痕（界面显性报错·禁静默）。 */
import type { ProseSlice } from '@contracts';
import { toChapterName } from '@contracts';
import { assembleProseSlice } from '@runtime';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 正文切片：按登记取正文件＋剧情件＋验收件，交给投影器拼成一片。 */
export async function proseSlice(ctx: ServerContext, chapterRaw: string): Promise<ProseSlice | null> {
    const chapter = toChapterName(chapterRaw);
    if (chapter === null) {
        return null;
    }
    const prose = await ctx.store.readKind('body', chapter);
    const design = ctx.store.exists('design', chapter) ? (await ctx.store.readKind('design', chapter)).value : null;
    const review = ctx.store.exists('review', chapter) ? (await ctx.store.readKind('review', chapter)).value : null;
    const notes = ctx.store.exists('note', chapter) ? (await ctx.store.readKind('note', chapter)).value : [];
    return assembleProseSlice({ chapter, prose: prose.value, design, review, notes });
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/prose', (query) => proseSlice(ctx, query.chapter ?? ''));
}
