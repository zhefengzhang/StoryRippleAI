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

/** 一个分区上的批注计数（旧基线 `viz_server.py:307 sess_counts` 同口径：总数／未收口／已收口）。 */
export const sessionCountsSchema = z.object({
    total: z.number().int().nonnegative(),
    open: z.number().int().nonnegative(),
    closed: z.number().int().nonnegative(),
});
export type SessionCounts = z.infer<typeof sessionCountsSchema>;

/** 投影给会话分区屏的一行（会话读数＋批注计数·`bound` 标记由界面比对 `sid` 自己判）。 */
export const sessionRowViewSchema = z.object({
    sid: z.string(),
    title: z.string(),
    role: z.string(),
    cwd: z.string(),
    created: z.string(),
    lastSeen: z.string(),
    running: z.boolean(),
    archived: z.boolean(),
    counts: sessionCountsSchema,
});
export type SessionRowView = z.infer<typeof sessionRowViewSchema>;

/** 会话分区切片＝平台绑定＋会话清单（带批注计数）＋「未绑定」那一格。 */
export const sessionsSliceSchema = z.object({
    bound: z.string(),
    /** 绑定会话所在的工作区（旧基线 `ws`：没绑就取清单里第一个有 `cwd` 的）。 */
    ws: z.string(),
    file: z.string(),
    unbound: sessionCountsSchema,
    rows: z.array(sessionRowViewSchema),
    /** 这份分区件的现值指纹（写回时要带回去·判 2）。 */
    rev: z.string(),
});
export type SessionsSlice = z.infer<typeof sessionsSliceSchema>;

/** 绑定／解绑请求（只页面与插件写·空 `sid`＝解绑·旧基线 `_post_api_sessions_bind` 同口径）。
 *  限制：插件上报宿主会话清单那条（旧 `/api/sessions`）要到 P5 插件 TS 化时一并迁。 */
export const sessionBindRequestSchema = z.object({
    sid: z.string().default(''),
    title: z.string().default(''),
    /** 判 2：绑定的锁＝这份会话分区件的现值指纹（从 `GET /api/sessions` 的 `rev` 带回来）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type SessionBindRequest = z.infer<typeof sessionBindRequestSchema>;

export const sessionBindResultSchema = z.object({
    ok: z.literal(true),
    bound: z.string(),
    title: z.string(),
    rel: z.string(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type SessionBindResult = z.infer<typeof sessionBindResultSchema>;
