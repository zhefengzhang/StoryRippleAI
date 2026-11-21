/** 批注功能域＝本章批注切片（`GET /api/notes?chapter=第18章`）。
 *  插槽＝`register(router, ctx)`。
 *  限制：批注件是一个数组（旧基线同形）·缺件回空表不报错；`side` 由 `target` 派生（剧情侧／正文侧合一档·界面按侧分组）；
 *        未收口与已收口的计数只在这里算一次，正文面的「批注派生」那一级读的是同一份规则（不再分叉）。 */
import type { ChapterNotesFile, NoteRowView, NotesSlice } from '@contracts';
import { isOpenNote, toChapterName } from '@contracts';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 一条批注落在哪一侧（`beat`／`scene`／`chapter`＝剧情侧，其余＝正文侧·旧基线 `_side` 同口径）。 */
function sideOf(note: { target?: string | undefined }): 'plot' | 'prose' {
    return note.target === 'beat' || note.target === 'scene' || note.target === 'chapter' ? 'plot' : 'prose';
}

/** 本章批注切片（缺件＝空表·不报错）。 */
export async function notesSlice(ctx: ServerContext, chapterRaw: string): Promise<NotesSlice | null> {
    const chapter = toChapterName(chapterRaw);
    if (chapter === null) {
        return null;
    }
    if (!ctx.store.exists('note', chapter)) {
        return { chapter, rows: [], open: 0, closed: 0 };
    }
    const items: ChapterNotesFile = (await ctx.store.readKind('note', chapter)).value;
    const rows: NoteRowView[] = [];
    let open = 0;
    for (const note of items) {
        const isOpen = isOpenNote(note);
        if (isOpen) {
            open += 1;
        }
        rows.push({ ...note, side: sideOf(note), chapter, open: isOpen });
    }
    return { chapter, rows, open, closed: rows.length - open };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/notes', (query) => notesSlice(ctx, query.chapter ?? ''));
}
