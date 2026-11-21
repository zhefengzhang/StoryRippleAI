/** 实体身份与内容指纹的口径：章名、批号、拍号、段落稳定身份（pid）、12 位内容指纹。
 *  使用时机：任何函数需要「一个 pid」或「一个拍号」时，把参数写成品牌类型——把拍号传给要 pid 的位置，
 *            写代码当场编译期报错（消 H6 的四写混传：`paraId`／`pid`／`p.id`／`paraIds`）。
 *  限制：品牌只由本文件的出口函数颁发（校验不过回 null，不进业务）；别处不得用 `as` 造品牌；
 *        形状 schema 不内嵌 transform——`z.toJSONSchema()` 把 transform 判为不可表示类型（§8.3）。 */
import { z } from 'zod';

export const chapterNameRe = /^(?:第\d+章|序章)$/;
export const paraIdRe = /^p\d+$/;
export const beatIdRe = /^\d+(?:\.\d+)*$/;
export const batchIdRe = /^\d+$/;
export const hashRe = /^[0-9a-f]{12}$/;

/** 品牌标记：只由本文件的出口函数颁发，别处不得用 `as` 造品牌（§8.3）。 */
interface BrandMarker<Tag extends string> {
    readonly novelBrand: Tag;
}

export type ChapterName = string & BrandMarker<'ChapterName'>;
export type ParaId = string & BrandMarker<'ParaId'>;
export type BeatId = string & BrandMarker<'BeatId'>;
export type BatchId = string & BrandMarker<'BatchId'>;
export type ContentHash = string & BrandMarker<'ContentHash'>;

export const chapterNameSchema = z.string().regex(chapterNameRe);
export const paraIdSchema = z.string().regex(paraIdRe);
export const beatIdSchema = z.string().regex(beatIdRe);
export const batchIdSchema = z.string().regex(batchIdRe);
export const contentHashSchema = z.string().regex(hashRe);

/** ¶ 的展示序数：可随删段漂移，只用于显示与排序，绝不当身份用（§7.4）。 */
export const paraIndexSchema = z.number().int().positive();
export type ParaIndex = number;

/** 章名出口（`第18章`／`序章`）：不合口径回 null，不进业务。 */
export function toChapterName(raw: unknown): ChapterName | null {
    const parsed = chapterNameSchema.safeParse(raw);
    return parsed.success ? (parsed.data as ChapterName) : null;
}

/** ¶ 稳定身份出口（`p23`）：这是唯一的 pid 写法，别处不得 `as` 造。 */
export function toParaId(raw: unknown): ParaId | null {
    const parsed = paraIdSchema.safeParse(raw);
    return parsed.success ? (parsed.data as ParaId) : null;
}

/** 拍号出口（`3.2` 这样的批.序）。 */
export function toBeatId(raw: unknown): BeatId | null {
    const parsed = beatIdSchema.safeParse(raw);
    return parsed.success ? (parsed.data as BeatId) : null;
}

/** 批号出口（`12`）。 */
export function toBatchId(raw: unknown): BatchId | null {
    const parsed = batchIdSchema.safeParse(raw);
    return parsed.success ? (parsed.data as BatchId) : null;
}

/** 12 位内容指纹出口（验收锁与写回守卫共用）。 */
export function toContentHash(raw: unknown): ContentHash | null {
    const parsed = contentHashSchema.safeParse(raw);
    return parsed.success ? (parsed.data as ContentHash) : null;
}

/** 章名守卫：用于不经过 zod 的热路径（形状与出口函数同一张正则）。 */
export function isChapterName(raw: unknown): raw is ChapterName {
    return typeof raw === 'string' && chapterNameRe.test(raw);
}
