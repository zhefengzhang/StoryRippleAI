/** 切类型（改种类＝换库）的入参与回执（负责人 2026-11-27 定：**所有资产卡都支持切类型·含 `已入文` 区**）。
 *  使用时机：`POST /api/assetretype`；服务端改 `type` 与 `lib`、把档搬到对应库、按新类补缺的节，
 *            旧位置整份归档进备份目录下的 `删除/`（不销毁·可撤销），旧类的节不删（卡上归入「其余条目」）。
 *  限制：只开给 `资产库/` 下的 v2 事实档；能切的种类限定在五库能对上的那五类（机制档与世界观不在五库三区里）。
 *        锁与其余写回口同一套（判 2）：`rev` ＝ `GET /api/asset` 给的那份全文指纹，不符且无 `force` ＝ 409。 */
import { z } from 'zod';
import { factTypes } from './factSections';

/** 五库能对上的那五类（`mechanism`／`ruleset` 不在五库三区里，切进去就没有落处）。 */
export const retypeableFactTypes = ['character', 'race', 'faction', 'location', 'item'] as const;
export type RetypeableFactType = (typeof retypeableFactTypes)[number];

export const assetRetypeRequestSchema = z.object({
    /** 当前书目录内的相对写法（`资产库/<库>/<区>/<档>.json`）。 */
    path: z.string().min(1),
    type: z.enum(factTypes),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type AssetRetypeRequest = z.infer<typeof assetRetypeRequestSchema>;

export const assetRetypeResultSchema = z.object({
    ok: z.literal(true),
    /** 搬完之后这一张卡的新路径（还是书目录内的相对写法·页面据此重取）。 */
    path: z.string(),
    /** 旧位置归档到了哪里（撤销靠这一份）。 */
    archive: z.string(),
    /** 按新类补上的节名（已有的节不补）。 */
    addedSections: z.array(z.string()).default([]),
    /** 不属于这一类而被删掉的节名（负责人 2026-11-27 定：数据必须唯一·不在一张卡里同时存好几种类型的字段；旧内容从归档那份拿回）。 */
    removedSections: z.array(z.string()).default([]),
    /** 新文件的全文指纹（接着按条改用它）。 */
    rev: z.string(),
    forced: z.boolean(),
});
export type AssetRetypeResult = z.infer<typeof assetRetypeResultSchema>;

/** 这一句给界面用：切到某一类＝挪到哪一库（受控词不上屏）。 */
export const retypeableTypeLabels: Record<RetypeableFactType, string> = {
    character: '角色',
    race: '种族',
    faction: '组织',
    location: '场景',
    item: '道具',
};
