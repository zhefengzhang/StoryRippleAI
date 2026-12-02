/** 流程件（`章节创作/第N章流程.json`）＝本章十三歩流程的事务状态（☐／◇／☑）。
 *  十三歩（负责人 2026-12 定）：世界观先行→验收→偏好迭代→骨架→选型验收→剧情设计→验收剧情→偏好迭代（骨架与剧情轮）→正文→去 AI 痕迹→验收→偏好迭代→入档回改（含剧情件按正文补锚）。
 *  使用时机：流程面按 `steps[].tasks[]` 显示与翻状态（只页面同源写回 `/api/flowstep`）。
 *  限制：`chapter` 这一件存的是章号裸值（如 `18`）·章名在 `chapterStem`——数据件原名不动（§7.4）。 */
import { z } from 'zod';
import { chapterNameSchema, contentHashSchema } from './ids';

export const stepNames = [
    '创作世界观',
    '负责人验收世界观',
    '修缮迭代章节创作偏好',
    '创作骨架',
    '负责人选择并验收骨架',
    '剧情设计',
    '负责人验收剧情',
    '修缮迭代章节创作偏好',
    '创作正文',
    '去 AI 痕迹与增人工特征',
    '负责人验收正文',
    '修缮迭代章节创作偏好',
    '正文入档并回改设计件',
    '生成章节剧情',
] as const;
export type StepName = (typeof stepNames)[number];

export const flowStateSchema = z.enum(['done', 'partial', 'todo', 'na', 'unknown']);
export type FlowState = z.infer<typeof flowStateSchema>;

export const flowTaskSchema = z.looseObject({
    tid: z.string().min(1),
    title: z.string().default(''),
    state: flowStateSchema,
    owner: z.string().default(''),
    evidence: z.string().default(''),
    updatedAt: z.string().default(''),
});
export type FlowTask = z.infer<typeof flowTaskSchema>;

export const flowStepSchema = z.looseObject({
    id: z.number().int().positive(),
    name: z.string().min(1),
    state: flowStateSchema,
    tasks: z.array(flowTaskSchema).default([]),
});
export type FlowStep = z.infer<typeof flowStepSchema>;

export const archiveEightSchema = z.looseObject({
    id: z.string().min(1),
    title: z.string().default(''),
    state: flowStateSchema,
    evidence: z.string().default(''),
});

export const chapterFlowFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    chapter: z.string().min(1),
    chapterStem: z.string().default(''),
    designState: z.boolean().default(false),
    archived: z.boolean().default(false),
    archiveEvidence: z.string().default(''),
    tokenCheck: z.looseObject({ mismatch: z.array(z.string()).default([]) }).optional(),
    currentStep: z.number().int().nonnegative().default(0),
    steps: z.array(flowStepSchema).default([]),
    archiveEight: z.array(archiveEightSchema).default([]),
    /** 断点指针（旧口径＝状态件里的 `{path,line}`）。 */
    breakpointRef: z
        .looseObject({ path: z.string().min(1), line: z.number().int().optional() })
        .nullable()
        .optional(),
    derived: z.looseObject({ by: z.string().default(''), at: z.string().default('') }).optional(),
    updatedAt: z.string().default(''),
});
export type ChapterFlowFile = z.infer<typeof chapterFlowFileSchema>;

/** 流程事务行（投影）＝事务本体 ＋ `h`＝这一条事务当前的实体指纹（旧基线 `flow()` 同一把尺＝整个事务对象规范化后的 sha1）。
 *  写回时页面把 `h` 原样带回当 `rev`，服务端比现值：不符＝409（不默吞别人的改动）。 */
export const flowTaskViewSchema = flowTaskSchema.extend({
    h: contentHashSchema,
});
export type FlowTaskView = z.infer<typeof flowTaskViewSchema>;

export const flowStepViewSchema = z.looseObject({
    id: z.number().int().positive(),
    name: z.string().min(1),
    state: flowStateSchema,
    tasks: z.array(flowTaskViewSchema).default([]),
});
export type FlowStepView = z.infer<typeof flowStepViewSchema>;

/** 流程切片＝本章十三歩 × 事务行 × 汇总计数（页面不再自己数第二遍）。 */
export const flowSliceSchema = z.object({
    chapter: chapterNameSchema,
    /** 当前走到第几步（0＝未开始）。 */
    currentStep: z.number().int().nonnegative(),
    designState: z.boolean(),
    archived: z.boolean(),
    steps: z.array(flowStepViewSchema),
    /** 待你处理（todo＋partial）·无证据可举证（unknown）·不适用（na）——与旧页面同一口径的计数。 */
    openTasks: z.number().int().nonnegative(),
    unknownTasks: z.number().int().nonnegative(),
    naTasks: z.number().int().nonnegative(),
    /** 落档清单的条数（旧 `.keys` 那一格只数条数·流程窗不摆开它）。 */
    archiveEightCount: z.number().int().nonnegative(),
    /** 断点令牌指向的件（空串＝旧页面写「无状态存档」）。 */
    breakpointPath: z.string(),
    /** 令牌与磁盘对不上的项（旧页面在 `.keys` 里标黄）。 */
    tokenMismatch: z.array(z.string()),
    /** 整件指纹（界面显示与补流对账用）。 */
    rev: contentHashSchema,
});
export type FlowSlice = z.infer<typeof flowSliceSchema>;

/** 翻一条事务状态的入参（只页面同源·`rev`＝页面拿到的实体指纹·`force`＝已提醒过仍要写）。 */
export const flowWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    tid: z.string().min(1),
    state: flowStateSchema,
    /** 只在要改证据时带（与旧基线一致：不带＝不动 `evidence`）。 */
    evidence: z.string().optional(),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type FlowWriteRequest = z.infer<typeof flowWriteRequestSchema>;

/** 写入结果（页面据此就地刷新那一行）。 */
export const flowWriteResultSchema = z.object({
    ok: z.literal(true),
    rel: z.string(),
    chapter: chapterNameSchema,
    tid: z.string(),
    state: flowStateSchema,
    task: flowTaskViewSchema,
    attempts: z.number().int().nonnegative(),
    backupRel: z.string().nullable(),
    /** 带 `force` 强写＝true（留痕里也记一笔）。 */
    forced: z.boolean(),
});
export type FlowWriteResult = z.infer<typeof flowWriteResultSchema>;
