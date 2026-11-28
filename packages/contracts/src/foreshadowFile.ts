/** 章级伏笔账（`章节创作/{chapter}伏笔.json`·登记 kind `foreshadow`·carrier json）＝本章的伏笔条目。
 *  使用时机：伏笔面按章读行并翻状态（`GET`／`POST /api/foreshadow` 都带章号·§5 第 12 条·负责人 2026-11-26 定）。
 *  限制：不再用跨章 md 表——行形状沿用旧账的四列（编号｜内容｜埋设位置｜当前进度｜回收指向）＋`state` 四态；
 *        `state` 是件里的字段，**不从「当前进度」行首的标记字符派生**（标记字符随 md 载体一起退出读链）；
 *        `id`＝`F-N` 只在本章内唯一（每章各一份件·跨章不并列）；
 *        件里的 `chapter` 存章号裸值（`第3章`／`3` 这类写法都认·读侧由 `toChapterRef` 归一）。
 *        件里不写指引字段（负责人 2026-11-29 定：早先的 `_guide` 已废止·写作要求全在书的 `创作产物契约.md`）。 */
import { z } from 'zod';
import { chapterNameSchema } from './ids';

export const foreshadowIdRe = /^F-\d+$/;
export const foreshadowIdSchema = z.string().regex(foreshadowIdRe);

/** 四态＝件里的 `state` 字段（投影与写回都按它·粒度＝一条条目）。 */
export const foreshadowStateSchema = z.enum(['open', 'advancing', 'closed', 'voided']);
export type ForeshadowState = z.infer<typeof foreshadowStateSchema>;

/** 件里的一条伏笔（落盘形状）。 */
export const chapterForeshadowRowSchema = z.object({
    id: foreshadowIdSchema,
    content: z.string().default(''),
    setup: z.string().default(''),
    progress: z.string().default(''),
    state: foreshadowStateSchema,
    payoff: z.string().default(''),
});
export type ChapterForeshadowRow = z.infer<typeof chapterForeshadowRowSchema>;

/** 一份章级伏笔件（`第N章伏笔.json`）。 */
export const chapterForeshadowFileSchema = z.object({
    schemaVersion: z.number().int().positive().optional(),
    chapter: z.string().min(1),
    rows: z.array(chapterForeshadowRowSchema).default([]),
    updatedAt: z.string().default(''),
});
export type ChapterForeshadowFile = z.infer<typeof chapterForeshadowFileSchema>;

/** 行投影（件里的字段＋`h`＝这一行的现值指纹·写回守卫用·判 2：与写侧落盘的那一份同源）。 */
export const foreshadowRowViewSchema = z.object({
    id: foreshadowIdSchema,
    content: z.string().default(''),
    setup: z.string().default(''),
    progress: z.string().default(''),
    state: foreshadowStateSchema,
    payoff: z.string().default(''),
    h: z.string().default(''),
});
export type ForeshadowRowView = z.infer<typeof foreshadowRowViewSchema>;

/** 切片 `foreshadow` 的投影形状（按章读·四态计数在投影里算一次）。 */
export const foreshadowSliceSchema = z.object({
    file: z.string(),
    chapter: chapterNameSchema,
    rows: z.array(foreshadowRowViewSchema),
    open: z.number().int().nonnegative(),
    advancing: z.number().int().nonnegative(),
    closed: z.number().int().nonnegative(),
    voided: z.number().int().nonnegative(),
    rev: z.string(),
});
export type ForeshadowSlice = z.infer<typeof foreshadowSliceSchema>;

/** 伏笔写回：翻状态、改条目文本、删一行，或给缺件的章立一份空账（判 1：`rev` 与 `force` 都在·不符无 force＝409 带 `{now}`）。
 *  `op: 'seed'` 不指条目（`id` 不带）·只在这一章的伏笔件不在盘上时落一份空账（与建书·建章种的同一把尺）。 */
export const foreshadowWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    /** 要动哪一条（`F-N`）·`op: 'seed'` 不带这一格。 */
    id: foreshadowIdSchema.optional(),
    op: z.enum(['status', 'text', 'delete', 'seed']).default('status'),
    state: foreshadowStateSchema.optional(),
    text: z.string().default(''),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ForeshadowWriteRequest = z.infer<typeof foreshadowWriteRequestSchema>;

export const foreshadowWriteResultSchema = z.object({
    ok: z.literal(true),
    file: z.string(),
    id: z.string(),
    row: foreshadowRowViewSchema.nullable(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type ForeshadowWriteResult = z.infer<typeof foreshadowWriteResultSchema>;
