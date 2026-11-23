/** 投递现场日志（`可视化/事件/投递.jsonl`）＝插件每一笔「交给会话」的尝试落一行（旧基线 `viz_server.py:506 _post_api_delivlog` 同口径）。
 *  使用时机：会话侧插件投递批注块／收到回件时上报一笔；插件不直发平台（判 3 的同源守卫会拒），由页面同源代发。
 *  限制：追加型·不读回（读它靠人）；`kind`／`askId`／`sid` 至少要有一样——这一行要能指回那一笔投递，
 *        跨字段条件在处理器里校（§8.3：形状 schema 不内嵌 custom）；文本字段截 300 字（旧基线同口径）。
 *        锁＝这份日志最后一行的指纹（追加型·调用方不带 `rev`＝不校·与 `guardRev` 同一口径）。 */
import { z } from 'zod';

/** 一行投递记录：`kind`＝`ask`（交给会话）／`ask-refused`（点名会话查不到）／`reply`（收到回件）／`replyend`（那一轮结束）。 */
export const delivLogRequestSchema = z.object({
    kind: z.string().default(''),
    /** 页面那张卡的号：回执按这个号落定，不猜最近一条。 */
    askId: z.string().default(''),
    sid: z.string().default(''),
    ok: z.boolean().optional(),
    via: z.string().default(''),
    reason: z.string().default(''),
    words: z.number().int().optional(),
    got: z.number().int().optional(),
    note: z.string().default(''),
    /** 判 2：追加型的锁＝这份日志现末行的指纹（不填＝不带锁·现场日志不拦追加）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type DelivLogRequest = z.infer<typeof delivLogRequestSchema>;

export const delivLogResultSchema = z.object({
    ok: z.literal(true),
    /** 落盘的那一份（相对项目根）。 */
    file: z.string(),
    /** 这一行落进去之后这份日志的新末行指纹（下一笔想带锁就带它）。 */
    rev: z.string(),
    forced: z.boolean(),
});
export type DelivLogResult = z.infer<typeof delivLogResultSchema>;
