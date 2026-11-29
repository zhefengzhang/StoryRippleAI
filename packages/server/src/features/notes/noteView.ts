/** 批注条目的投影（件里存的条目 → 界面的一行）。
 *  使用时机：`register.ts` 的读侧与 `noteWrites.ts` 的写回结果共用这一份（派生规则只有一处·不分叉）。
 *  限制：`side` 由 `target` 派生（剧情侧／正文侧合一档·旧基线 `_side` 同口径）；
 *        `h`＝条目现值指纹（写回守卫的 `rev` 就是它·口径在 `@runtime` 的 `noteHash`）。 */
import type { NoteRow, NoteRowView } from '@contracts';
import { isOpenNote } from '@contracts';
import { noteHash } from '@runtime';

/** 一条批注落在哪一侧（`beat`／`scene`／`chapter`／`skel`＝剧情侧，其余＝正文侧）。 */
export function sideOf(note: { target?: string | undefined }): 'plot' | 'prose' {
    return note.target === 'beat' || note.target === 'scene' || note.target === 'chapter' || note.target === 'skel'
        ? 'plot'
        : 'prose';
}

/** 存进件里的条目 → 投影给界面的一行（加 `side`／`chapter`／`open`／`h` 四个派生字段）。 */
export function toView(note: NoteRow, chapter: string): NoteRowView {
    return { ...note, side: sideOf(note), chapter, open: isOpenNote(note), h: noteHash(note) };
}
