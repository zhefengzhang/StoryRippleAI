/** 偏好功能域＝偏好档的只读切片（`GET /api/prefs`）。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  限制：本期只读——旧基线 `POST /api/prefs` 是**整文件重写**（`tools/viz_server.py:1348`·无实体指纹守卫·
 *        旧标签页一存就把别处改过的偏好盖掉），新平台要先定「按块写＋条目指纹」的形状再迁（计划 §九）；
 *        缺登记件由 `DataFileMissingError` 折成 404（旧基线同义：「章节创作偏好.json 不在位」）。 */
import type { PrefsSlice } from '@contracts';
import { assemblePrefsSlice } from '@runtime';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 偏好切片：节与块分形投影＋件指纹（只读·将来写回口拿它做 409）。 */
export async function prefsSlice(ctx: ServerContext): Promise<PrefsSlice> {
    const read = await ctx.store.readKind('prefs');
    return assemblePrefsSlice({ relPath: read.relPath, file: read.value });
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/prefs', () => prefsSlice(ctx));
}
