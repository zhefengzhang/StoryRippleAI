/** 一份文档的通用积木（正文块／节／行内断点／章节坐标／跨件引用／元信息行／表格格）。
 *  使用时机：`assetJson.ts`（五库三区的创作事实档）与 `libraryJson.ts`（世界观／规则本体／规则索引／标准库）
 *            共用这一份——这两类只是顶层轴不同（`lib+area` 对 `kind+label`），底下都是同一套文档结构。
 *  限制：这六个积木与「库/区」「kind/label」都无关，所以名字里不带任何一种轴；形状里不得内嵌 transform
 *        （`z.toJSONSchema()` 判为不可表示类型·§8.3）；不写 `el()` 与任何渲染实现。
 *        本文件是积木的唯一定义处：`assetJson.ts` 里的 `asset*` 名字只是指向这里同名形状的别名
 *        （已转的 122 份数据一格不变·两侧 parse 的是同一批 zod 对象）。 */
import { z } from 'zod';

/** 一格值的状态：`given` 已给／`unknown` 未给·不许填／`pending` 方向已定细节未落。
 *  `unknown` 是防 AI 幻觉填值的机制（原 md 的「未给·不许填」那一格就是它）：读侧见它不许补写，
 *  写入侧拿它当拒绝理由——它不是一个空的字符串，空串分不出「还没写」和「本来就没有」。 */
export const docValueStates = ['given', 'unknown', 'pending'] as const;
export type DocValueState = (typeof docValueStates)[number];
export const docValueStateSchema = z.enum(docValueStates);

/** 正文引用＝可校验的章节坐标（原 md 的 `〔第12章:6、:9〕`／`第16章 3.3`／`仙管所.md:22`）。
 *  JSON 化最大的好处就在这一条：章号与行号都能对着正文验，不是一句模糊的「见第12章」。 */
export const docCiteSchema = z.object({
    /** 章号（数字·**`0`＝序章**：`序章`／`楔子` 这类没有编号的章用它，别再挤到 `note` 里）。 */
    chapter: z.number().int().nonnegative(),
    /** 章内行号（1 起）；0＝只说章、没给行。 */
    line: z.number().int().nonnegative().default(0),
    /** 拍号（`3.3` 这种）；空串＝没给。 */
    beat: z.string().default(''),
    /** 节坐标（`§4.3` 这种·原 md 的 `〔世界观 §4.3〕` 落这里）。
     *  **`chapter:0` ＋ `section:'§4.3'` ＝指向另一份档的某节**：哪一份由同一段的 `refs` 认（`refs.path`），
     *  本件自己的节由 `docSectionSchema` 认，不重复落。空串＝没给。 */
    section: z.string().default(''),
    note: z.string().default(''),
});
export type DocCite = z.infer<typeof docCiteSchema>;

/** 跨件引用＝「见 X 档不复制」的结构化落法（原 md 的 `path#section`）。复制会造出两处真相，
 *  所以正文只留引用；`relation:'defers'`＝本档明确不复制（原 md 写「本档不复制」的那几条就是它）。 */
export const docRefSchema = z.object({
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
    cites: z.array(docCiteSchema).default([]),
});
export type DocRef = z.infer<typeof docRefSchema>;

/** 行内断点：裸字符串＝纯文本（手写时省事），对象形＝带语义的一段。
 *  `code` 是原文的 `反引号`（路径与工具串都在这里），`strong` 是 `**粗体**`，`cite` 指伏笔号这类标识（`F-40`）。 */
export const docInlineKinds = ['text', 'strong', 'code', 'cite'] as const;
export const docInlineSchema = z.union([
    z.string(),
    z.object({
        kind: z.enum(docInlineKinds),
        text: z.string().default(''),
        /** `kind:'cite'` 时指谁（伏笔编号／档名）；别处不用。 */
        target: z.string().default(''),
    }),
]);
export type DocInline = z.infer<typeof docInlineSchema>;

/** 一段话的通用形（段落／列表项／表格格都用它）：正文＋引用＋状态＋跨件引用。
 *  `state!=='given'` 时 `inline` 允许为空——那正是「未给」这一格该长的样子。 */
export const docContentSchema = z.object({
    inline: z.array(docInlineSchema).default([]),
    cites: z.array(docCiteSchema).default([]),
    state: docValueStateSchema.default('given'),
    /** 跨件引用（0 条或多条）：一段里「见 A、见 B」两条以上全装得下（缺口 4）。
     *  **单数 `ref` 键已去掉、不并存**——并存就是两处真相。唯一保持单条 `ref` 的地方是
     *  `docBlockSchema` 的 `type:'ref'` 块：那个块本身就是一条引用。 */
    refs: z.array(docRefSchema).default([]),
});
export type DocContent = z.infer<typeof docContentSchema>;

