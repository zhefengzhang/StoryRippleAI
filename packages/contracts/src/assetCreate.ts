/** 新建一张资产卡的入参与回执（负责人 2026-11-27 定：平台要能在资产屏上直接建卡·不能只靠会话写文件）。
 *  使用时机：`POST /api/assetnew`；种类由库推出（角色库＝角色…），落一份按该类预置好节的 v2 事实档。
 *  限制：库限五库（`故事图谱` 是试点读数那一族·不给建卡）、区限三区（`序章试点` 同理）；
 *        档名＝`id`＝实体本名（一个实体一份档·图按 id 认节点），同名已在盘上＝409，不覆盖。 */
import { z } from 'zod';

/** 能建卡的五库（与契约 `assetLibs` 的前五项同一批·这里排掉试点那一族）。 */
export const assetCardLibs = ['角色库', '种族库', '组织库', '场景库', '道具库'] as const;
export type AssetCardLib = (typeof assetCardLibs)[number];

/** 能建卡的三区（`序章试点` 不是区·它是试点读数的标）。 */
export const assetCardAreas = ['已入文', '待入文', '候选'] as const;
export type AssetCardArea = (typeof assetCardAreas)[number];

export const assetCreateRequestSchema = z.object({
    lib: z.enum(assetCardLibs),
    area: z.enum(assetCardAreas),
    /** 实体本名（去扩展名就是档名与 `id`）：别拿别名当档名。 */
    name: z.string().min(1),
    /** 建卡这一笔没有「我看到的那一份」可锁（件还不存在），但照 §5 第 1 条一律带上这两个字段。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type AssetCreateRequest = z.infer<typeof assetCreateRequestSchema>;

export const assetCreateResultSchema = z.object({
    ok: z.literal(true),
    /** 新书目录内的相对写法（`资产库/<库>/<区>/<名>.json`）·页面据此开卡。 */
    path: z.string(),
    title: z.string(),
    /** 预置了哪几节（按那份「类型→词条」真源表）。 */
    sections: z.array(z.string()).default([]),
    /** 这份新档的全文指纹（接着按条改用它）。 */
    rev: z.string(),
    forced: z.boolean(),
});
export type AssetCreateResult = z.infer<typeof assetCreateResultSchema>;
