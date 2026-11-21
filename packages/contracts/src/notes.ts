/** 批注件（`章节创作/第N章批注.json`·整件是一个数组）＝审查留痕＋交给 AI 会话处理的载体（§8.1）。
 *  使用时机：页面与插件划选写批注；`sid/stit/srole` 把这一条绑到某个会话分区；`replies` 是方案往来。
 *  限制：状态只有四态（☐→◇→☑／✗）·由负责人在页面上翻；批注正文与裁定只由负责人改，
 *        AI 会话只能在 `replies` 里回方案并署自己的角色名（`by`＝会话角色名）。 */
import { z } from 'zod';
import { beatIdSchema, paraIdSchema } from './ids';

export const noteStatusSchema = z.enum(['☐ 待处理', '◐ 处理中', '◇ 已改待复核', '☑ 验收', '✗ 驳回']);
export type NoteStatus = z.infer<typeof noteStatusSchema>;

/** 落点类别：`para` 类不带 target 而带 pid／¶ 序数（早期插件写的只带序数）。 */
export const noteTargetSchema = z.enum(['beat', 'scene', 'chapter', 'asset', 'para']);
export type NoteTarget = z.infer<typeof noteTargetSchema>;

/** 对一条回复的裁定（空串＝尚未裁定·旧件里大量写 `""`）。 */
export const noteVerdictSchema = z.enum(['☑ 采纳为解决方案', '✗ 驳回', '']);

export const noteReplySchema = z.looseObject({
    rid: z.number().int().positive(),
    by: z.string().min(1),
    text: z.string().default(''),
    created: z.string().default(''),
    verdict: noteVerdictSchema.optional(),
    verdictAt: z.string().optional(),
    in_reply_to: z.number().int().nullable().optional(),
});
export type NoteReply = z.infer<typeof noteReplySchema>;

export const noteSchema = z.looseObject({
    id: z.number().int().positive(),
    by: z.string().default(''),
    quote: z.string().default(''),
    prefix: z.string().default(''),
    suffix: z.string().default(''),
    comment: z.string().default(''),
    status: noteStatusSchema,
    created: z.string().default(''),
    updated: z.string().default(''),
    target: noteTargetSchema.optional(),
    beatId: beatIdSchema.optional(),
    sceneId: z.string().optional(),
    did: z.string().optional(),
    field: z.string().optional(),
    /** 段落稳定身份（新口径优先用它定位）。 */
    pid: paraIdSchema.optional(),
    /** ¶ 序数（早期插件写法·只作兜底匹配）。 */
    paraId: z.number().int().optional(),
    path: z.string().optional(),
    sid: z.string().default(''),
    stit: z.string().default(''),
    srole: z.string().default(''),
    replies: z.array(noteReplySchema).default([]),
});
export type NoteRow = z.infer<typeof noteSchema>;

export const chapterNotesFileSchema = z.array(noteSchema);
export type ChapterNotesFile = z.infer<typeof chapterNotesFileSchema>;

/** 投影给批注面的一行：`side` 由 target 派生（剧情侧／正文侧合一档·界面按侧分组）。 */
export const noteRowViewSchema = noteSchema.extend({
    side: z.enum(['plot', 'prose']),
    chapter: z.string().min(1),
    open: z.boolean(),
});
export type NoteRowView = z.infer<typeof noteRowViewSchema>;

/** 批注切片＝本章批注的投影行（`side` 由 target 派生·剧情侧与正文侧合一档）。 */
export const notesSliceSchema = z.object({
    chapter: z.string().min(1),
    rows: z.array(noteRowViewSchema),
    open: z.number().int().nonnegative(),
    closed: z.number().int().nonnegative(),
});
export type NotesSlice = z.infer<typeof notesSliceSchema>;

/** 未收口的批注（☐ 待处理／◇ 已改待复核）——段与拍的「处理中」由它派生。 */
export function isOpenNote(note: NoteRow): boolean {
    return note.status === '☐ 待处理' || note.status === '◇ 已改待复核';
}
