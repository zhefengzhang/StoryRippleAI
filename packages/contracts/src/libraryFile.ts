/** md 载体读链（世界观设定／规则本体／规则索引／写作标准库）＝文库切片的形状（§十七 2·判 6）。
 *  使用时机：`GET /api/library`（清单）与 `GET /api/libraryfile`（点开一份才读全文）；
 *            这四类在 `slicesOfDataFileByKind` 里原先都是 `[]`——watcher 认出外部改动也没片可刷（判 8 落地后
 *            核查会话指出这是「写回生效但页面不刷」的那一格），这一片把它们接上。
 *  限制：单文读取不是切片生产者（C-03·`slices: []`）；资产库另有一屏（`assets` 片）不进这一片；
 *        写回（改一份 md／删一份 md）不在本文件里，见 §九 的写回口径；
 *        这四类里现在只开着世界观一类（`libraryOpenKinds`·§5 第 11 条：规则库／标准库整类停用）。 */
import { z } from 'zod';
import { contentHashSchema } from './ids';

/** 文库覆盖的 md 种类＝登记里除 `asset`／`foreshadow` 之外的 md 载体（那两类各有自己的屏与切片）。 */
export const libraryKinds = ['worldview', 'rules', 'ruleIndex', 'standard'] as const;
export type LibraryKind = (typeof libraryKinds)[number];

/** 种类守卫（筛选参数先过这一关）。 */
export function isLibraryKind(raw: unknown): raw is LibraryKind {
    return typeof raw === 'string' && (libraryKinds as readonly string[]).includes(raw);
}

/** 文库读链现在**开着**的种类＝那道屏蔽闸的开关（§5 第 11 条·负责人 2026-11-26 定）：
 *  规则库（`rules`／`ruleIndex`）与写作标准库（`standard`）整类停用——数据件暂时为空、页面不渲染（顶栏那两屏摘掉）、
 *  相关代码屏蔽、AI 创作会话不读任何规则库内容；这一类现阶段不维护。
 *  要恢复走「先补数据再放开」：把停用的种类加回这一行，扫盘、单文读、md 写回与删除四个口跟着一起放开，
 *  别处不再各写一份名单。`libraryKinds`（数据形状）不改：登记行与件里仍认得这四类，只是读链不开。 */
export const libraryOpenKinds = ['worldview'] as const;
export type LibraryOpenKind = (typeof libraryOpenKinds)[number];

/** 这一类现在开不开放在文库读链里（闸门谓词·扫盘与写回白名单共用）。 */
export function isLibraryKindOpen(kind: LibraryKind): boolean {
    return (libraryOpenKinds as readonly string[]).includes(kind);
}

/** 筛选参数的收窄谓词（只认开着的那几类·停用的种类进不了契约）。 */
export function isOpenLibraryKind(raw: unknown): raw is LibraryOpenKind {
    return typeof raw === 'string' && (libraryOpenKinds as readonly string[]).includes(raw);
}

/** 一份 md 里的一个标题行（旧 `platform_data.py:948 md_headings()` 同形：`title`＝行原文（带 `#`）·截到 120 字）。 */
export const libraryHeadSchema = z.object({
    /** 文件里的行号（1 起）＝点一行开抽屉时落在哪一节、也＝「就地改这一节」与删那一节的入参。 */
    line: z.number().int().positive(),
    title: z.string(),
});
export type LibraryHead = z.infer<typeof libraryHeadSchema>;

/** 每份取多少标题行＝旧 `library()` 里三个入口的上限（规则索引跟规则本体同屏·同一上限）。
 *  只在服务端这一处用（界面不再自己切）。 */
export const libraryHeadCapByKind: Record<LibraryKind, number> = {
    worldview: 60,
    rules: 12,
    ruleIndex: 12,
    standard: 6,
};

/** 清单行：只给索引（标题行与字数点开才读·§十七 5 索引与正文分离）。 */
export const libraryRowSchema = z.object({
    /** 项目内相对路径（posix 写法·也是单文读取的入参）。 */
    path: z.string().min(1),
    kind: z.enum(libraryKinds),
    /** 文件名（不带目录）。 */
    name: z.string().min(1),
    /** 标题行（带行号·上限按种类：世界观 60／规则本体与规则索引 12／标准库 6）。 */
    heads: z.array(libraryHeadSchema),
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
    kind: z.enum(libraryOpenKinds).optional(),
    /** 按名称与标题筛（服务端筛·旧基线同口径）。 */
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
    /** 正文字节数（不含 BOM·与清单行同一把尺）。 */
    size: z.number().int().nonnegative(),
    /** 件首有没有 BOM（本书 md 载体有的带·落盘要原样留着）。 */
    bom: z.boolean(),
    /** JSON 载体（StoryGraph 契约形状的世界观）给整份档；md 载体＝null。
     *  界面据此选渲染器：有 `doc` 走 `renderFactDoc`（逐条可改），没有走 `renderMarkdown`。 */
    doc: z.looseObject({}).nullable().default(null),
    rev: contentHashSchema,
});
export type LibraryFileView = z.infer<typeof libraryFileViewSchema>;

export const libraryFileRequestSchema = z.object({ path: z.string().min(1) });
export type LibraryFileRequest = z.infer<typeof libraryFileRequestSchema>;
