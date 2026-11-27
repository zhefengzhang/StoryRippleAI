/** 正文件（`章节创作/第N章正文.json`）的形状与正文面投影行（§7.4：`pid` 是稳定身份，段序数只作显示）。
 *  使用时机：投影器按 pid 联验收／批注／拍归属，产出正文面一行；写回口按 pid 定位改字并重算指纹。
 *  限制：`h` 是段内容指纹（sha1 前 12 位·与旧 Python 基线同一算法）；缺 h 时读侧现算，不落盘。
 *        正文只存文字本体：台词／心理的归属不进这一件（负责人 2026-11-28 定：正文面不画引号下划线，
 *        段里那格 `dlg` 与章级的 `dlg`／`inner` 计数一并退出契约——旧件里留着也不读、不报错）。 */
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

/** 件里那一格的段指纹：12 位十六进制，**空串也收**——创作侧的做法档（`reference/章件格式.md`）就是让人把新段写成
 *  `{"pid":"p92","t":"…","h":""}`、由重算补齐；空串的含义是「这一段还没算过指纹」，读侧一律现算（`projectProseRow`），
 *  不因这一格把整章正文面拖成 500。这里不做 transform 成 `undefined`（§8.3：形状 schema 不内嵌 transform）。 */
export const paraStoredHashSchema = z.union([contentHashSchema, z.literal('')]);

export const paraSchema = z.looseObject({
    pid: paraIdSchema,
    t: z.string(),
    h: paraStoredHashSchema.optional(),
});
export type ParaRow = z.infer<typeof paraSchema>;

export const proseStatsSchema = z.looseObject({
    chars: z.number().int().nonnegative().default(0),
    paras: z.number().int().nonnegative().default(0),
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

/** 写回结果：回改后的那一段（删段＝null）、重算后的章级统计，以及是否顺手撤销了这一段的验收判定。 */
export const proseWriteResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    pid: paraIdSchema,
    deleted: z.boolean(),
    para: paraSchema.nullable(),
    stats: proseStatsSchema,
    /** 改字后这一段的验收判定自动撤销（实体变了·旧判定不再作数）。 */
    reviewCleared: z.boolean(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    /** 撤销验收判定时那张验收件的备份（没动验收件＝空串）。 */
    reviewBackupRel: z.string().default(''),
    forced: z.boolean().default(false),
});
export type ProseWriteResult = z.infer<typeof proseWriteResultSchema>;
export type ProseSlice = z.infer<typeof proseSliceSchema>;
