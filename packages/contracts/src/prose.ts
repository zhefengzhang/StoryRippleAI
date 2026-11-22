/** 正文件（`章节创作/第N章正文.json`）的形状与正文面投影行（§7.4：`pid` 是稳定身份，¶ 序数只作显示）。
 *  使用时机：投影器按 pid 联验收／批注／拍归属，产出正文面一行；写回口按 pid 定位改字并重算指纹。
 *  限制：`h` 是段内容指纹（sha1 前 12 位·与旧 Python 基线同一算法）；缺 h 时读侧现算，不落盘。 */
import { z } from 'zod';
import {
    batchIdSchema,
    beatIdSchema,
    chapterNameSchema,
    contentHashSchema,
    paraIdSchema,
    paraIndexSchema,
} from './ids';
import { effectiveReviewStateSchema, reviewSourceSchema, reviewStateSchema } from './review';

/** 段里的一条引号标记（旧口径真源形状：`q`＝引号序号、`sp`＝归属、`k`＝台词/心理/未判）。 */
export const paraDialogueMarkSchema = z.looseObject({
    q: z.number().int().nonnegative(),
    sp: z.string().default(''),
    k: z.enum(['spoken', 'inner', 'term', 'unknown']).default('unknown'),
});
export type ParaDialogueMark = z.infer<typeof paraDialogueMarkSchema>;

export const paraSchema = z.looseObject({
    pid: paraIdSchema,
    t: z.string(),
    h: contentHashSchema.optional(),
    dlg: z.array(paraDialogueMarkSchema).default([]),
});
export type ParaRow = z.infer<typeof paraSchema>;

export const proseStatsSchema = z.looseObject({
    chars: z.number().int().nonnegative().default(0),
    paras: z.number().int().nonnegative().default(0),
    dlg: z.number().int().nonnegative().default(0),
    inner: z.number().int().nonnegative().default(0),
});
export type ProseStats = z.infer<typeof proseStatsSchema>;

export const chapterProseFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    chapter: z.string().min(1),
    title: z.string().default(''),
    paras: z.array(paraSchema).default([]),
    stats: proseStatsSchema.optional(),
    by: z.string().optional(),
    updatedAt: z.string().optional(),
});
export type ChapterProseFile = z.infer<typeof chapterProseFileSchema>;

/** 段里扫出来的一句台词（引文归属由服务端扫引号＋角色名得出）。 */ export const dialogueScanSchema = z.object({
    id: z.string().min(1),
    paraIndex: paraIndexSchema,
    speaker: z.string().default(''),
    kind: z.enum(['spoken', 'inner', 'unknown']),
    text: z.string().default(''),
});
export type DialogueScan = z.infer<typeof dialogueScanSchema>;

/** 正文面一行＝投影结果（切片 `prose` 的元素·形状一次写全）。 */
export const proseRowViewSchema = z.object({
    paraIndex: paraIndexSchema,
    paraId: paraIdSchema,
    text: z.string(),
    hash: contentHashSchema,
    beatId: beatIdSchema.nullable(),
    batchId: batchIdSchema.nullable(),
    reviewState: effectiveReviewStateSchema,
    reviewSource: reviewSourceSchema,
    reviewStale: z.boolean(),
    /** 作废的那条原本判的是什么（界面要说「原判定 ok 已失效」）。 */
    reviewVoidState: reviewStateSchema.nullable(),
    /** 判定条目锁的指纹（悬停要看得见的证据）。 */
    reviewLockedHash: contentHashSchema.nullable(),
    /** 这一段自己的显式判定（没有＝null·界面的轮转钮按它走：无→通过→退回→撤销）。 */
    ownState: reviewStateSchema.nullable(),
    /** 件里写的 `h`（没有＝null）·只作对照。 */
    storedHash: contentHashSchema.nullable(),
    /** 件里 `h` 与现算指纹不符＝数据件自带的指纹过时（界面要说「件里指纹与内容不符」）。 */
    hashDrift: z.boolean(),
    openNoteCount: z.number().int().nonnegative(),
    closedNoteCount: z.number().int().nonnegative(),
    dialogues: z.array(dialogueScanSchema),
});
export type ProseRowView = z.infer<typeof proseRowViewSchema>;

/** 切片 `prose` 的整片形状。 */
export const proseSliceSchema = z.object({
    chapter: z.string().min(1),
    title: z.string(),
    rows: z.array(proseRowViewSchema),
    stats: proseStatsSchema,
    /** 正文件指纹（写回守卫的 `rev`）。 */
    rev: contentHashSchema,
});

/** 正文段写回请求（旧基线 `POST /api/para` 同口径：按 `pid` 定位·`del` ＝数组移除该段·
 *  带 `rev`＝页面读到的段内容指纹·不符 409 不盖别人的改动·只页面同源（AI 会话不得代写）。 */
export const proseWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    pid: paraIdSchema,
    text: z.string().default(''),
    del: z.boolean().default(false),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ProseWriteRequest = z.infer<typeof proseWriteRequestSchema>;

/** 写回结果：回改后的那一段（删段＝null）、重算后的章级统计，以及是否顺手撑销了这一段的验收判定。 */
export const proseWriteResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    pid: paraIdSchema,
    deleted: z.boolean(),
    para: paraSchema.nullable(),
    stats: proseStatsSchema,
    /** 改字后这一段的验收判定自动撑销（实体变了·旧判定不再作数）。 */
    reviewCleared: z.boolean(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    /** 撑销验收判定时那张验收件的备份（没动验收件＝空串）。 */
    reviewBackupRel: z.string().default(''),
    forced: z.boolean().default(false),
});
export type ProseWriteResult = z.infer<typeof proseWriteResultSchema>;
export type ProseSlice = z.infer<typeof proseSliceSchema>;
