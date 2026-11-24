/** 创作事实的一档（JSON 载体）＝资产库五库三区里一份档的结构化形状（§4 新段·2026-11-24 负责人裁定：
 *  这些内容只用 JSON 维护，全平台只管理 JSON，不再接受 md 文档）。
 *  使用时机：转数据按本形状落盘；读侧按 `assetIndexRowSchema` 出清单行，点开取本形状出卡面。
 *  限制：一份档＝一个实体一件（不是全库一个大 JSON：全库一件会让单条改动的 diff 炸开）；
 *        本文件只定数据形状，不写 `el()` 与任何渲染实现；
 *        形状 schema 不内嵌 transform——`z.toJSONSchema()` 把 transform 判为不可表示类型（§8.3）；
 *        裁定元信息（`〔负责人 2026-11-06 批注61 定〕`）不进模型，原 md 留作归档（`docs/asset-json-model.md`）。 */
import { z } from 'zod';
import { assetAreas, assetLibs } from './assetFile';

/** 本形状的版本。以后加字段走「向后兼容的加法」不升版；删字段、改语义、收紧必填才升版并配迁移函数
 *  （`docs/asset-json-model.md` 记策略）。没有版本号就没有迁移路径：v1 存的数据在 v3 读器下会直接加载失败。 */
export const assetDocSchemaVersion = 1;

export const assetDocVersionSchema = z.number().int().positive().default(assetDocSchemaVersion);

/** 一格值的状态：`given` 已给／`unknown` 未给·不许填／`pending` 方向已定细节未落。
 *  `unknown` 是防 AI 幻觉填值的机制（原 md 的「未给·不许填」那一格就是它）：读侧见它不许补写，
 *  写入侧拿它当拒绝理由——它不是一个空的字符串，空串分不出「还没写」和「本来就没有」。 */
export const assetValueStates = ['given', 'unknown', 'pending'] as const;
export type AssetValueState = (typeof assetValueStates)[number];
export const assetValueStateSchema = z.enum(assetValueStates);

/** 正文引用＝可校验的章节坐标（原 md 的 `〔第12章:6、:9〕`／`第16章 3.3`／`仙管所.md:22`）。
 *  JSON 化最大的好处就在这一条：章号与行号都能对着正文验，不是一句模糊的「见第12章」。 */
export const assetCiteSchema = z.object({
    /** 章号（数字·**`0`＝序章**：`序章`／`楔子` 这类没有编号的章用它，别再挤到 `note` 里）。 */
    chapter: z.number().int().nonnegative(),
    /** 章内行号（1 起）；0＝只说章、没给行。 */
    line: z.number().int().nonnegative().default(0),
    /** 拍号（`3.3` 这种）；空串＝没给。 */
    beat: z.string().default(''),
    /** 节坐标（`§4.3` 这种·原 md 的 `〔世界观 §4.3〕` 落这里）。
     *  **`chapter:0` ＋ `section:'§4.3'` ＝指向另一份档的某节**：哪一份由同一段的 `refs` 认（`refs.path`），
     *  本件自己的节由 `assetSectionSchema` 认，不重复落。空串＝没给。 */
    section: z.string().default(''),
    note: z.string().default(''),
});
export type AssetCite = z.infer<typeof assetCiteSchema>;

/** 跨件引用＝「见 X 档不复制」的结构化落法（原 md 的 `path#section`）。复制会造出两处真相，
 *  所以正文只留引用；`relation:'defers'`＝本档明确不复制（原 md 写「本档不复制」的那几条就是它）。 */
export const assetRefSchema = z.object({
    /** 项目内相对路径（posix 写法·与 `assetIndexRowSchema.path` 同一把尺）。 */
    path: z.string().min(1),
    /** 那一节（`§二 行动组具名行` 原文·或节名 `组内传讯链路`）；空串＝引整件。 */
    section: z.string().default(''),
    /** 行号（`仙管所.md:22` 的 22）；0＝没给。 */
    line: z.number().int().nonnegative().default(0),
    /** `see` 另见／`defers` 见而不复制（原 md 明写「不复制」的用后者）。 */
    relation: z.enum(['see', 'defers']).default('see'),
    /** 引它干什么（`组织总口径`／`编制含妖族·已回写` 这类一句话说明）；空串＝没给。 */
    note: z.string().default(''),
    cites: z.array(assetCiteSchema).default([]),
});
export type AssetRef = z.infer<typeof assetRefSchema>;

/** 行内断点：裸字符串＝纯文本（手写时省事），对象形＝带语义的一段。
 *  `code` 是原文的 `反引号`（路径与工具串都在这里），`strong` 是 `**粗体**`，`cite` 指伏笔号这类标识（`F-40`）。 */
export const assetInlineKinds = ['text', 'strong', 'code', 'cite'] as const;
export const assetInlineSchema = z.union([
    z.string(),
    z.object({
        kind: z.enum(assetInlineKinds),
        text: z.string().default(''),
        /** `kind:'cite'` 时指谁（伏笔编号／档名）；别处不用。 */
        target: z.string().default(''),
    }),
]);
export type AssetInline = z.infer<typeof assetInlineSchema>;

