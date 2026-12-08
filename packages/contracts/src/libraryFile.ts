/** 文库读链（世界观设定）＝文库切片的形状（§十七 2·判 6）。
 *
 *  ## 当前载体：只有 JSON 一本
 *  md 读链已退役（负责人 2026-12-08：`.md` 明确不再读取与渲染）。世界观现在只读当前书目录下的
 *  `世界观.json`（StoryGraph 契约形状），清单与单文都走它。下面几个名字为此重新对齐过：
 *
 *  - `libraryEntrySchema`（原 `libraryHeadSchema`）＝清单里一行的「条目占位」：`index` 是它在档里的位置
 *    （**不是文件行号**·JSON 没有行号），`title` 是那一条的键与摘要（`§2 · ……`）。
 *    旧名字与旧字段 `line` 都是 md 时代的（`platform_data.py:948 md_headings()`），两个都不再成立。
 *  - `LibraryRow.entries`（原 `heads`）：它就是「这一份档有哪几条」，不是「md 的标题行」。
 *  - 旧的 `libraryHeadCapByKind`（每份取多少标题行）随 md 扫描一起删了——JSON 一次读整份，不存在「取前 N 行」。
 *
 *  使用时机：`GET /api/library`（清单）与 `GET /api/libraryfile`（点开一份才读全文）。
 *  限制：单文读取不是切片生产者（C-03·`slices: []`）；资产库另有一屏（`assets` 片）不进这一片；
 *        这四类里现在只开着世界观一类（`libraryOpenKinds`·§5 第 11 条：规则库／标准库整类停用）。 */
import { z } from 'zod';
import { contentHashSchema } from './ids';

/** 文库的种类。**只剩世界观一类**：规则库（`rules`／`ruleIndex`）与写作标准库（`standard`）
 *  已整类退役（负责人 2026-12-08 定 B：不再规划的东西删干净，不留「将来放开」的空枚举）。
 *  它们的 md 载体从未进过登记件，盘上也没有对应文件；读链与渲染早已只剩《世界观.json》。
 *  要恢复不靠改这一行——已退役的东西恢复＝重新设计一层，不是把三个字符串加回来。 */
export const libraryKinds = ['worldview'] as const;
export type LibraryKind = (typeof libraryKinds)[number];

/** 种类守卫（筛选参数先过这一关）。 */
export function isLibraryKind(raw: unknown): raw is LibraryKind {
    return typeof raw === 'string' && (libraryKinds as readonly string[]).includes(raw);
}

/** 筛选参数的收窄谓词（种类只剩一个，但保留守卫：外部传错仍在契约层就被挡下）。 */
export function isOpenLibraryKind(raw: unknown): raw is LibraryKind {
    return typeof raw === 'string' && (libraryKinds as readonly string[]).includes(raw);
}

/** 清单里一条「条目占位」：`index` ＝它在档里的位置（JSON 没有行号·0＝档名占位），`title` ＝键与摘要。 */
export const libraryEntrySchema = z.object({
    /** 档内序号（1 起＝第几条；0 ＝档名占位·只用来把屏头「条目 N」那一枚读数算对）。 */
    index: z.number().int().nonnegative(),
    title: z.string(),
});
export type LibraryEntry = z.infer<typeof libraryEntrySchema>;

/** 清单行：只给索引（条目与字数点开才读·§十七 5 索引与正文分离）。 */
export const libraryRowSchema = z.object({
    /** 项目内相对路径（posix 写法·也是单文读取的入参）。 */
    path: z.string().min(1),
    kind: z.enum(libraryKinds),
    /** 文件名（不带目录）。 */
    name: z.string().min(1),
    /** 这一份档有哪几条（`index` 是档内序号·不是行号）。 */
    entries: z.array(libraryEntrySchema),
    size: z.number().int().nonnegative(),
    mtimeMs: z.number().int().nonnegative(),
});
export type LibraryRow = z.infer<typeof libraryRowSchema>;

/** 按种类的计数写成行（不写成动态键·§十七 3）。 */
export const libraryCountRowSchema = z.object({
    kind: z.enum(libraryKinds),
    count: z.number().int().nonnegative(),
});
export type LibraryCountRow = z.infer<typeof libraryCountRowSchema>;

export const librarySliceSchema = z.object({
    ok: z.literal(true),
    rows: z.array(libraryRowSchema),
    /** 筛后总数（分页前）。 */
    total: z.number().int().nonnegative(),
    /** 全库按种类的计数（不受筛影响）。 */
    counts: z.array(libraryCountRowSchema),
    /** 清单指纹＝路径＋尺寸＋mtime 的现算值（写回与外部改动的对照用）。 */
    rev: contentHashSchema,
});
export type LibrarySlice = z.infer<typeof librarySliceSchema>;

export const libraryRequestSchema = z.object({
    kind: z.enum(libraryKinds).optional(),
    /** 按名称与条目筛（服务端筛·旧基线同口径）。 */
    q: z.string().default(''),
    offset: z.coerce.number().int().nonnegative().default(0),
    limit: z.coerce.number().int().positive().max(1000).default(200),
});
/** 校过之后的服务端形（`z.coerce` 的**入参**是 `unknown`·这里要的是带默认值的输出形）。 */
export type LibraryRequest = z.infer<typeof libraryRequestSchema>;

/** 单文全文（点开才读）。`rev`＝全文指纹·写回时要带这一份做 409（判 2）。 */
export const libraryFileViewSchema = z.object({
    path: z.string().min(1),
    kind: z.enum(libraryKinds),
    text: z.string(),
    lines: z.number().int().nonnegative(),
    /** 正文字节数（与清单行同一把尺）。 */
    size: z.number().int().nonnegative(),
    /** 件首有没有 BOM（落盘要原样留着）。 */
    bom: z.boolean(),
    /** JSON 载体给整份档；界面据此选渲染器：有 `doc` 走 `renderFactDoc`（逐条可改）。 */
    doc: z.looseObject({}).nullable().default(null),
    rev: contentHashSchema,
});
export type LibraryFileView = z.infer<typeof libraryFileViewSchema>;

export const libraryFileRequestSchema = z.object({ path: z.string().min(1) });
export type LibraryFileRequest = z.infer<typeof libraryFileRequestSchema>;
