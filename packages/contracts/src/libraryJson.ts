/** 文库的一份档（JSON 载体）＝世界观设定／规则本体／规则索引／写作标准库的文档形状（§4 第 5a 步）。
 *  使用时机：这四类从 md 转 JSON 之后按本形状落盘；读侧与创作事实档共用同一套积木（`docBlocks.ts`），
 *            只是顶层的轴不同——资产库按「库／区」分（`assetDocSchema`），文库按「种类／标签编号」分。
 *  限制：**不套 `assetDocSchema`**——`assetLibs` 里没有标准库，`assetAreas`（已入文／待入文／候选）
 *        在文库上不存在；硬扩那两个枚举就是造出不存在的轴。这里只换顶层两轴（`lib+area` → `kind+label`），
 *        底下的节／块／行内断点／坐标／引用／元信息行／表格格全部复用那一份；
 *        形状里不得内嵌 transform（`z.toJSONSchema()` 判为不可表示类型·§8.3）。 */
import { z } from 'zod';
import { docBlockSchema, docMetaEntrySchema, docSectionSchema } from './docBlocks';
import { libraryKinds } from './libraryFile';

/** 本形状的版本。口径与 `assetDocSchemaVersion` 同一条：加字段不升版（新字段一律带 `default()`），
 *  删字段／改语义／收紧必填才升版并配迁移函数（`docs/asset-json-model.md` 记策略）。 */
export const libraryDocSchemaVersion = 1;

export const libraryDocVersionSchema = z.number().int().positive().default(libraryDocSchemaVersion);

/** 一份文库档。顶层五样（`kind`／`id`／`title`／`label`／`subtitle`）是清单与卡面要的轴，
 *  与 `libraryRowSchema` 同口径——索引不必读全文就能出行，点开才读整件。 */
export const libraryDocSchema = z.object({
    schemaVersion: libraryDocVersionSchema,
    /** 文库种类：`worldview`／`rules`／`ruleIndex`／`standard`（复用 `libraryFile.ts` 现成的受控词）。 */
    kind: z.enum(libraryKinds),
    /** 稳定标识＝文件名去扩展（`仙管所写作陷阱库`）；档改名时靠它认同一件。 */
    id: z.string().min(1),
    /** 标题（`仙管所写作陷阱库`）与括注（`T-41 清单`这类）分开存：括注是分类线索，不是标题的一部分。 */
    title: z.string().min(1),
    subtitle: z.string().default(''),
    /** 类型标签编号（标准库 `01`…`120`）；没有就空串——规则本体与世界观没有编号轴，整份就是本体。 */
    label: z.string().default(''),
    /** 元信息行（`区`／`档源`／`首现`／`版本`这类有序键值对·原件的 `>` 行）。 */
    meta: z.array(docMetaEntrySchema).default([]),
    /** 第一个分节之前的说明区（原件第一个 `##` 之前那些 `>` 行）：是内容不是元信息，`heading:''` 的假节不再用。 */
    lead: z.array(docBlockSchema).default([]),
    /** 分节（扁平有序表·`ordinal` 留编号原文：前五库是中文数字，世界观与规则库是阿拉伯数字）。 */
    sections: z.array(docSectionSchema).default([]),
    /** 原 md 的相对路径：JSON 成为唯一真相之后它只作溯源，原 md 不进模型。 */
    sourcePath: z.string().default(''),
});
export type LibraryDoc = z.infer<typeof libraryDocSchema>;