/** 一段话的通用形（段落／列表项／表格格都用它）：正文＋引用＋状态＋跨件引用。
 *  `state!=='given'` 时 `inline` 允许为空——那正是「未给」这一格该长的样子。 */
export const assetContentSchema = z.object({
    inline: z.array(assetInlineSchema).default([]),
    cites: z.array(assetCiteSchema).default([]),
    state: assetValueStateSchema.default('given'),
    /** 跨件引用（0 条或多条）：一段里「见 A、见 B」两条以上全装得下（缺口 4）。
     *  **单数 `ref` 键已去掉、不并存**——并存就是两处真相。唯一保持单条 `ref` 的地方是
     *  `assetBlockSchema` 的 `type:'ref'` 块：那个块本身就是一条引用。 */
    refs: z.array(assetRefSchema).default([]),
});
export type AssetContent = z.infer<typeof assetContentSchema>;

/** 元信息行的一项（`类别`／`区`／`首现`／`入文范围`／`档源`／`建档`）。
 *  写成有序的键值对而不是写死成字段：五库三区的元信息项各不相同（组织库有「档源」「建档」，
 *  角色库会有别的），写死就得每加一项改一次契约；有序数组而不是对象，因为原文的顺序有信息，
 *  且同一行里允许重复出现（`类别：A｜类别：B` 在候选档里真的出现过）。 */
export const assetMetaEntrySchema = z.object({
    key: z.string().min(1),
    value: z.string().default(''),
    cites: z.array(assetCiteSchema).default([]),
    /** 同 `assetContentSchema.refs`：一行元信息也可能同时指向两处（`档源＝…见 A、见 B`）。 */
    refs: z.array(assetRefSchema).default([]),
});
export type AssetMetaEntry = z.infer<typeof assetMetaEntrySchema>;

/** 表格的一格：裸字符串＝纯文本格（多数格都是），对象形＝这一格要带状态或引用
 *  （`天鹰组.md` 的「成员」那一行，状态格是 `state:'unknown'`，不是空串）。
 *  写成联合而不是全体对象：`{type:'table', head:string[], rows:string[][]}` 的常形保持不变，
 *  只有真需要语义的格才升级成对象——手写 JSON 时不会为了一个「有」字包三层。 */
export const assetTableCellSchema = z.union([z.string(), assetContentSchema]);
export type AssetTableCell = z.infer<typeof assetTableCellSchema>;

/** 表格（`天鹰组.md` 那张三列表就是它·`head` 是表头行·`rows` 是数据行）。 */
const tableBlockSchema = z.object({
    type: z.literal('table'),
    head: z.array(z.string()).default([]),
    rows: z.array(z.array(assetTableCellSchema)).default([]),
    /** 原文的 `:--` 对齐标记（跟 `head` 等长；空数组＝没给）。 */
    align: z.array(z.enum(['left', 'center', 'right'])).default([]),
});

/** 一节里的一个块。四种在那 9 份里全部出现过，一种都没多写（本单只定形状·不写渲染）。 */
export const assetBlockSchema = z.discriminatedUnion('type', [
    /** 段落（原 md 的普通行）。 */
    assetContentSchema.extend({ type: z.literal('para') }),
    /** 列表（`ordered`＝原文是 `1.` 还是 `-`·`一、` 那种编号在 `section.ordinal`，不在列表里）。 */
    assetContentSchema.extend({
        type: z.literal('list'),
        ordered: z.boolean().default(false),
        items: z.array(assetContentSchema).default([]),
    }),
    /** 引用块（原文的 `>` 行）：`meta`＝元信息行，`note`＝元信息行下面那句说明。 */
    assetContentSchema.extend({
        type: z.literal('quote'),
        role: z.enum(['meta', 'note']).default('note'),
        meta: z.array(assetMetaEntrySchema).default([]),
    }),
    tableBlockSchema,
    /** 单独一行的跨件引用（`见 \`场景库/已入文/地下六层妖族居住区.md\``）。 */
    z.object({
        type: z.literal('ref'),
        ref: assetRefSchema,
        note: z.string().default(''),
    }),
]);
export type AssetBlock = z.infer<typeof assetBlockSchema>;
export type AssetTableBlock = z.infer<typeof tableBlockSchema>;

/** 一节：`heading` 是原文那行（`二、结构与成员`·不带 `#`），`ordinal` 与 `title` 是拆开的同一个东西。
 *  `level` 取原文 `#` 的层数。分节是**扁平有序表**、靠 `level` 还原层级：原文最深只到 `##`，
 *  真出现 `###` 时按文档顺序排在父节后面（层级从 `level` 读得回来，不为一层嵌一层多造一层结构）。 */
export const assetSectionSchema = z.object({
    heading: z.string().default(''),
    title: z.string().default(''),
    /** 中文数字编号原文（`一`／`二`／`三b`／`1`）；空串＝这一节没编号。 */
    ordinal: z.string().default(''),
    level: z.number().int().positive().default(2),
    blocks: z.array(assetBlockSchema).default([]),
});
export type AssetSection = z.infer<typeof assetSectionSchema>;

/** 一份档（一个实体一件）。`lib`／`area`／`id`／`title`／`category` 是清单行要的轴，
 *  与 `assetIndexRowSchema` 同口径——索引不必读全件就能出行。 */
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
