/** 会话分区件（`可视化/数据/会话分区.json`）＝宿主会话清单＋平台绑定＋分工标签（§0.8 归属表）。
 *  使用时机：插件上报全部未归档的会话（跳工作区·每条带自己的归属 `ws`／`wsPath`·upsert）；页面写绑定与分工标签；批注按 `sid` 分区。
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
    /** 这一笔属于哪个工作区（名与根路径·§4 L 跳工作区绑定·空＝未分组）。 */
    ws: z.string().default(''),
    wsPath: z.string().default(''),
});
export type SessionRow = z.infer<typeof sessionRowSchema>;

export const archivedSessionSchema = z.looseObject({
    sid: z.string().min(1),
    title: z.string().default(''),
});
export type ArchivedSession = z.infer<typeof archivedSessionSchema>;

/** 一个工作区条目（§4 L：面板先挑区、再只拉那一区的会话——区名单由插件上报，不靠会话行反推）。
 *  `count` ＝插件这会儿在该区看到多少条可绑会话（认不出＝0）。 */
export const sessionWorkspaceRowSchema = z.object({
    ws: z.string().min(1),
    wsPath: z.string().default(''),
    count: z.number().int().nonnegative().default(0),
});
export type SessionWorkspaceRow = z.infer<typeof sessionWorkspaceRowSchema>;

export const sessionPartitionFileSchema = z.looseObject({
    schema: z.string().default(''),
    bound: z.string().default(''),
    sessions: z.array(sessionRowSchema).default([]),
    archived: z.array(archivedSessionSchema).default([]),
    /** 宿主那边有哪些工作区（面板的选择器读这一份·与会话行带来的归属对得上）。 */
    workspaces: z.array(sessionWorkspaceRowSchema).default([]),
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
    /** 这一笔属于哪个工作区（§4 L：跳工作区都能绑·空＝未分组）。 */
    ws: z.string().default(''),
    wsPath: z.string().default(''),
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
    /** 工作区名单（选择器读这一份；没上报过就为空数组）。 */
    workspaces: z.array(sessionWorkspaceRowSchema).default([]),
    /** 这份分区件的现值指纹（写回时要带回去·判 2）。 */
    rev: z.string(),
});
export type SessionsSlice = z.infer<typeof sessionsSliceSchema>;

/** 绑定／解绑请求（只页面与插件写·空 `sid`＝解绑·旧基线 `_post_api_sessions_bind` 同口径）。 */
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

/** 插件上报的一行宿主会话（旧基线 `/api/sessions` 上报体的字段口径）。 */
export const sessionReportRowSchema = z.object({
    sid: z.string().min(1),
    title: z.string().default(''),
    cwd: z.string().default(''),
    updatedAt: z.string().default(''),
    running: z.boolean().default(false),
    /** 上报侧带上的归属（宿主会话表里查出来的·认不出＝空串）。 */
    ws: z.string().default(''),
    wsPath: z.string().default(''),
});
export type SessionReportRow = z.infer<typeof sessionReportRowSchema>;

/** 宿主会话目录上报（只页面与插件写·AI 会话不得写·旧基线 `_post_api_sessions` 同口径）。
 *  限制：`scope` 决定这一笔动到哪一圈：`all`＝整份清单（挂载那一笔）、`ws`＝只换 `ws` 那一区的会话（其余区的行照旧留）、
 *        `wsOnly`＝只登记区名单（面板上那枚「获取工作区」）；
 *        `replace` ＝本次上报是这一圈的完整清单（不在清单里的会话摘掉·带分工标签 `role` 的与当前绑定的照旧留）；
 *        归档名单整份替换（上限 4000·旧基线同尺）；`ws` 给新会话打上工作区名。
 *        锁＝这份分区件的现值指纹（`GET /api/sessions` 切片上的 `rev`·判 2）。 */
export const sessionReportRequestSchema = z.object({
    sessions: z.array(sessionReportRowSchema).default([]),
    archived: z.array(archivedSessionSchema).default([]),
    workspaces: z.array(sessionWorkspaceRowSchema).default([]),
    scope: z.enum(['all', 'ws', 'wsOnly']).default('all'),
    replace: z.boolean().default(false),
    ws: z.string().default(''),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type SessionReportRequest = z.infer<typeof sessionReportRequestSchema>;

export const sessionReportResultSchema = z.object({
    ok: z.literal(true),
    /** 这一笔改到几条（新建＋更新都算·旧基线 `touched` 同口径）。 */
    touched: z.number().int().nonnegative(),
    file: z.string(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
    /** 落盘之后这份件的现值指纹（下一笔上报想带锁就带它）。 */
    rev: z.string(),
});
export type SessionReportResult = z.infer<typeof sessionReportResultSchema>;
