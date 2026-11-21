/** 批注落点规则＝这一条批注是否落在这一段／这一拍上（旧基线 `note_hits_para` 同一口径·纯函数）。
 *  使用时机：正文面与剧情面的批注计数、以及「批注派生」那一级生效态；计数只在这一处算，界面不再各算一份。
 *  限制：`pid` 为准；早期插件写的只带 ¶ 序数（`paraId`）也算一次命中（只作兜底·不当身份）；
 *        未收口＝`☐ 待处理`／`◇ 已改待复核`（旧 `OPEN_STATUSES` 同集），其余算已收口。 */
import type { NoteRow, ParaId } from '@contracts';

/** 这一条批注落在这一段上吗（`pid` 优先·¶ 序数兜底）。 */
export function noteHitsPara(note: NoteRow, pid: ParaId, paraIndex: number): boolean {
    if (note.pid !== undefined && String(note.pid) === String(pid)) {
        return true;
    }
    return note.paraId !== undefined && String(note.paraId) === String(paraIndex);
}

/** 这一条批注落在这一拍上吗（拍类批注·`beatId` 对拍号）。 */
export function noteHitsBeat(note: NoteRow, beatId: string): boolean {
    return note.target === 'beat' && note.beatId !== undefined && String(note.beatId) === String(beatId);
}

/** 一批批注里落在这一拍上的：分成未收口与已收口（旧口径＝拍类批注 ＋ 落在该拍 `paraIds` 上的段落批注）。 */
export function countBeatNotes(
    notes: readonly NoteRow[],
    beatId: string,
    paraIds: readonly string[]
): { open: number; closed: number } {
    let open = 0;
    let closed = 0;
    for (const note of notes) {
        const hitByPid = note.pid !== undefined && paraIds.includes(String(note.pid));
        if (!hitByPid && !noteHitsBeat(note, beatId)) {
            continue;
        }
        if (note.status === '☐ 待处理' || note.status === '◇ 已改待复核') {
            open += 1;
        } else {
            closed += 1;
        }
    }
    return { open, closed };
}

/** 一批批注里落在这一段上的：分成未收口与已收口两个计数（派生态只算不落盘·§四 原则 5）。 */
export function countParaNotes(
    notes: readonly NoteRow[],
    pid: ParaId,
    paraIndex: number
): { open: number; closed: number } {
    let open = 0;
    let closed = 0;
    for (const note of notes) {
        if (!noteHitsPara(note, pid, paraIndex)) {
            continue;
        }
        if (note.status === '☐ 待处理' || note.status === '◇ 已改待复核') {
            open += 1;
        } else {
            closed += 1;
        }
    }
    return { open, closed };
}
