/** 批注件（`章节创作/第N章批注.json`·整件是一个数组）＝审查留痕＋交给 AI 会话处理的载体（§8.1）。
 *  使用时机：页面与插件划选写批注；`sid/stit/srole` 把这一条绑到某个会话分区；`replies` 是方案往来。
 *  限制：状态只有四态（☐→◇→☑／✗）·由负责人在页面上翻；批注正文与裁定只由负责人改，
 *        AI 会话只能在 `replies` 里回方案并署自己的角色名（`by`＝会话角色名）。 */
import { z } from 'zod';
import { beatIdSchema, chapterNameSchema, contentHashSchema, paraIdSchema } from './ids';

export const noteStatusSchema = z.enum(['☐ 待处理', '◐ 处理中', '◇ 已改待复核', '☑ 验收', '✗ 驳回']);
export type NoteStatus = z.infer<typeof noteStatusSchema>;

/** 落点类别：`para` 类不带 target 而带 pid／段序数（早期插件写的只带序数）；
 *  `skel`＝骨架面里候选级的文字（立论／胜负来源／章末断法／代价与风险／新术语／对比表那一格）·
 *  落点带 `optionId`（骨架件里那份候选的 id·如 `A1`）——这类意见不指到某一拍，指的就是这一份讲法本身。 */
export const noteTargetSchema = z.enum(['beat', 'scene', 'chapter', 'asset', 'para', 'skel']);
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
    /** 骨架候选的稳定 id（`target: 'skel'` 时用·对骨架件里 `options[].id`）。 */
    optionId: z.string().optional(),
    sceneId: z.string().optional(),
    did: z.string().optional(),
    field: z.string().optional(),
    /** 段落稳定身份（新口径优先用它定位）。 */
    pid: paraIdSchema.optional(),
    /** 段序数（早期插件写法·只作兜底匹配）。 */
    paraId: z.number().int().optional(),
    /** 段落当时内容指纹（旧基线新建段类批注时存下·用来判引文是不是旧快照）。 */
    anchorH: z.string().optional(),
    path: z.string().optional(),
    sid: z.string().default(''),
    stit: z.string().default(''),
    srole: z.string().default(''),
    replies: z.array(noteReplySchema).default([]),
});
export type NoteRow = z.infer<typeof noteSchema>;

export const chapterNotesFileSchema = z.array(noteSchema);
export type ChapterNotesFile = z.infer<typeof chapterNotesFileSchema>;

/** 投影给批注面的一行：`side` 由 target 派生（剧情侧／正文侧合一档·界面按侧分组）。
 *  `h`＝这条批注存进件里那份的内容指纹（写回守卫用）：注入的 `side/chapter/open/h` 不参与它，
 *  所以页面上拿到的 `h` 与服务端现算是同一个值（旧基线 `note_hash` 同口径·跳过读时注入的字段）。 */
export const noteRowViewSchema = noteSchema.extend({
    side: z.enum(['plot', 'prose']),
    chapter: z.string().min(1),
    open: z.boolean(),
    h: contentHashSchema,
});
export type NoteRowView = z.infer<typeof noteRowViewSchema>;

/** 批注切片＝本章批注的投影行（`side` 由 target 派生·剧情侧与正文侧合一档）。 */
export const notesSliceSchema = z.object({
    chapter: z.string().min(1),
    rows: z.array(noteRowViewSchema),
    open: z.number().int().nonnegative(),
    closed: z.number().int().nonnegative(),
    /** 这份批注件的现值指纹（新建／改绑等追加型写回要带回去·判 2）。 */
    rev: z.string(),
});
export type NotesSlice = z.infer<typeof notesSliceSchema>;

/** 未收口的批注（☐ 待处理／◇ 已改待复核）——段与拍的「处理中」由它派生。 */
export function isOpenNote(note: NoteRow): boolean {
    return note.status === '☐ 待处理' || note.status === '◇ 已改待复核';
}

/** 已收口（☑ 验收／✗ 驳回）——只有这一类批注时，段与拍的生效态派生成「已验收」。 */
export function isSettledNote(note: NoteRow): boolean {
    return note.status === '☑ 验收' || note.status === '✗ 驳回';
}

/** 翻状态请求（只页面同源·带 `rev` 做 409 冲突检查·`force`＝已提醒过仍要写）。 */
export const noteStatusWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    id: z.number().int().positive(),
    status: noteStatusSchema,
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type NoteStatusWriteRequest = z.infer<typeof noteStatusWriteRequestSchema>;

/** 改批注正文请求（正文不得清空·要移除走删除·旧基线同口径）。 */
export const noteEditWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    id: z.number().int().positive(),
    text: z.string().min(1),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type NoteEditWriteRequest = z.infer<typeof noteEditWriteRequestSchema>;

