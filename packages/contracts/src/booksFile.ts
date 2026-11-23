/** 书目索引（`可视化/数据/书目.json`）＝多书期的书与当前书指针。
 *  使用时机：书库面列书、切书（`/api/studio/book`·只页面同源）；句柄按 `dir` 解析各书数据件。
 *  限制：单书期一条（id＝main·dir＝`.`）；`meta` 字段原样保留。 */
import { z } from 'zod';

export const bookMetaSchema = z.looseObject({});

export const bookRowSchema = z.looseObject({
    id: z.string().min(1),
    title: z.string().default(''),
    dir: z.string().default('.'),
    meta: bookMetaSchema.nullable().default({}),
});
export type BookRow = z.infer<typeof bookRowSchema>;

export const booksFileSchema = z.looseObject({
    cur: z.string().default('main'),
    books: z.array(bookRowSchema).default([]),
});
export type BooksFile = z.infer<typeof booksFileSchema>;

/** 书目面的一行＝登记里的书 ＋ 盘上章数（`*剧情.json` 扫盘现算·不落第二份计数）＋ 当前书标记。 */
export const bookRowViewSchema = z.object({
    id: z.string(),
    title: z.string(),
    dir: z.string(),
    chapters: z.number().int().nonnegative(),
    cur: z.boolean(),
    meta: z.record(z.string(), z.unknown()).nullable(),
});
export type BookRowView = z.infer<typeof bookRowViewSchema>;

/** 切片 `books` 的投影形状（带当前书标记与登记件路径）。 */
export const booksSliceSchema = z.object({
    cur: z.string(),
    /** 书目登记件在项目里的路径（界面要说「这一份在哪」）。 */
    file: z.string(),
    rows: z.array(bookRowViewSchema),
    /** 登记件现值指纹（写回时要带回去·判 2）。 */
    rev: z.string(),
});
export type BooksSlice = z.infer<typeof booksSliceSchema>;

/** 建书／切书请求（旧基线 `POST /api/studio/book` 同口径：只页面同源·`op` 只支持 `create`·
 *  `switch` 照旧回「切书需要每本书一个项目会话·这一版暂未开放」）。 */
export const bookWriteRequestSchema = z.object({
    op: z.enum(['create', 'switch']),
    title: z.string().default(''),
    /** 切书的目标书 id（旧基线 `switchBook()` 带的那一个·这一版服务端不批·字段先把旧口径接住）。 */
    id: z.string().default(''),
    meta: z.record(z.string(), z.unknown()).optional(),
    /** 判 2：建书是往书目登记里追加·锁＝这份登记件的现值指纹（从 `GET /api/books` 的 `rev` 带回来）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type BookWriteRequest = z.infer<typeof bookWriteRequestSchema>;

/** 建书结果：新建的书与落下的章件清单（备份与尝试次数同其余写回口）。 */
export const bookWriteResultSchema = z.object({
    ok: z.literal(true),
    created: z.string(),
    id: z.string(),
    dir: z.string(),
    firstChapter: z.string(),
    seeded: z.array(z.string()),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type BookWriteResult = z.infer<typeof bookWriteResultSchema>;
