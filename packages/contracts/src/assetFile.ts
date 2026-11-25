/** 资产库（五库·`资产库/<库>/<区>/<一X一档>`）＝现行口径的仲裁层（§8.1：已入文本期转 JSON·待入文／候选仍 md）。
 *  使用时机：资产面按「库＋区」分页取轻量索引行（只送卡面字段），点开抽屉才取全文。
 *  限制：1,500+ 行走虚拟列表；索引行必须轻量（不含正文），全文按需读盘并进有界 LRU（§12.2）。 */
import { z } from 'zod';

export const assetLibs = ['角色库', '种族库', '组织库', '场景库', '道具库', '故事图谱'] as const;
export type AssetLib = (typeof assetLibs)[number];

/** 三区之外多一个 `序章试点`：StoryGraph v2 契约的 9 份档不在五库三区里（它们是另一个载体形状·
 *  一个实体一件但字段轴不同），用一个新词把它们在清单里隔出来，不跟 122 份旧档混成一片。 */
export const assetAreas = ['已入文', '待入文', '候选', '序章试点'] as const;
export type AssetArea = (typeof assetAreas)[number];

/** 库名守卫（查询参数先过这一关）。 */
export function isAssetLib(raw: unknown): raw is AssetLib {
    return typeof raw === 'string' && (assetLibs as readonly string[]).includes(raw);
}

/** 区名守卫。 */
export function isAssetArea(raw: unknown): raw is AssetArea {
    return typeof raw === 'string' && (assetAreas as readonly string[]).includes(raw);
}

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

/** 资产面取数入参（库／区／名称子串·服务端筛与分页·旧基线 `_get_api_studio_assets` 同口径）。
 *  限制：缺 `lib`／`area`＝不筛那一轴（不在 enum 里放空串默认值·空串过不了 enum）。
 *  索引行不带 `category`／`tags`／`hash`：那三样要读正文才能填，1,500 行一次读不起（旧基线同口径：清单只给名字与位置）。
 *  点开卡面才读全文并给 `rev`＝全文指纹。 */
export const assetListRequestSchema = z.object({
    lib: z.enum(assetLibs).optional(),
    area: z.enum(assetAreas).optional(),
    name: z.string().default(''),
    offset: z.coerce.number().int().nonnegative().default(0),
    limit: z.coerce.number().int().positive().max(4000).default(300),
});
export type AssetListRequest = z.input<typeof assetListRequestSchema>;

/** 卡面取数入参（只认项目内路径·越界与不在资产库前缀里一律拒）。 */
export const assetCardRequestSchema = z.object({
    path: z.string().min(1),
});
export type AssetCardRequest = z.infer<typeof assetCardRequestSchema>;

/** 抽屉里的卡面全文（md 载体＝原文文本·json 载体＝结构化字段）。 */
export const assetCardViewSchema = z.object({
    path: z.string().min(1),
    carrier: assetCarrierSchema,
    text: z.string().default(''),
    fields: z.looseObject({}).nullable().default(null),
    rev: z.string().default(''),
});
export type AssetCardView = z.infer<typeof assetCardViewSchema>;
