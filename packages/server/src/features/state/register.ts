/** 状态功能域＝本章状态切片（`GET /api/state?chapter=第18章`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：状态件是创作侧落档的产物，本期只读不写（写回口不登记）；缺件＝404（派发层折）；
 *        汇总数字不在这里重算（只引用状态件 `token`·§0.8）。 */
import type { StateSlice } from '@contracts';
import { toChapterName } from '@contracts';
import { assembleStateSlice } from '@runtime';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 本章状态切片。 */
export async function stateSlice(ctx: ServerContext, chapterRaw: string): Promise<StateSlice | null> {
    const chapter = toChapterName(chapterRaw);
    if (chapter === null) {
        return null;
    }
    const read = await ctx.store.readKind('state', chapter);
    return assembleStateSlice({ chapter, state: read.value });
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/state', (query) => stateSlice(ctx, query.chapter ?? ''));
}
