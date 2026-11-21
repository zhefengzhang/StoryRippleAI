/** 会话请求队列（`可视化/数据/会话请求.json`）＝页面向会话投递请求的落盘痕迹。
 *  使用时机：页面点「交给会话处理」时整份替换写盘（只页面同源）；读侧在章列表的 `sessReqs`。
 *  限制：`kind` 限七类；这一件不落正文内容，只落「哪一章／哪一拍／哪一段被交出去了」。 */
import { z } from 'zod';

export const sessReqKindSchema = z.enum(['chap', 'beat', 'para', 'world', 'asset', 'skel', 'choice']);
export type SessReqKind = z.infer<typeof sessReqKindSchema>;

export const sessReqItemSchema = z.looseObject({
    kind: sessReqKindSchema,
    name: z.string().min(1),
    title: z.string().default(''),
    at: z.number().int().nonnegative(),
    state: z.string().default(''),
});
export type SessReqItem = z.infer<typeof sessReqItemSchema>;

export const sessReqFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    updatedAt: z.string().default(''),
    items: z.array(sessReqItemSchema).default([]),
});
export type SessReqFile = z.infer<typeof sessReqFileSchema>;
