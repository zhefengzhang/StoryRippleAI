/** 批注写回的落盘计划（纯函数·不碰盘不碰 HTTP·§十七 5）：翻状态与改正文共用一份。
 *  使用时机：`POST /api/note/status`、`POST /api/note/edit` 的处理器按这份计划写盘。
 *  限制：正文不得清空（要移除走删除）；`id` 找不到即报错——旧基线的状态写回找不到会静默成功
 *        （写不进去还回 ok），这里改成显式错误；时刻由调用侧传（`nowStamp()` 的格式）。 */
import type { NoteRow, NoteStatus } from '@contracts';
import { noteHash } from './noteHash';

export interface NoteWriteInput {
    /** 这一章批注件的当前内容（整件数组）。 */
    readonly current: readonly NoteRow[];
    readonly id: number;
    /** 翻状态时给（与 `text` 至少给一个）。 */
    readonly status?: NoteStatus | undefined;
    /** 改正文时给。 */
    readonly text?: string | undefined;
    /** 页面带来的现值指纹（空串＝不带·旧基线同口径）。 */
    readonly rev: string;
    /** 写入用的时刻。 */
    readonly at: string;
}

export interface NoteWritePlan {
    /** 错误文本（空串＝可以写）。 */
    readonly error: string;
    /** 现值指纹与 `rev` 不符（调用侧据此决定报 409 还是带 `force` 强写·计划本身已把改动算好）。 */
    readonly conflict: boolean;
    /** 盘上这一条当前的内容指纹（409 时回给页面·空串＝还没算到那一步）。 */
    readonly nowHash: string;
    /** 改后的整件（不写时＝原样的拷贝）。 */
    readonly file: readonly NoteRow[];
    /** 改后的那一条（存进件里的形状·写回结果直接回它）。 */
    readonly note: NoteRow | null;
}

/** 这一条批注在件里的位置（找不到回 -1）。 */
function indexOfId(rows: readonly NoteRow[], id: number): number {
    for (let i = 0; i < rows.length; i += 1) {
        if (rows[i]?.id === id) {
            return i;
        }
    }
    return -1;
}

/** 算出这一笔写回该怎么落（含 409 判定）。 */
export function planNoteWrite(input: NoteWriteInput): NoteWritePlan {
    const rows = input.current.map((row) => ({ ...row }));
    const where = indexOfId(rows, input.id);
    const base: NoteWritePlan = {
        error: '',
        conflict: false,
        nowHash: '',
        file: rows,
        note: where >= 0 ? (rows[where] as NoteRow) : null,
    };
    if (where < 0) {
        return { ...base, error: `批注 #${input.id} 不在本章批注件里` };
    }
    const hit = rows[where] as NoteRow;
    const nowHash = noteHash(hit);
    const conflict = input.rev !== '' && input.rev !== nowHash;
    let touched = false;
    if (input.text !== undefined) {
        const text = input.text.trim();
        if (text === '') {
            return { ...base, nowHash, error: '批注正文不得清空——要移除走删除' };
        }
        hit.comment = text;
        hit.edited = input.at;
        touched = true;
    }
    if (input.status !== undefined) {
        hit.status = input.status;
        touched = true;
    }
    if (touched) {
        hit.updated = input.at;
    }
    return { ...base, conflict, nowHash, file: rows, note: hit };
}
