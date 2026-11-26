/** 生成名单：`schemas/` 里人类可读对照的唯一来源＝这张表＋`API_CONTRACT` 的 req/res（§三 3·不手写第二份文档）。
 *  使用时机：`npm run ci:schemas`（对平）／`npm run schemas`（重生成）；改名＝改这里的行，磁盘上的对照件跟着变。
 *  限制：只登记「形状」——品牌类型走出口函数颁发，所以这里出现的是裸形状（§8.3）；
 *        形状里不得内嵌 transform／custom／date，否则 `z.toJSONSchema()` 抛「不可表示类型」；
 *        人类可读名是数据不是标识符，所以写成行的 `name` 字段，不写成对象键（命名闸门只管标识符）。 */
import { z } from 'zod';
import { contractRowViewSchema, contractTableSliceSchema } from './apiViews';
import { assetCardViewSchema, assetIndexRowSchema, assetListSliceSchema } from './assetFile';
import { assetDocSchema } from './assetJson';
import { booksFileSchema, booksSliceSchema, bookRowViewSchema } from './booksFile';
import {
    chapterFilesSchema,
    chapterStatusRowSchema,
    chapterStatusSliceSchema,
    chapterStatusTotalsSchema,
} from './chapterStatus';
import { chapterDesignFileSchema, beatRowViewSchema, beatsSliceSchema } from './design';
import { changeEventSchema, changeFeedSchema } from './events';
import { chapterFlowFileSchema, flowSliceSchema, flowStepViewSchema, flowTaskViewSchema } from './flow';
import { chapterForeshadowFileSchema, foreshadowRowViewSchema } from './foreshadowFile';
import { libraryCountRowSchema, libraryFileViewSchema, libraryRowSchema, librarySliceSchema } from './libraryFile';
import { libraryDocSchema } from './libraryJson';
import { chapterNotesFileSchema, noteRowViewSchema, notesSliceSchema } from './notes';
import type { DataFileKind } from './slices';
import { prefsFileSchema, prefsSliceSchema } from './prefsFile';
import { projectFileSchema, projectSliceSchema, bookProjectFileSchema } from './project';
import { chapterProseFileSchema, proseRowViewSchema, proseSliceSchema } from './prose';
import {
    chapterReviewFileSchema,
    checkCountsSchema,
    checkRowViewSchema,
    checkSliceSchema,
    checkSourceRowSchema,
    reviewEntrySchema,
    reviewResolutionSchema,
} from './review';
import { chapterSkeletonFileSchema, skeletonOptionViewSchema, skeletonSliceSchema } from './skeletonFile';
import { sessReqCountsSchema, sessReqFileSchema, sessReqRowViewSchema, sessReqSliceSchema } from './sessreqFile';
import { skillRowSchema, skillsSliceSchema } from './skills';
import { sessionPartitionFileSchema, sessionRowViewSchema, sessionsSliceSchema } from './sessionsFile';
import { chapterStateFileSchema, stateSliceSchema } from './stateFile';
import { chapterDocSchema, factDocSchema } from './storyGraph';

/** 名单的一行：分组（决定 `schemas/` 里的目录前缀）＋人类可读名＋形状。 */
export interface SchemaCatalogRow {
    readonly group: '数据件' | '投影' | '事件';
    readonly name: string;
    readonly schema: z.ZodType;
}