/** 新建批注请求（只页面同源·旧基线 `_post_api_notes` 同口径：`by` 固定＝负责人，AI 会话的处理结果在会话里说）。
 *  跨字段条件（拍类要 `beatId`、段类要 `pid` 或段序数、`field`/`did` 只对拍类有效）在 `runtime/domain` 里校——
 *  形状 schema 不内嵌 custom，否则 `z.toJSONSchema()` 报不可表示类型（§8.3）。 */
export const noteCreateRequestSchema = z.object({
    chapter: chapterNameSchema,
    target: noteTargetSchema,
    quote: z.string().min(1),
    comment: z.string().min(1),
    prefix: z.string().default(''),
    suffix: z.string().default(''),
    beatId: z.string().default(''),
    /** 骨架候选 id（`target: 'skel'` 时必填·旧件里没这个键＝不传·由 runtime 校）。 */
    optionId: z.string().default(''),
    sceneId: z.string().default(''),
    /** 资产档路径（`target: 'asset'` 时用·相对项目根）。 */
    path: z.string().default(''),
    pid: z.string().default(''),
    paraId: z.number().int().optional(),
    field: z.string().default(''),
    did: z.string().default(''),
    sid: z.string().default(''),
    stit: z.string().default(''),
    srole: z.string().default(''),
    /** 判 2：新建是往件里追加·锁＝这份批注件的现值指纹（从 `GET /api/notes` 的 `rev` 带回来）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type NoteCreateRequest = z.infer<typeof noteCreateRequestSchema>;

/** 新建结果：回整条新批注（页面就地追加·不整片重取）。 */
export const noteCreateResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    note: noteRowViewSchema,
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type NoteCreateResult = z.infer<typeof noteCreateResultSchema>;

/** 删除批注请求（只页面同源·带条目指纹·旧基线 `/api/notes/delete` 同口径：写前备份·原件可从备份拿回）。 */
export const noteDeleteRequestSchema = z.object({
    chapter: chapterNameSchema,
    id: z.number().int().positive(),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type NoteDeleteRequest = z.infer<typeof noteDeleteRequestSchema>;

/** 删除结果（回删的是哪条、这一章还剩几条）。 */
export const noteDeleteResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    removed: z.number().int().positive(),
    left: z.number().int().nonnegative(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
});
export type NoteDeleteResult = z.infer<typeof noteDeleteResultSchema>;

/** 写回结果：回这一条的新形状（页面就地更新这一行·不整片重取）。 */
export const noteWriteResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    note: noteRowViewSchema,
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean().default(false),
});
export type NoteWriteResult = z.infer<typeof noteWriteResultSchema>;

/** 批量改绑会话分区请求（只页面同源·旧基线 `_post_api_notes_bind` 同口径：`sid` 空＝清掉 `sid/stit/srole`）。 */
export const noteBindRequestSchema = z.object({
    chapter: chapterNameSchema,
    ids: z.array(z.number().int().positive()).min(1),
    sid: z.string().default(''),
    stit: z.string().default(''),
    srole: z.string().default(''),
    /** 判 2：批量改绑的锁＝这份批注件的现值指纹。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type NoteBindRequest = z.infer<typeof noteBindRequestSchema>;

/** 改绑结果（回改了哪几条、这批落在哪个分区·没改到的 id 显式列出）。 */
export const noteBindResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    bound: z.array(z.number().int()),
    missing: z.array(z.number().int()),
    sid: z.string(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type NoteBindResult = z.infer<typeof noteBindResultSchema>;

/** 批注方案往来＝回复（旧基线 `POST /api/notes/reply` 同口径：一一条追加·不覆盖别人的往来）。
 *  署「负责人」只能由页面提交（守卫＝`ownerSign`·见 `apiViews.ts`）；AI 会话署自己的角色名。 */
export const noteReplyRequestSchema = z.object({
    chapter: chapterNameSchema,
    noteId: z.number().int().positive(),
    by: z.string().min(1),
    text: z.string().min(1),
    /** 回复哪一条回复（`rid`·不给＝直接回这条批注本身）。 */
    inReplyTo: z.number().int().positive().optional(),
    /** 判 2：回复的锁＝这一条批注条目的现值指纹（`GET /api/notes` 行上的 `hash`）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type NoteReplyRequest = z.infer<typeof noteReplyRequestSchema>;

/** 回复结果：回新建的那条回复与条目新指纹（页面就地追加这一行·不整片重取）。 */
export const noteReplyResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    noteId: z.number().int().positive(),
    reply: noteReplySchema,
    note: noteRowViewSchema,
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type NoteReplyResult = z.infer<typeof noteReplyResultSchema>;
