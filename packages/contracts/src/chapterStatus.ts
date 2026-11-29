/** 章况总览＝全书每一章的读数汇总（派生·不存第二份·§十七 3）。
 *  使用时机：负责人一眼看完「哪几章还没判、哪几章有未收口批注、哪几章十一歩还欠着」，点一行跳到那一章。
 *  限制：这里的数一律由正文切片与剧情切片现算（与逐章界面同一个来源），不另写一份计数口径；
 *        状态件里的 `token` 是汇总数字的唯一落点（§0.8），这里只引用不重写。 */
import { z } from 'zod';
import { chapterNameSchema, contentHashSchema } from './ids';

/** 一章的各件在位情况（缺件不是错·界面据此标「没有这一件」）。
 *  验收不再是单独一件（负责人 2026-11-29 定）：判定在剧情件与正文件的实体上，章况里的判定分布就是它的读数。 */
export const chapterFilesSchema = z.object({
    body: z.boolean(),
    design: z.boolean(),
    note: z.boolean(),
    flow: z.boolean(),
    state: z.boolean(),
});
export type ChapterFilesPresence = z.infer<typeof chapterFilesSchema>;

export const chapterStatusRowSchema = z.object({
    chapter: chapterNameSchema,
    /** 正文段数与字数（一律现算·与正文面同一把尺）。 */
    paras: z.number().int().nonnegative(),
    chars: z.number().int().nonnegative(),
    /** 剧情拍数（缺剧情件＝0）。 */
    beats: z.number().int().nonnegative(),
    /** 判定分布（生效态口径·与验收台账同一套）。 */
    judged: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    voidCount: z.number().int().nonnegative(),
    archived: z.number().int().nonnegative(),
    processing: z.number().int().nonnegative(),
    openNotes: z.number().int().nonnegative(),
    closedNotes: z.number().int().nonnegative(),
    flowOpen: z.number().int().nonnegative(),
    flowUnknown: z.number().int().nonnegative(),
    flowArchived: z.boolean(),
    /** 状态件 `token` 的引用（没登记＝null·不猜数）。 */
    tokenBeats: z.number().int().nullable(),
    tokenDelivered: z.number().int().nullable(),
    tokenUpdatedAt: z.string(),
    stateUpdatedAt: z.string(),
    files: chapterFilesSchema,
});
export type ChapterStatusRow = z.infer<typeof chapterStatusRowSchema>;

export const chapterStatusTotalsSchema = z.object({
    chapters: z.number().int().nonnegative(),
    paras: z.number().int().nonnegative(),
    chars: z.number().int().nonnegative(),
    beats: z.number().int().nonnegative(),
    judged: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    voidCount: z.number().int().nonnegative(),
    openNotes: z.number().int().nonnegative(),
    flowOpen: z.number().int().nonnegative(),
});
export type ChapterStatusTotals = z.infer<typeof chapterStatusTotalsSchema>;

export const chapterStatusSliceSchema = z.object({
    rows: z.array(chapterStatusRowSchema),
    totals: chapterStatusTotalsSchema,
    rev: contentHashSchema,
});
export type ChapterStatusSlice = z.infer<typeof chapterStatusSliceSchema>;
