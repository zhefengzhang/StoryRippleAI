/** 全书批注＝按章清单逐章取（章号清单走 `chapters` 切片的 `note` 种类，与右栏镜像同一个口径）。
 *  使用时机：批注面板切到「全书」范围时、右栏「全书批注」镜像按需读时都走这一条。
 *  限制：不另开一条「全部批注」的服务端口子（章号清单本来就有）；逐章读走 store 的缓存、不加 `force`
 *        （状态翻转之后由 `subscribe('notes')` 触发的那一次重取负责刷新·这里只负责把二十来章拼成一片）。 */
import type { NoteRowView } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';

export async function allNotes(ctx: UiContext): Promise<NoteRowView[]> {
    const list = await ctx.store.loadAs('chapters', { params: { kind: 'note' } });
    const packs = await Promise.all(
        list.chapters.map((row) => ctx.store.loadAs('notes', { chapter: row.chapter }).catch(() => null))
    );
    return packs.flatMap((pack) => (pack === null ? [] : [...pack.rows]));
}
