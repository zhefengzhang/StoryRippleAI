/** 书目段（`cur`＋每一本）＝多书期的书与当前书指针。
 *  落点（负责人 2026-11-28 定）：**并入 `平台登记.json`**（旧件 `可视化/数据/书目.json` 退役归档）——它和登记件都是
 *  「平台上有哪些书、各在哪、在写哪一本」的平台侧项目记录，两份定义重合，合成一份；`书目.json` 这个名字不再指一份独立件。
 *  使用时机：书库面列书、切书（`POST /api/book`·只页面同源）；句柄按 `cur` 那一本的 `dir` 解析各书章级数据件（P6）。
 *  限制：单书期一条（id＝main·dir＝`.`）；`meta` 字段原样保留（含建书卡片上选的全书篇幅／单章篇幅／叙事节奏三档·作者 2026-12-03 提）；
 *        创作模式与对标书籍每本书一份（负责人 2026-11-26 改口径：不落登记件顶层·随书目那一行走）。
 *  创作模式与对标书的 schema 定在这一份里（`project.ts` 反过来从这里拿行形状·不成环）。 */
import { z } from 'zod';

/** 创作模式＝这本书怎么创作（负责人 2026-11-28 定：值直接用中文字符串存（书目行与书级 `项目.json` 同一把尺）·并新增穿越／重生两档）。
 *  旧英文值（`original`/`derivative`）只作输入兼容：启动迁移把书目段改写中文，书级自述件在补齐处顺手改写；
 *  二创必填对标书·穿越/重生不强制（建书卡片那一行的判法）。 */
export const creationModeSchema = z.enum(['原创', '二创', '穿越', '重生']);
export type CreationMode = z.infer<typeof creationModeSchema>;

/** 输入层写法类型（中文真源＋旧英文兼容）。 */
export type CreationModeInput = z.infer<typeof creationModeInputSchema>;

/** 旧英文写法（只读兼容）。 */
export const creationModeLegacySchema = z.enum(['original', 'derivative']);

/** 输入层写法：中文（真源）或旧英文（迁移前留下的件）都收。 */
export const creationModeInputSchema = z.union([creationModeSchema, creationModeLegacySchema]);

/** 旧英文值 → 中文（认不出的退「原创」）：启动迁移与读侧显示都用这一处。 */
export function normalizeCreationMode(raw: unknown): CreationMode {
    if (raw === '原创' || raw === '二创' || raw === '穿越' || raw === '重生') {
        return raw;
    }
    if (raw === 'derivative') {
        return '二创';
    }
    return '原创';
}

/** 一条随书参考书（负责人 2026-11-28 定：不只一本对标——还可选多本其他书当写作辅助材料）。
 *  `role`：`对标`＝二创指着的那本原著（二创必填那一条）；`辅助`＝写作辅助材料（可多本·不强制）。
 *  建书时选来的文件都复制进 `<书目录>/对标书/`，行里记**相对书目录**的路径（不再存本机源路径·创作侧在书目录里直接读得到）；
 *  旧行没 `role`＝按对标读（读侧 `role ?? '对标'`）。 */
export const benchmarkBookSchema = z.object({
    title: z.string().min(1),
    path: z.string().default(''),
    role: z.enum(['对标', '辅助']).default('对标'),
});
export type BenchmarkBook = z.infer<typeof benchmarkBookSchema>;

export const bookMetaSchema = z.looseObject({});

export const bookRowSchema = z.looseObject({
    id: z.string().min(1),
    title: z.string().default(''),
    dir: z.string().default('.'),
    meta: bookMetaSchema.nullable().default({}),
    /** 这一本的创作模式（原创／二创／穿越／重生·中文存·负责人 2026-11-28 定）·建书卡片上选。 */
    creationMode: creationModeInputSchema.default('原创'),
    /** 这一本的对标书籍（书名＋本机那份书档）·同样随建书那一笔落在书目里。 */
    benchmarks: z.array(benchmarkBookSchema).default([]),
});
export type BookRow = z.infer<typeof bookRowSchema>;

export const booksFileSchema = z.looseObject({
    cur: z.string().default('main'),
    books: z.array(bookRowSchema).default([]),
});
export type BooksFile = z.infer<typeof booksFileSchema>;

/** 书目面的一行＝登记里的书 ＋ 盘上章数（`*剧情.json` 扫盘现算·不落第二份计数）＋ 当前书标记。 */
export const bookRowViewSchema = z.object({
    id: z.string(),
    title: z.string(),
    dir: z.string(),
    chapters: z.number().int().nonnegative(),
    cur: z.boolean(),
    meta: z.record(z.string(), z.unknown()).nullable(),
});
export type BookRowView = z.infer<typeof bookRowViewSchema>;

