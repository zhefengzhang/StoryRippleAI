/** 项目登记件（`<小说项目根>/项目.json`）＝本项目对平台的自述：身份＋数据件登记（§8.5）。
 *  书级口径（负责人 2026-11-28 定）：每本书另带一份自己的 `项目.json`（`<书目录>/项目.json`·`book: true`）＝
 *  这一本书的自述（身份＋项目描述信息＋数据件登记）；平台按 `书目.json` 的 `cur` 只读目标书籍那一份，
 *  根上那一份是宿主登记＋主书（`dir: '.'`）那一本的。
 *  使用时机：`--project <小说项目根>` → `infra/openProject()` 读这一件并过本文件的 schema → 产出只读句柄；
 *            `runtime/data` 按 `dataFiles[]` 选读器（双载体按分区各一行），写回白名单按同一张表放行。
 *  限制：`root` 不写进登记件（根由 `--project` 给·写了就是第二真相）；缺这一件＝启动报错并给生成命令，不套内置默认。 */
import { z } from 'zod';
import { dataFileKinds } from './slices';

export const projectSchemaVersion = 1;

export const dataFileCarrierSchema = z.enum(['json', 'md']);
export type DataFileCarrier = z.infer<typeof dataFileCarrierSchema>;

/** 创作模式＝这本书是原创还是二创（对标既有作品再创作）·建书卡片上选（负责人 2026-11-26 定：每本书一份·落书目那一行）。 */
export const creationModeSchema = z.enum(['original', 'derivative']);
export type CreationMode = z.infer<typeof creationModeSchema>;

/** 一条对标书籍＝书名＋本机那份书档的路径（用系统文件窗选来·不让人手打）。 */
export const benchmarkBookSchema = z.object({
    title: z.string().min(1),
    path: z.string().default(''),
});
export type BenchmarkBook = z.infer<typeof benchmarkBookSchema>;

/** `file` 里的 `{chapter}` 是章号占位（`{chapter}正文.json`）·不带占位的就是实文件名。 */
export const dataFileEntrySchema = z.object({
    kind: z.enum(dataFileKinds),
    dir: z.string().min(1),
    file: z.string().min(1),
    /** 这一行说的是「一个具名文件」还是「这一棵子树」（B-03）：
     *  `file`＝只认 `dir` 的直接子文件（章件、根上的规则本体这类平铺写法）；
     *  `tree`＝`dir` 子树内同载体的档都算这一类（`资产库/<库>/<区>/<档>.md` 这种多层的真源）。
     *  默认 `file`；只有 `tree` 的登记才会被 watcher 递归监听（不写这一项就会把项目根也递归挂上）。 */
    scope: z.enum(['file', 'tree']).default('file'),
    /** 书级行＝这一行按**当前书目录**解析（负责人 2026-11-27 定：资产库每本书一份·与 世界观／`AGENTS.md` 同一口径）。
     *  机制与 `file` 里的 `{chapter}` 占位同一套：`ProjectHandle.dataDirAbs()` 给这一行的 `dir` 上当前书前缀，
     *  切书／建书时句柄指过去，登记索引与监听跟着走（不重建索引）。默认 `false`＝落项目根（书目、会话分区这类平台内部账）。
     *  加字段不升版：现有登记件一字不用改。 */
    book: z.boolean().default(false),
    carrier: dataFileCarrierSchema,
    /** `归档`＝这一行不在读链里（登记行标归档·文件留盘不删·5d md 退役第一段）。
     *  加值不升版：`真源`／`派生` 的语义不变，现有登记件一字不用改。 */
    role: z.enum(['真源', '派生', '归档']),
    owner: z.string().default(''),
    /** 只对 `scope: 'tree'` 的行有意义：这一棵子树里这些**顶层子目录名**不扫（只比第一层目录名·不做通配）。
     *  读链与闸门同一把尺（`runtime/data/mdIndex.ts` 的 `walk`／`targetsOf` 与 `scripts/audit-data-contract.mts`）。 */
    exclude: z.array(z.string()).default([]),
    /** 平台写回这一件走的端点（没有＝只读）。 */
    writeApi: z.string().optional(),
    note: z.string().optional(),
});
export type DataFileEntry = z.infer<typeof dataFileEntrySchema>;

export const projectFileSchema = z.object({
    schemaVersion: z.number().int().positive(),
    id: z.string().min(1),
    name: z.string().min(1),
    dataFiles: z.array(dataFileEntrySchema).min(1),
    books: z.string().default('可视化/数据/书目.json'),
    /** 事件与写回留痕目录（本地诊断件·不进版本库）。 */
    events: z.string().default('可视化/事件'),
    /** 流程模板件＝建书／新章九步与事务的兵底来源（当前书没有流程件时按这一份种）。
     *  路径从登记来（§8.5：不在代码里写死）·件不在盘上＝只摆九步不带事务。 */
    flowTemplate: z.string().default('可视化/流程模板.json'),
    /** 备份目录＝旧基线 `viz_server.BACKUP_DIR` 同一处（`可视化/` 进版本库·备份不进）。 */
    backup: z.string().default('tmp/备份'),
    /** 书级登记件＝这一份是**某一本书自己**的自述（落在 `<书目录>/项目.json`·负责人 2026-11-28 定：
     *  每本书一份·平台按 `书目.json` 的 `cur` 只读目标书籍这一份）。
     *  行内 `book`／`{chapter}` 的解析尺不变：书级行按那一本的目录·不带标记的平台级账按宿主根。
     *  加字段不升版：根上那份旧件一字不用改（默认 `false`＝宿主／主书登记·今天语义）。 */
    book: z.boolean().default(false),
    /** 这一本的项目描述信息（笔名／简介／频道／分类／标签／一句话卖点／lead／封面）＝建书卡片上填的·随书目那一行同源。
     *  原样保留不解释（与 `bookRowSchema.meta` 同一把尺）。 */
    meta: z.looseObject({}).default({}),
    /** 这一本的创作模式（原创／二创）·与书目那一行同源。 */
    creationMode: creationModeSchema.default('original'),
    /** 这一本的对标书籍·与书目那一行同源。 */
    benchmarks: z.array(benchmarkBookSchema).default([]),
    /** 这一本建起来的时刻（本地分钟精度·与书目那一笔的 `at` 同格式）。 */
    createdAt: z.string().default(''),
});
export type ProjectFile = z.infer<typeof projectFileSchema>;

/** 切片 `project`＝项目身份＋登记摘要（页面顶栏与自检面读）。 */
export const projectSliceSchema = z.object({
    id: z.string(),
    name: z.string(),
    root: z.string(),
    schemaVersion: z.number().int(),
    dataFiles: z.array(dataFileEntrySchema),
    books: z.string(),
    events: z.string(),
    flowTemplate: z.string(),
    backup: z.string(),
    platformVersion: z.string(),
});
export type ProjectSlice = z.infer<typeof projectSliceSchema>;