/** 元信息行的一项（`类别`／`区`／`首现`／`入文范围`／`档源`／`建档`）。
 *  写成有序的键值对而不是写死成字段：五库三区的元信息项各不相同（组织库有「档源」「建档」，
 *  角色库会有别的），写死就得每加一项改一次契约；有序数组而不是对象，因为原文的顺序有信息，
 *  且同一行里允许重复出现（`类别：A｜类别：B` 在候选档里真的出现过）。 */
export const docMetaEntrySchema = z.object({
    key: z.string().min(1),
    value: z.string().default(''),
    cites: z.array(docCiteSchema).default([]),
    /** 同 `docContentSchema.refs`：一行元信息也可能同时指向两处（`档源＝…见 A、见 B`）。 */
    refs: z.array(docRefSchema).default([]),
});
export type DocMetaEntry = z.infer<typeof docMetaEntrySchema>;

/** 表格的一格：裸字符串＝纯文本格（多数格都是），对象形＝这一格要带状态或引用
 *  （`天鹰组.md` 的「成员」那一行，状态格是 `state:'unknown'`，不是空串）。
 *  写成联合而不是全体对象：`{type:'table', head:string[], rows:string[][]}` 的常形保持不变，
 *  只有真需要语义的格才升级成对象——手写 JSON 时不会为了一个「有」字包三层。 */
export const docTableCellSchema = z.union([z.string(), docContentSchema]);
export type DocTableCell = z.infer<typeof docTableCellSchema>;

/** 表格（`天鹰组.md` 那张三列表就是它·`head` 是表头行·`rows` 是数据行）。 */
export const docTableBlockSchema = z.object({
    type: z.literal('table'),
    head: z.array(z.string()).default([]),
    rows: z.array(z.array(docTableCellSchema)).default([]),
    /** 原文的 `:--` 对齐标记（跟 `head` 等长；空数组＝没给）。 */
    align: z.array(z.enum(['left', 'center', 'right'])).default([]),
});
export type DocTableBlock = z.infer<typeof docTableBlockSchema>;

/** 一节里的一个块。四种在那 9 份里全部出现过，一种都没多写（只定形状·不写渲染）。 */
export const docBlockSchema = z.discriminatedUnion('type', [
    /** 段落（原 md 的普通行）。 */
    docContentSchema.extend({ type: z.literal('para') }),
    /** 列表（`ordered`＝原文是 `1.` 还是 `-`·`一、` 那种编号在 `section.ordinal`，不在列表里）。 */
    docContentSchema.extend({
        type: z.literal('list'),
        ordered: z.boolean().default(false),
        items: z.array(docContentSchema).default([]),
    }),
    /** 引用块（原文的 `>` 行）：`meta`＝元信息行，`note`＝元信息行下面那句说明。 */
    docContentSchema.extend({
        type: z.literal('quote'),
        role: z.enum(['meta', 'note']).default('note'),
        meta: z.array(docMetaEntrySchema).default([]),
    }),
    docTableBlockSchema,
    /** 单独一行的跨件引用（`见 \`场景库/已入文/地下六层妖族居住区.md\``）。 */
    z.object({
        type: z.literal('ref'),
        ref: docRefSchema,
        note: z.string().default(''),
    }),
]);
export type DocBlock = z.infer<typeof docBlockSchema>;

/** 一节：`heading` 是原文那行（`二、结构与成员`·不带 `#`），`ordinal` 与 `title` 是拆开的同一个东西。
 *  `level` 取原文 `#` 的层数。分节是**扁平有序表**、靠 `level` 还原层级：原文最深只到 `##`，
 *  真出现 `###` 时按文档顺序排在父节后面（层级从 `level` 读得回来，不为一层嵌一层多造一层结构）。
 *  `ordinal` 是**编号原文**：前五库是中文数字（`一`／`三b`），世界观与规则库是阿拉伯数字（`1`／`8`），
 *  两套都原样留着，不在这里归一。 */
export const docSectionSchema = z.object({
    heading: z.string().default(''),
    title: z.string().default(''),
    /** 编号原文（`一`／`二`／`三b`／`1`）；空串＝这一节没编号。 */
    ordinal: z.string().default(''),
    level: z.number().int().positive().default(2),
    blocks: z.array(docBlockSchema).default([]),
});
export type DocSection = z.infer<typeof docSectionSchema>;
