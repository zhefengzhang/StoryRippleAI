/** 资产库（五库·`资产库/<库>/<区>/<一X一档>`）＝现行口径的仲裁层（§8.1：已入文本期转 JSON·待入文／候选仍 md）。
 *  使用时机：资产面按「库＋区」分页取轻量索引行（只送卡面字段），点开抽屉才取全文。
 *  限制：1,500+ 行走虚拟列表；索引行必须轻量（不含正文），全文按需读盘并进有界 LRU（§12.2）。 */
import { z } from 'zod';

export const assetLibs = ['角色库', '种族库', '组织库', '场景库', '道具库'] as const;
export type AssetLib = (typeof assetLibs)[number];

export const assetAreas = ['已入文', '待入文', '候选'] as const;
export type AssetArea = (typeof assetAreas)[number];

export const assetCarrierSchema = z.enum(['json', 'md']);
export type AssetCarrier = z.infer<typeof assetCarrierSchema>;

/** 轻量索引行（常驻索引只存这一份·整库 <2 MB）。 */
export const assetIndexRowSchema = z.object({
    path: z.string().min(1),
    lib: z.enum(assetLibs),
    area: z.enum(assetAreas),
    title: z.string().default(''),
    category: z.string().default(''),
    tags: z.array(z.string()).default([]),
    carrier: assetCarrierSchema,
    hash: z.string().default(''),
    mtimeMs: z.number().int().nonnegative().default(0),
    sizeBytes: z.number().int().nonnegative().default(0),
});
export type AssetIndexRow = z.infer<typeof assetIndexRowSchema>;

/** 资产面切片（分页·默认 300·上限 4000）。 */
export const assetListSliceSchema = z.object({
    libs: z.array(z.enum(assetLibs)),
    items: z.array(assetIndexRowSchema),
    total: z.number().int().nonnegative(),
    offset: z.number().int().nonnegative(),
    limit: z.number().int().positive(),
});
export type AssetListSlice = z.infer<typeof assetListSliceSchema>;

/** 抽屉里的卡面全文（md 载体＝原文文本·json 载体＝结构化字段）。 */
export const assetCardViewSchema = z.object({
    path: z.string().min(1),
    carrier: assetCarrierSchema,
    text: z.string().default(''),
    fields: z.looseObject({}).nullable().default(null),
    rev: z.string().default(''),
});
export type AssetCardView = z.infer<typeof assetCardViewSchema>;
