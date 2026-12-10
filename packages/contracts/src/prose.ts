/** 正文件（`章节创作/第N章正文.json`）的形状与正文面投影行（§7.4：`pid` 是稳定身份，段序数只作显示）。
 *  使用时机：投影器按 pid 联验收／批注／拍归属，产出正文面一行；写回口按 pid 定位改字并重算指纹。
 *  限制：正文只存文字本体，段就是 `pid`＋`t` 两格——段内容指纹不进件（负责人 2026-11-28 定：没有必要在字段里记 hash），
 *        指纹一律读侧现算（写回守卫的 `rev` 也用现算值）；旧件里留下的 `h` 不读、不报错、不再写回。
 *        正文只存文字本体：台词／心理的归属不进这一件（负责人 2026-11-28 定：正文面不画引号下划线，
 *        段里那格 `dlg` 与章级的 `dlg`／`inner` 计数一并退出契约——旧件里留着也不读、不报错）。
 *        验收判定内联在这一段上（`paras[].review`·负责人 2026-11-29 定：不再单独摆 `可视化/数据/第N章验收.json`；
 *        改字不抹这一格，旧判定靠条目里的指纹作废）。 */
import { z } from 'zod';
import {
    batchIdSchema,
    beatIdSchema,
    chapterNameSchema,
    contentHashSchema,
    paraIdSchema,
    paraIndexSchema,
} from './ids';
import { effectiveReviewStateSchema, reviewEntrySchema, reviewSourceSchema, reviewStateSchema } from './review';

export const paraSchema = z.looseObject({
    pid: paraIdSchema,
    t: z.string(),
    /** 这一段的显式验收判定（没有＝这一格不在·写回只走 `POST /api/review`）。 */
    review: reviewEntrySchema.optional(),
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
    /** 判定那一刻（没显式条目＝空串·验收台账那一列用它）。 */
    reviewUpdatedAt: z.string(),
    /** 这一段自己的显式判定（没有＝null·界面的轮转钮按它走：无→通过→退回→撤销）。 */
    ownState: reviewStateSchema.nullable(),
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
    /** 改字后这一段的显式判定从件里抹掉（实体没了＝判定跟着走·不再只靠指纹作废）。 */
    reviewCleared: z.boolean(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean().default(false),
});
export type ProseWriteResult = z.infer<typeof proseWriteResultSchema>;

/** 章标题写回请求（作者 2026-12-03 提：正文面要能看与改章节名称）。
 *  章号（`第N章`）是文件身份、不在这里改；这里改的是正文件里的 `title`（导出 txt 的章标题行、阅读屏都读它）。
 *  `rev`＝这一份正文件的整件指纹（即 `prose` 切片的 `rev`）·不符 409 不盖别人的改动；`force`＝已提醒过仍要写。 */
export const proseTitleWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    title: z.string().min(1).max(60),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ProseTitleWriteRequest = z.infer<typeof proseTitleWriteRequestSchema>;

/** 章标题写回结果：回新标题与重算后的章级读数（标题不算字数·段与字不变）。 */
export const proseTitleWriteResultSchema = z.object({
    ok: z.literal(true),
    chapter: chapterNameSchema,
    title: z.string(),
    stats: proseStatsSchema,
    attempts: z.number().int().nonnegative(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type ProseTitleWriteResult = z.infer<typeof proseTitleWriteResultSchema>;
export type ProseSlice = z.infer<typeof proseSliceSchema>;

/** 正文导出请求：把正文件里的段文字导成传统小说软件读得了的 txt。
 *  `op:'pick'` ＝只弹系统文件夹窗（用户在窗口里选保存位置）·`op:'export'` ＝按返回的绝对路径写文件；
 *  `dir` ＝导出目录（绝对路径）·`name` ＝文件名（空＝按章名或书名取·后缀一律 .txt）；
 *  `scope`（作者 2026-12-03 提）＝导哪一圏：`chapter`（默认）这一章·`book` 当前这本书的全部正文拼成一份 txt
 *  （这一圏不拿章名当约束·`chapter` 不用传）。 */
export const proseExportRequestSchema = z.object({
    op: z.enum(['pick', 'export']),
    scope: z.enum(['chapter', 'book']).default('chapter'),
    chapter: chapterNameSchema.default(''),
    dir: z.string().default(''),
    name: z.string().default(''),
    /** 写回协议统一字段（判 2）：这里不锁章件（导出不改数据件），但按章的 `rev` 必带；`force` 对导出无意义。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ProseExportRequest = z.infer<typeof proseExportRequestSchema>;

/** 正文导出结果：`picked`＝用户在文件夹窗里选中的绝对路径（取消＝空串）·`written`＝真正落盘的 txt 绝对路径；
 *  `pickError` 非空＝这一台机器弹不了系统文件夹窗（文案说清原因·界面要显性报出来）；
 *  `chapters`＝这一份 txt 收了哪几章（按章导＝1·全书导＝真落了正文的章数·弹出文件夹窗那一步＝0）。 */
export const proseExportResultSchema = z.object({
    ok: z.literal(true),
    picked: z.string().default(''),
    pickError: z.string().default(''),
    written: z.string().default(''),
    chapter: z.string().default(''),
    chapters: z.number().int().nonnegative().default(0),
    fileName: z.string().default(''),
    paras: z.number().int().nonnegative().default(0),
    chars: z.number().int().nonnegative().default(0),
});
export type ProseExportResult = z.infer<typeof proseExportResultSchema>;
