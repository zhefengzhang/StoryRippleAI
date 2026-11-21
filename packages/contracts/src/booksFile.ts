/** 书目索引（`可视化/数据/书目.json`）＝多书期的书与当前书指针。
 *  使用时机：书库面列书、切书（`/api/studio/book`·只页面同源）；句柄按 `dir` 解析各书数据件。
 *  限制：单书期一条（id＝main·dir＝`.`）；`meta` 字段原样保留。 */
import { z } from 'zod';

export const bookMetaSchema = z.looseObject({});

export const bookRowSchema = z.looseObject({
    id: z.string().min(1),
    title: z.string().default(''),
    dir: z.string().default('.'),
    meta: bookMetaSchema.default({}),
});
export type BookRow = z.infer<typeof bookRowSchema>;

export const booksFileSchema = z.looseObject({
    cur: z.string().default('main'),
    books: z.array(bookRowSchema).default([]),
});
export type BooksFile = z.infer<typeof booksFileSchema>;

/** 切片 `books` 的投影形状（带当前书标记）。 */
export const booksSliceSchema = z.object({
    books: z.array(bookRowSchema),
    cur: z.string(),
});
export type BooksSlice = z.infer<typeof booksSliceSchema>;
