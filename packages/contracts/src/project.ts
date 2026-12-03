/** 平台登记件（`<小说项目根>/平台登记.json`·旧名 `项目.json`·改名见 `runtime/infra/projectHandle.ts`）＝本项目对平台的自述：身份＋数据件登记（§8.5）。
 *  名字分两份（负责人 2026-11-28 补定）：`项目.json` 只指**书**的自述件（`bookProjectFileSchema`），
 *  平台侧这份登记叫 `平台登记.json`——同名两份容易和书籍项目侧歧义。
 *  书级口径（负责人 2026-11-28 定）：每本书另带一份自己的 `项目.json`（`<书目录>/项目.json`）＝
 *  这一本书的自述（身份＋项目描述信息·`bookProjectFileSchema`）；平台按 `书目.json` 的 `cur` 只读目标书籍那一份认身份，
 *  数据件登记仍在根上这一份（平台侧管理·不进书目录·§8.5）；根上那一份是宿主登记＋主书（`dir: '.'`）那一本的。
 *  使用时机：`--project <小说项目根>` → `infra/openProject()` 读这一件并过本文件的 schema → 产出只读句柄；
 *            `runtime/data` 按 `dataFiles[]` 选读器（双载体按分区各一行），写回白名单按同一张表放行。
 *  限制：`root` 不写进登记件（根由 `--project` 给·写了就是第二真相）；缺这一件＝启动报错并给生成命令，不套内置默认。 */
import { z } from 'zod';
import { benchmarkBookSchema, bookRowSchema, creationModeInputSchema } from './booksFile';
import { dataFileKinds } from './slices';

export const projectSchemaVersion = 1;

export const dataFileCarrierSchema = z.enum(['json', 'md']);
export type DataFileCarrier = z.infer<typeof dataFileCarrierSchema>;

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
    /** 书目段（负责人 2026-11-28 定：`书目.json` 与登记件功能定义重合·并入这一份·旧件退役归档）：
     *  `cur`＝在写哪一本·`books`＝每一本（形状同旧书目件·`booksFileSchema`）。
     *  旧件迁移：启动见 `books` 还是字符串（旧指针）＝读那一份量进来、改写本件、旧件归档（`runtime/infra/projectHandle.ts`）。 */
    cur: z.string().default(''),
    books: z.array(bookRowSchema).default([]),
    /** 事件与写回留痕目录（本地诊断件·不进版本库）。 */
    events: z.string().default('可视化/事件'),
    /** 流程模板件＝建书／新章十三歩与事务的兵底来源（当前书没有流程件时按这一份种）。
     *  路径从登记来（§8.5：不在代码里写死）·件不在盘上＝只摆十三歩不带事务。 */
    flowTemplate: z.string().default('可视化/流程模板.json'),
    /** 备份目录＝旧基线 `viz_server.BACKUP_DIR` 同一处（`可视化/` 进版本库·备份不进）。 */
    backup: z.string().default('tmp/备份'),
});
export type ProjectFile = z.infer<typeof projectFileSchema>;

/** 书级登记件（`<书目录>/项目.json`·负责人 2026-11-28 定：每本书一份·平台按书目 `cur` 只读目标书籍那一份）。
 *  这一份＝**这一本书对创作侧的自述**：身份＋项目描述信息（建书卡片上填的那一份·原样）。
 *  口径（负责人 2026-11-28 补定）：平台侧的管理字段不进这一份——数据件登记行（`kind`／`writeApi`／
 *  载体与归属·`一X一档.json` 这类人读名）、书目／会话请求／会话分区这类跨书账、事件／备份／流程模板指针
 *  都归平台（宿主根的 `平台登记.json`）；书目录里只摆创作侧要读的东西。
 *  与根上那份是**两份不同的件**（两个 schema·不共形状）：根那份是登记（平台读），这一份是自述（创作侧读·平台认身份）。 */
export const bookProjectFileSchema = z.object({
    schemaVersion: z.number().int().positive(),
    /** 这一本的书目 id（`b-…`）＝三处同一把尺：书目那一行、书目录名、这一份。 */
    id: z.string().min(1),
    /** 书名。 */
    name: z.string().min(1),
    /** 书级件的标记（与宿主登记件认亲用·不载信息）。 */
    book: z.boolean().default(true),
    /** 项目描述信息（笔名／一句话卖点（限 20 字）／简介／频道／分类／标签／lead／封面配色／全书篇幅／单章篇幅／叙事节奏）
     *  ＝建书卡片上填的·原样保留不解释（篇幅与节奏三档＝作者 2026-12-03 提·创作侧写章节奏按它定）。 */
    meta: z.looseObject({}).default({}),
    /** 创作模式（原创／二创／穿越／重生·**中文字符串存**·负责人 2026-11-28 定；旧英文写法只作读侧兼容·补齐处顺手改写）。 */
    creationMode: creationModeInputSchema.default('原创'),
    /** 对标书籍（书名＋本机那份书档）。 */
    benchmarks: z.array(benchmarkBookSchema).default([]),
    /** 建起来的时刻（本地分钟精度·与书目那一笔的 `at` 同格式）。 */
    createdAt: z.string().default(''),
});
export type BookProjectFile = z.infer<typeof bookProjectFileSchema>;

/** 切片 `project`＝项目身份＋登记摘要（页面顶栏与自检面读）。书目不再在这一片里指路（已并入登记件本体·书库面读 `books` 切片）。 */
export const projectSliceSchema = z.object({
    id: z.string(),
    name: z.string(),
    root: z.string(),
    schemaVersion: z.number().int(),
    dataFiles: z.array(dataFileEntrySchema),
    events: z.string(),
    flowTemplate: z.string(),
    backup: z.string(),
    platformVersion: z.string(),
});
export type ProjectSlice = z.infer<typeof projectSliceSchema>;