/** 切片 `books` 的投影形状（带当前书标记与登记件路径）。 */
export const booksSliceSchema = z.object({
    cur: z.string(),
    /** 书目登记件在项目里的路径（界面要说「这一份在哪」）。 */
    file: z.string(),
    rows: z.array(bookRowViewSchema),
    /** 登记件现值指纹（写回时要带回去·判 2）。 */
    rev: z.string(),
});
export type BooksSlice = z.infer<typeof booksSliceSchema>;

/** 建书／切书／删书请求（旧基线 `POST /api/studio/book` 同口径：只页面同源·
 *  `create` 照旧排首章五件；`switch` 在新平台接了真切书（P6）：把 `cur` 指过去＋句柄按那一本的 `dir` 解析章级件；
 *  `delete` ＝从登记里摘掉这一本＋整本目录归档进备份目录（不销毁·可撤销）；
 *  `pick` ＝弹系统文件夹选择窗（§4 Q(a)·2026-11-26 判：建书要能指定建在本机哪个目录·可以选到工作区之外）。 */
export const bookWriteRequestSchema = z.object({
    op: z.enum(['create', 'switch', 'delete', 'pick']),
    title: z.string().default(''),
    /** 切书或删书的目标书 id（旧基线 `switchBook()` 带的那一个）。 */
    id: z.string().default(''),
    meta: z.record(z.string(), z.unknown()).optional(),
    /** 判 2：建书是往书目登记里追加·锁＝这份登记件的现值指纹（从 `GET /api/books` 的 `rev` 带回来）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
    /** 建书时指定的目录：项目内相对路径，或系统文件夹窗口选来的绝对路径（工作区之外也行·§4 Q(a)·2026-11-26 判）。空＝沿用书名生成。 */
    dir: z.string().default(''),
    /** `op: 'pick'` 那笔：要弹**文件夹**窗还是**文件**窗（选对标书档用后者·负责人 2026-11-26 定）。 */
    pickKind: z.enum(['folder', 'file']).default('folder'),
    /** 建书卡片上选的创作模式（原创／二创／穿越／重生·中文存·负责人 2026-11-28 定）·随这一笔落进书目里新建的那一行。 */
    creationMode: creationModeInputSchema.default('原创'),
    /** 建书卡片上选的对标书籍（书名＋本机文件路径）·同样落进那一行。 */
    benchmarks: z.array(benchmarkBookSchema).default([]),
});
export type BookWriteRequest = z.infer<typeof bookWriteRequestSchema>;

/** 建书结果：新建的书与落下的章件清单（备份与尝试次数同其余写回口）。
 *  切书那一笔：`switched`＝切到的书名（旧基线 `j.switched` 同位）·`created`／`seeded` 为空（没建新东西）·`dir`＝那一本的目录。
 *  删书那一笔：`removed`＝删掉的书名·`archive`＝整本目录归档到哪（可撤销的落点）。 */
export const bookWriteResultSchema = z.object({
    ok: z.literal(true),
    created: z.string(),
    /** 切到的书名（切书才填·旧 `j.switched` 同位）。 */
    switched: z.string().default(''),
    /** 删掉的书名（删书才填）。 */
    removed: z.string().default(''),
    /** 删书时整本目录归档到的相对路径（`tmp/备份/删除/<书目录>`）。 */
    archive: z.string().default(''),
    id: z.string(),
    dir: z.string(),
    firstChapter: z.string(),
    seeded: z.array(z.string()),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
    /** `op:'pick'` 那笔：选中的绝对路径（没选＝空串）。 */
    picked: z.string().default(''),
    /** `op:'pick'` 那笔：选中的路径折成项目内相对路径（选在工作区之外＝空串·登记里存绝对路径）。 */
    pickedRel: z.string().default(''),
    /** `op:'pick'` 那笔：弹窗没弹起来／出错时的原因（空串＝没出错）。 */
    pickError: z.string().default(''),
});
export type BookWriteResult = z.infer<typeof bookWriteResultSchema>;

/** 建一章（页面点「＋ 新章」直接走常见新章流程·负责人 2026-11-26 定：不再走会话请求队列）：
 *  章名自动排下一个号（从盘上的 `第N章` 数·不默认造序章）·落盘与建书首章同一把尺（五件）。
 *  判 1：带 `rev`／`force`——这一笔的锁＝书目登记的现值指纹（防两次点击之间换了当前书·章落到另一本去）；
 *  页面不传（空串）＝不校这一道，撞名由端口按盘上现名数号拦住。 */
export const chapterCreateRequestSchema = z.object({
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ChapterCreateRequest = z.infer<typeof chapterCreateRequestSchema>;

/** 建章结果：新建的章名与落下的章级件清单。 */
export const chapterCreateResultSchema = z.object({
    ok: z.literal(true),
    chapter: z.string(),
    seeded: z.array(z.string()),
    forced: z.boolean().default(false),
});
export type ChapterCreateResult = z.infer<typeof chapterCreateResultSchema>;
