/** 会话请求队列（`可视化/数据/会话请求.json`）＝页面向创作会话投递请求的落盘台账。
 *  使用时机：页面点「交给会话处理」时整份替换写盘（只页面同源·AI 会话不得代写）；重启、清缓存、换 profile 都不丢。
 *  限制：`kind` 限九类（旧 `viz_server.py:63 REQ_KINDS` 同名单＋十一歩新类 `plotgen` 生成章节剧情）；条目上限 12（旧的口径）；
 *        这一件不落正文内容，只落「哪一章／哪一拍／哪一段被交出去了、等什么回件」。
 *  落盘字段与旧 `_post_api_sessreq`（`viz_server.py:1403`）逐字对齐，旧平台的队列可以直接被新平台读走。 */
import { z } from 'zod';
import { contentHashSchema } from './ids';

/** 请求种类＝旧 `REQ_KINDS`（`skel` 骨架候选／`choice` 选型决定／`design` 章设计／
 *  `beat` 拆拍／`para` 正文段／`world` 世界观口径／`asset` 资产候选）＋`plotgen` 章节剧情产出回件（第⑪步：正文验收过关后按成稿反推逐拍定稿）。
 *  `design` 这一类随流程改义：不再指「选型后先做剧情设计」，指按选定骨架修缮逐拍口径的回件（与 `plotgen` 同一条在位判定）。 */
export const sessReqKinds = ['beat', 'para', 'world', 'asset', 'skel', 'choice', 'design', 'plotgen'] as const;
export type SessReqKind = (typeof sessReqKinds)[number];

/** 请求状态＝旧口径四态：`sent` 已送出等回件／`manual` 转人工／`failed` 送出失败／`timeout` 等超时。 */
export const sessReqStates = ['sent', 'manual', 'failed', 'timeout'] as const;
export type SessReqState = (typeof sessReqStates)[number];

export function isSessReqKind(raw: unknown): raw is SessReqKind {
    return typeof raw === 'string' && (sessReqKinds as readonly string[]).includes(raw);
}

/** 件里的一条请求（落盘形状·字段上限照旧 `_post_api_sessreq`）。 */
export const sessReqItemSchema = z.looseObject({
    id: z.string().default(''),
    kind: z.enum(sessReqKinds),
    name: z.string().min(1),
    title: z.string().default(''),
    at: z.number().int().nonnegative().default(0),
    state: z.enum(sessReqStates).default('sent'),
    base: z.number().int().nullable().default(null),
    expect: z.string().default(''),
    expectId: z.string().default(''),
    sid: z.string().default(''),
    /** 这一笔走投递出口时的号（`shell/aiRailAsk` 的 `askId`·回执按它落定）·空串＝这一条没走过投递。 */
    askId: z.string().default(''),
    note: z.string().default(''),
    ask: z.string().default(''),
    reason: z.string().default(''),
    who: z.string().default(''),
});
export type SessReqItem = z.infer<typeof sessReqItemSchema>;

export const sessReqFileSchema = z.looseObject({
    schemaVersion: z.number().int().default(1),
    updatedAt: z.string().default(''),
    items: z.array(sessReqItemSchema).default([]),
});
export type SessReqFile = z.infer<typeof sessReqFileSchema>;

/** 派生态：这条请求等的回件到没到（现算·不落盘·§四 原则 5）。`unknown`＝判不了（没给期望标识或种类不认）。 */
export const sessReqExpectStateSchema = z.enum(['unknown', 'waiting', 'met']);
export type SessReqExpectState = z.infer<typeof sessReqExpectStateSchema>;

/** 界面行＝落盘字段＋派生的回件状态。 */
export const sessReqRowViewSchema = sessReqItemSchema.extend({
    expectState: sessReqExpectStateSchema,
});
export type SessReqRowView = z.infer<typeof sessReqRowViewSchema>;

export const sessReqCountsSchema = z.object({
    total: z.number().int(),
    sent: z.number().int(),
    manual: z.number().int(),
    failed: z.number().int(),
    timeout: z.number().int(),
    met: z.number().int(),
    waiting: z.number().int(),
});
export type SessReqCounts = z.infer<typeof sessReqCountsSchema>;

/** 会话请求切片（投影·不存第二份）。 */
export const sessReqSliceSchema = z.object({
    ok: z.literal(true),
    file: z.string(),
    schemaVersion: z.number().int(),
    updatedAt: z.string(),
    rows: z.array(sessReqRowViewSchema),
    counts: sessReqCountsSchema,
    rev: contentHashSchema,
});
export type SessReqSlice = z.infer<typeof sessReqSliceSchema>;

/** 写回入参＝整份替换（页面是自己那张队列的唯一写入方）。`rev` 是载入时拿到的切片指纹。 */
export const sessReqWriteRequestSchema = z.object({
    // 传输上限 24（拦住手滑贴一大堆）·真口径上限 12 条：超出取前 12 并报 `dropped`（旧 `viz_server.py:1420`）
    items: z.array(z.unknown()).max(24),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type SessReqWriteRequest = z.infer<typeof sessReqWriteRequestSchema>;

export const sessReqWriteResultSchema = z.object({
    ok: z.literal(true),
    file: z.string(),
    items: z.array(sessReqItemSchema),
    dropped: z.number().int(),
    unchanged: z.boolean(),
    forced: z.boolean().default(false),
    attempts: z.number().int(),
    backupRel: z.string().nullable(),
});
export type SessReqWriteResult = z.infer<typeof sessReqWriteResultSchema>;
