/** 会话分区件（`可视化/数据/会话分区.json`）＝宿主会话清单＋平台绑定＋分工标签（§0.8 归属表）。
 *  使用时机：插件上报同一工作区下未归档的会话（upsert）；页面写绑定与分工标签；批注按 `sid` 分区。
 *  限制：真源仍在批注档里的 `sid/stit/srole`——这一件只登记「哪条交给哪个会话处理」与绑定关系。 */
import { z } from 'zod';

export const sessionRowSchema = z.looseObject({
    sid: z.string().min(1),
    title: z.string().default(''),
    created: z.string().default(''),
    cwd: z.string().default(''),
    updatedAt: z.string().default(''),
    lastSeen: z.string().default(''),
    running: z.boolean().default(false),
    role: z.string().default(''),
});
export type SessionRow = z.infer<typeof sessionRowSchema>;

export const archivedSessionSchema = z.looseObject({
    sid: z.string().min(1),
    title: z.string().default(''),
});

export const sessionPartitionFileSchema = z.looseObject({
    schema: z.string().default(''),
    bound: z.string().default(''),
    sessions: z.array(sessionRowSchema).default([]),
    archived: z.array(archivedSessionSchema).default([]),
    updatedAt: z.string().default(''),
});
export type SessionPartitionFile = z.infer<typeof sessionPartitionFileSchema>;
