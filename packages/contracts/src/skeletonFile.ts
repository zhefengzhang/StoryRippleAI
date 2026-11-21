/** 骨架件（`章节创作/第N章骨架.json`）＝骨架候选与选型留痕（负责人判接受与选型）。
 *  使用时机：骨架面列 `options`、写 `choice`（choose／unpick）；`batches` 是章内批的坐标。
 *  限制：选型只由负责人在页面上做（`/api/studio/skeleton`·只页面同源）。 */
import { z } from 'zod';
import { chapterRefSchema } from './ids';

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
