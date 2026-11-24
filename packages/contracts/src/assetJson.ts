/** 创作事实的一档（JSON 载体）＝资产库五库三区里一份档的结构化形状（§4 新段·2026-11-24 负责人裁定：
 *  这些内容只用 JSON 维护，全平台只管理 JSON，不再接受 md 文档）。
 *  使用时机：转数据按本形状落盘；读侧按 `assetIndexRowSchema` 出清单行，点开取本形状出卡面。
 *  限制：一份档＝一个实体一件（不是全库一个大 JSON：全库一件会让单条改动的 diff 炸开）；
 *        本文件只定数据形状，不写 `el()` 与任何渲染实现；
 *        形状 schema 不内嵌 transform——`z.toJSONSchema()` 把 transform 判为不可表示类型（§8.3）；
 *        裁定元信息（`〔负责人 2026-11-06 批注61 定〕`）不进模型，原 md 留作归档（`docs/asset-json-model.md`）。
 *        **积木（块／节／行内／坐标／引用／元信息／表格格）的定义已挪到 `docBlocks.ts`**：`libraryJson.ts` 的新文档
 *        用同一套，本文件里 `asset*` 这些名字是指向那一份的别名——形状是同一批 zod 对象，已转的 122 份数据一格不变。 */
import { z } from 'zod';
import { assetAreas, assetLibs } from './assetFile';
import {
    docBlockSchema,
    docCiteSchema,
    docContentSchema,
    docInlineKinds,
    docInlineSchema,
    docMetaEntrySchema,
    docRefSchema,
    docSectionSchema,
    docTableCellSchema,
    docTableBlockSchema,
    docValueStateSchema,
    docValueStates,
    type DocBlock,
    type DocCite,
    type DocContent,
    type DocInline,
    type DocMetaEntry,
    type DocRef,
    type DocSection,
    type DocTableCell,
    type DocTableBlock,
    type DocValueState,
} from './docBlocks';

/** 本形状的版本。以后加字段走「向后兼容的加法」不升版；删字段、改语义、收紧必填才升版并配迁移函数
 *  （`docs/asset-json-model.md` 记策略）。没有版本号就没有迁移路径：v1 存的数据在 v3 读器下会直接加载失败。 */
export const assetDocSchemaVersion = 1;

export const assetDocVersionSchema = z.number().int().positive().default(assetDocSchemaVersion);

/** 一格值的状态（`given` 已给／`unknown` 未给·不许填／`pending` 方向已定细节未落）＝`docBlocks.ts` 那一份。 */
export const assetValueStates = docValueStates;
export type AssetValueState = DocValueState;
export const assetValueStateSchema = docValueStateSchema;

/** 正文引用＝可校验的章节坐标（`chapter:0` ＝序章）。 */
export const assetCiteSchema = docCiteSchema;
export type AssetCite = DocCite;

/** 跨件引用＝「见 X 档不复制」的结构化落法（`relation:'defers'`）。 */
export const assetRefSchema = docRefSchema;
export type AssetRef = DocRef;

/** 行内断点（`code` ＝原文的反引号·`strong` ＝`**粗体**`·`cite` ＝伏笔编号这类标识）。 */
export const assetInlineKinds = docInlineKinds;
export const assetInlineSchema = docInlineSchema;
export type AssetInline = DocInline;

/** 一段话的通用形：正文＋引用＋状态＋跨件引用。 */
export const assetContentSchema = docContentSchema;
export type AssetContent = DocContent;

/** 元信息行的一项（有序键值对·同一行允许重复键）。 */
export const assetMetaEntrySchema = docMetaEntrySchema;
export type AssetMetaEntry = DocMetaEntry;

/** 表格的一格（裸字符串＝纯文本格，对象形＝带状态或引用）。 */
export const assetTableCellSchema = docTableCellSchema;
export type AssetTableCell = DocTableCell;

/** 表格块（`head`／`rows`／`align`）。 */
export const assetTableBlockSchema = docTableBlockSchema;
export type AssetTableBlock = DocTableBlock;

/** 一节里的一个块（`para`／`list`／`quote`／`table`／`ref` 五选一）。 */
export const assetBlockSchema = docBlockSchema;
export type AssetBlock = DocBlock;

/** 一节（`heading`／`ordinal`／`title`／`level`／`blocks`·扁平有序表）。 */
export const assetSectionSchema = docSectionSchema;
export type AssetSection = DocSection;

/** 一份档（一个实体一件）。`lib`／`area`／`id`／`title`／`category` 是清单行要的轴，
 *  与 `assetIndexRowSchema` 同口径——索引不必读全件就能出行，卡面才读整件。 */
export const assetDocSchema = z.object({
    schemaVersion: assetDocVersionSchema,
    lib: z.enum(assetLibs),
    area: z.enum(assetAreas),
    /** 稳定标识＝文件名去扩展（`天鹰组`）；档改名时靠它认同一件。 */
    id: z.string().min(1),
    /** 标题（`天鹰组`）与括注（`行动组·在编`）分开存：括注是分类线索，不是标题的一部分。 */
    title: z.string().min(1),
    subtitle: z.string().default(''),
    /** 类别＝元信息行的第一项（清单行 `category` 取它）。 */
    category: z.string().default(''),
    tags: z.array(z.string()).default([]),
    /** 元信息行剩下的项，原样按顺序留（不写死成字段，见 `assetMetaEntrySchema`）。 */
    meta: z.array(assetMetaEntrySchema).default([]),
    /** 原 md 的相对路径：JSON 成为唯一真相之后它只作溯源，原 md 不进模型。 */
    sourcePath: z.string().default(''),
    /** 第一个分节之前的说明区（原 md 第一个 `##` 之前那些 `>` 行：总口径指针／现实依据／房号行）。
     *  这些是内容不是元信息——`meta` 只装 key-value，装不下一整句。`heading:''` 那种假节不再用。 */
    lead: z.array(assetBlockSchema).default([]),
    sections: z.array(assetSectionSchema).default([]),
});
export type AssetDoc = z.infer<typeof assetDocSchema>;
