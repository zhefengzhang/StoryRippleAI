/** 剧情功能域＝逐拍切片（`GET /api/beats?chapter=第18章`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：路径只从登记件读（`ctx.store.readKind(kind, 章名)`·§8.5），这里不拼路径；
 *        缺验收件／缺骨架件＝按空算（不报错）；缺剧情件＝抛错→404（这一章还没设计·界面显性报错）。 */
import type { BeatsSlice } from '@contracts';
import { toChapterName } from '@contracts';
import { assembleBeatsSlice } from '@runtime';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 剧情切片：按登记取剧情件＋验收件＋批注件＋骨架件，交给投影器拼成一片。 */
export async function beatsSlice(ctx: ServerContext, chapterRaw: string): Promise<BeatsSlice | null> {
    const chapter = toChapterName(chapterRaw);
    if (chapter === null) {
        return null;
    }
    const design = (await ctx.store.readKind('design', chapter)).value;
    const review = ctx.store.exists('review', chapter) ? (await ctx.store.readKind('review', chapter)).value : null;
    const notes = ctx.store.exists('note', chapter) ? (await ctx.store.readKind('note', chapter)).value : [];
    const skeleton = ctx.store.exists('skeleton', chapter)
        ? (await ctx.store.readKind('skeleton', chapter)).value
        : null;
    return assembleBeatsSlice({ chapter, design, review, notes, skeleton });
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/beats', (query) => beatsSlice(ctx, query.chapter ?? ''));
}
