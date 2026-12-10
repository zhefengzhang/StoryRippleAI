/** 骨架件（`章节创作/第N章骨架.json`）＝骨架候选与选型留痕（负责人判接受与选型）。
 *  使用时机：骨架面列 `options`、写 `choice`（choose／unpick）；`batches` 是章内批的坐标。
 *  限制：选型只由负责人在页面上做（`/api/studio/skeleton`·只页面同源）。 */
import { z } from 'zod';
import { chapterNameSchema, chapterRefSchema, contentHashSchema } from './ids';

export const skeletonBeatSchema = z.looseObject({
    id: z.string().min(1),
    title: z.string().default(''),
    syn: z.string().default(''),
    tension: z.number().int().optional(),
});

export const skeletonOptionSchema = z.looseObject({
    id: z.string().min(1),
    title: z.string().default(''),
    angle: z.string().default(''),
    winBy: z.string().default(''),
    hook: z.string().default(''),
    risk: z.string().default(''),
    tension: z.array(z.number().int()).default([]),
    beats: z.array(skeletonBeatSchema).default([]),
    newTerms: z.array(z.looseObject({})).default([]),
});
export type SkeletonOption = z.infer<typeof skeletonOptionSchema>;

export const skeletonChoiceSchema = z.looseObject({
    id: z.string().min(1),
    at: z.string().default(''),
    by: z.string().default(''),
    note: z.string().default(''),
});
export type SkeletonChoice = z.infer<typeof skeletonChoiceSchema>;

export const skeletonBatchSchema = z.looseObject({
    id: z.string().min(1),
    label: z.string().default(''),
    name: z.string().default(''),
    time: z.string().default(''),
    /** 批的地点可以是空（旧件里写 `null`）。 */
    location: z.string().nullable().default(null),
});

export const chapterSkeletonFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    /** 数据件里章号写法不统一（`'10'`／`18`／`第18章`）·归一走 `toChapterRef()`。 */
    chapter: chapterRefSchema,
    source: z.string().default(''),
    foreshadowSource: z.string().default(''),
    options: z.array(skeletonOptionSchema).default([]),
    choice: skeletonChoiceSchema.nullable().optional(),
    batches: z.array(skeletonBatchSchema).default([]),
    by: z.string().default(''),
    updatedAt: z.string().default(''),
});
export type ChapterSkeletonFile = z.infer<typeof chapterSkeletonFileSchema>;

/** 候选里的一拍（骨架面只画得出这些字段）。 */
export const skeletonBeatViewSchema = z.object({
    id: z.string(),
    title: z.string(),
    syn: z.string(),
    tension: z.number().int().nullable(),
});
export type SkeletonBeatView = z.infer<typeof skeletonBeatViewSchema>;

/** 投影给骨架面的一份候选（字段上限与截断在 `runtime/domain/skeleton` 里按旧基线 `_sk_option` 归一）。 */
export const skeletonOptionViewSchema = z.object({
    id: z.string(),
    title: z.string(),
    angle: z.string(),
    winBy: z.string(),
    hook: z.string(),
    risk: z.string(),
    tension: z.array(z.number().int()),
    beats: z.array(skeletonBeatViewSchema),
    newTerms: z.array(z.string()),
});
export type SkeletonOptionView = z.infer<typeof skeletonOptionViewSchema>;

/** 骨架切片＝选型评审台读的那一份（候选＋选型留痕＋批坐标）。 */
export const skeletonSliceSchema = z.object({
    chapter: chapterNameSchema,
    /** 设计已立账面（旧件里的 `designState`·没写＝false）。 */
    designState: z.boolean(),
    source: z.string(),
    foreshadowSource: z.string(),
    by: z.string(),
    updatedAt: z.string(),
    batches: z.array(skeletonBatchSchema),
    options: z.array(skeletonOptionViewSchema),
    choice: skeletonChoiceSchema.nullable(),
    rev: contentHashSchema,
});
export type SkeletonSlice = z.infer<typeof skeletonSliceSchema>;

/** 选型写入（只页面同源·AI 与脚本不得代写·旧基线 `_post_api_studio_skeleton` 同口径）。
 *  `op: 'choose'`＝定下哪份候选（带 `id`、可带一句 `note`）·**同时从件里把其余候选删掉**（负责人 2026-12-03 定·
 *  删下来的那几份在写前的逐次备份里）；`op: 'unpick'`＝撤回选型（只清选型记录·候选不动）。 */
export const skeletonChoiceWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    op: z.enum(['choose', 'unpick']),
    id: z.string().default(''),
    note: z.string().default(''),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type SkeletonChoiceWriteRequest = z.infer<typeof skeletonChoiceWriteRequestSchema>;

/** 选型写回结果（回整份候选与选型·页面就地重画·不整片重取）。
 *  `options`＝删完剩下的那一份；`dropped`＝这一笔从件里删掉的其余候选份数。 */
export const skeletonChoiceWriteResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    choice: skeletonChoiceSchema.nullable(),
    options: z.array(skeletonOptionViewSchema),
    dropped: z.number().int().nonnegative().default(0),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean().default(false),
});
export type SkeletonChoiceWriteResult = z.infer<typeof skeletonChoiceWriteResultSchema>;
