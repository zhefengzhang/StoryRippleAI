/** 批注回复（方案往来）＝在该条的 `replies` 末尾追加一条，不覆盖别人的往来
 *  （旧基线 `tools/viz_server.py:1242 _post_api_notes_reply` 同口径：`rid`＝该条已有回复最大值＋1·
 *   新回复带 `by/text/created/verdict:''/in_reply_to`·条目 `updated` 顺手刷·写前备份在处理器那侧）。
 *  使用时机：`POST /api/note/reply` 的处理器（用例名 `replyNote`）。
 *  限制：纯函数（不碰盘、不碰 http）·`id` 找不到回错误句·
 *        「署负责人须页面同源」那道守卫在处理器里判（只有那里看得到请求头·契约守卫＝`ownerSign`）。 */
import type { ChapterNotesFile, NoteReply, NoteRow } from '@contracts';

export interface NoteReplyPlanInput {
    /** 件里原物（`readKindRaw`·不是套过默认值的投影）。 */
    readonly current: ChapterNotesFile;
    readonly id: number;
    readonly by: string;
    readonly text: string;
    readonly at: string;
    readonly inReplyTo?: number | undefined;
}

export interface NoteReplyPlan {
    readonly error: string;
    readonly file: ChapterNotesFile;
    readonly noteId: number;
    readonly reply: NoteReply | null;
    readonly note: NoteRow | null;
}

/** 排一次回复写入：只动这一条的 `replies` 与 `updated`，其余条目原样带过（键集合不变）。 */
export function planNoteReply(input: NoteReplyPlanInput): NoteReplyPlan {
    const hit = input.current.find((row) => row.id === input.id);
    if (hit === undefined) {
        return {
            error: `批注 #${input.id} 不在本章批注件里`,
            file: input.current,
            noteId: input.id,
            reply: null,
            note: null,
        };
    }
    const replies: readonly NoteReply[] = hit.replies ?? [];
    let maxRid = 0;
    for (const reply of replies) {
        if (reply.rid > maxRid) {
            maxRid = reply.rid;
        }
    }
    const reply: NoteReply = {
        rid: maxRid + 1,
        by: input.by,
        text: input.text,
        created: input.at,
        verdict: '',
        in_reply_to: input.inReplyTo ?? null,
    };
    const next: ChapterNotesFile = input.current.map((row) =>
        row.id === input.id ? { ...row, replies: [...replies, reply], updated: input.at } : row
    );
    const touched = next.find((row) => row.id === input.id);
    return { error: '', file: next, noteId: input.id, reply, note: touched ?? null };
}