export const schemaCatalog: readonly SchemaCatalogRow[] = [
    { group: '数据件', name: '平台登记', schema: projectFileSchema },
    { group: '数据件', name: '书级自述', schema: bookProjectFileSchema },
    { group: '数据件', name: '第N章骨架', schema: chapterSkeletonFileSchema },
    { group: '数据件', name: '第N章剧情', schema: chapterDesignFileSchema },
    { group: '数据件', name: '第N章正文', schema: chapterProseFileSchema },
    { group: '数据件', name: '第N章流程', schema: chapterFlowFileSchema },
    { group: '数据件', name: '第N章状态', schema: chapterStateFileSchema },
    { group: '数据件', name: '第N章批注', schema: chapterNotesFileSchema },
    { group: '数据件', name: '第N章验收', schema: chapterReviewFileSchema },
    { group: '数据件', name: '第N章伏笔', schema: chapterForeshadowFileSchema },
    { group: '数据件', name: '验收条目', schema: reviewEntrySchema },
    { group: '数据件', name: '书目', schema: booksFileSchema },
    { group: '数据件', name: '偏好', schema: prefsFileSchema },
    { group: '投影', name: '偏好切片', schema: prefsSliceSchema },
    { group: '数据件', name: '会话分区', schema: sessionPartitionFileSchema },
    { group: '数据件', name: '会话请求', schema: sessReqFileSchema },
    { group: '数据件', name: '创作事实档', schema: assetDocSchema },
    { group: '数据件', name: '事实档', schema: factDocSchema },
    { group: '数据件', name: '章节件', schema: chapterDocSchema },
    { group: '数据件', name: '文库档', schema: libraryDocSchema },
    { group: '投影', name: '会话请求行', schema: sessReqRowViewSchema },
    { group: '投影', name: '会话请求计数', schema: sessReqCountsSchema },
    { group: '投影', name: '会话请求切片', schema: sessReqSliceSchema },
    { group: '投影', name: '正文行', schema: proseRowViewSchema },
    { group: '投影', name: '正文切片', schema: proseSliceSchema },
    { group: '投影', name: '拍行', schema: beatRowViewSchema },
    { group: '投影', name: '拍切片', schema: beatsSliceSchema },
    { group: '投影', name: '批注行', schema: noteRowViewSchema },
    { group: '投影', name: '批注切片', schema: notesSliceSchema },
    { group: '投影', name: '状态切片', schema: stateSliceSchema },
    { group: '投影', name: '契约行', schema: contractRowViewSchema },
    { group: '投影', name: '契约表', schema: contractTableSliceSchema },
    { group: '投影', name: '流程切片', schema: flowSliceSchema },
    { group: '投影', name: '流程步', schema: flowStepViewSchema },
    { group: '投影', name: '流程事务行', schema: flowTaskViewSchema },
    { group: '投影', name: '台账行', schema: checkRowViewSchema },
    { group: '投影', name: '台账计数', schema: checkCountsSchema },
    { group: '投影', name: '台账来源分布', schema: checkSourceRowSchema },
    { group: '投影', name: '验收台账切片', schema: checkSliceSchema },
    { group: '投影', name: '章况行', schema: chapterStatusRowSchema },
    { group: '投影', name: '章况六件在位', schema: chapterFilesSchema },
    { group: '投影', name: '章况总计', schema: chapterStatusTotalsSchema },
    { group: '投影', name: '章况切片', schema: chapterStatusSliceSchema },
    { group: '投影', name: '复核态解析', schema: reviewResolutionSchema },
    { group: '投影', name: '资产索引行', schema: assetIndexRowSchema },
    { group: '投影', name: '资产列表切片', schema: assetListSliceSchema },
    { group: '投影', name: '资产卡', schema: assetCardViewSchema },
    { group: '投影', name: '文库行', schema: libraryRowSchema },
    { group: '投影', name: '文库计数', schema: libraryCountRowSchema },
    { group: '投影', name: '文库切片', schema: librarySliceSchema },
    { group: '投影', name: '文库单文', schema: libraryFileViewSchema },
    { group: '投影', name: '伏笔行', schema: foreshadowRowViewSchema },
    { group: '投影', name: '书目切片', schema: booksSliceSchema },
    { group: '投影', name: '书目行', schema: bookRowViewSchema },
    { group: '投影', name: '项目切片', schema: projectSliceSchema },
    { group: '投影', name: '技能行', schema: skillRowSchema },
    { group: '投影', name: '技能切片', schema: skillsSliceSchema },
    { group: '投影', name: '骨架切片', schema: skeletonSliceSchema },
    { group: '投影', name: '骨架候选行', schema: skeletonOptionViewSchema },
    { group: '投影', name: '会话行', schema: sessionRowViewSchema },
    { group: '投影', name: '会话分区切片', schema: sessionsSliceSchema },
    { group: '事件', name: '变更', schema: changeEventSchema },
    { group: '事件', name: '补流', schema: changeFeedSchema },
];

/** 数据件种类 → 读器：登记里 `carrier: json` 的那几类在这里对上自己的 schema；
 *  没进来的种类（资产库里仍是 md 载体的那部分／文库四类里还没转 JSON 的那几份）走 md 载体＝只读文本，不校形状。
 *  `asset` 与文库四类（`worldview`／`rules`／`ruleIndex`／`standard`）都是双载体那几格：
 *  `平台登记.json` 里既有 md 行（读链照旧认它）也有 json 行（已转成 JSON 的那几份过 `assetDocSchema`／`libraryDocSchema`）。
 *  `asset` 认两样形状：旧五库形状（`assetDocSchema`）与新写的 v2 事实档（`factDocSchema`·`docType:'fact'`）——
 *  五库的 json 逐步都转成后者（建书落的模板件就是 v2 形状·按条改走 `POST /api/factdoc`）。 */
export const dataFileSchemas = {
    skeleton: chapterSkeletonFileSchema,
    design: chapterDesignFileSchema,
    body: chapterProseFileSchema,
    flow: chapterFlowFileSchema,
    state: chapterStateFileSchema,
    note: chapterNotesFileSchema,
    review: chapterReviewFileSchema,
    foreshadow: chapterForeshadowFileSchema,
    books: booksFileSchema,
    prefs: prefsFileSchema,
    sessreq: sessReqFileSchema,
    noteSession: sessionPartitionFileSchema,
    asset: z.union([assetDocSchema, factDocSchema]),
    worldview: libraryDocSchema,
    rules: libraryDocSchema,
    ruleIndex: libraryDocSchema,
    standard: libraryDocSchema,
} as const;

export type JsonDataFileKind = keyof typeof dataFileSchemas;

/** 这一类数据件本期有没有 JSON 契约（谓词版·给字面量 kind 用）。 */
export function isJsonDataFileKind(kind: DataFileKind): kind is JsonDataFileKind {
    return Object.prototype.hasOwnProperty.call(dataFileSchemas, kind);
}

/** 非收窄版守门（已按 `JsonDataFileKind` 类型化的调用方用这个·不靠谓词窄化）。 */
export function hasDataFileSchema(kind: DataFileKind): boolean {
    return Object.prototype.hasOwnProperty.call(dataFileSchemas, kind);
}

/** 按种类取形状 schema（生成与校验共用一份·不在调用方引 zod）。 */
export function schemaOfDataFile<K extends JsonDataFileKind>(kind: K): (typeof dataFileSchemas)[K] {
    return dataFileSchemas[kind];
}

/** 生成对照件用：把一个形状转成 JSON Schema（`z.toJSONSchema` 只在 contracts 内调·zod 版本单一来源）。 */
export function schemaToJsonSchema(schema: z.ZodType): unknown {
    return z.toJSONSchema(schema, { target: 'draft-2020-12' });
}

/** 数据件的类型化读数（读侧只靠这个拿类型·不在调用方引 zod）。 */
export type DataFileValue<K extends JsonDataFileKind> = z.infer<(typeof dataFileSchemas)[K]>;
