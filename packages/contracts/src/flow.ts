/** 流程件（`章节创作/第N章流程.json`）＝本章九步流程的事务状态（☐／◇／☑）。
 *  使用时机：流程面按 `steps[].tasks[]` 显示与翻状态（只页面同源写回 `/api/flowstep`）。
 *  限制：`chapter` 这一件存的是章号裸值（如 `18`）·章名在 `chapterStem`——数据件原名不动（§7.4）。 */
import { z } from 'zod';

export const stepNames = [
    '剧情设计',
    '剧情审查与修缮',
    '剧情验收',
    '剧情设计复盘',
    '写作规则预匹配',
    '章节写作',
    '章节审查与修缮',
    '章节验收',
    '全章产物入档',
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
    tokenCheck: z.looseObject({}).optional(),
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
