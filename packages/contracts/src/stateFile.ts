/** 状态件（`章节创作/第N章状态.json`）＝断点令牌＋未闭合事项＋审查与验收读数＋平台告警（§0.8 归属表）。
 *  使用时机：新会话 P0 只读这一件；平台的章列表与「告警」条读 `token`／`alerts`。
 *  限制：汇总数字（拍数／字数／已交付）只写在这一件的 `token` 里，别处一律引用——契约不复制数字。 */
import { z } from 'zod';

export const stateTokenSchema = z.looseObject({
    beats: z.number().int().nonnegative().optional(),
    delivered: z.number().int().nonnegative().optional(),
    paras: z.number().int().nonnegative().optional(),
    chars: z.number().int().nonnegative().optional(),
    window: z.string().default(''),
    updatedAt: z.string().default(''),
});
export type StateToken = z.infer<typeof stateTokenSchema>;

export const stateAlertSchema = z.looseObject({
    kind: z.string().default(''),
    level: z.enum(['warn', 'error']).default('warn'),
    msg: z.string().min(1),
    at: z.string().default(''),
});
export type StateAlert = z.infer<typeof stateAlertSchema>;

/** 未闭合事项（旧件写法：`{item,status,where}`·状态带 ☑／☐ 标记）。 */
export const stateOpenItemSchema = z.looseObject({
    item: z.string().min(1),
    status: z.string().default(''),
    where: z.string().default(''),
});

/** 审查与验收／已知短板：旧件里就是一段话一条（字符串行）。 */
export const stateLineSchema = z.string();

/** 作者侧定值与本章经验：新旧写法混用（字符串行或条目对象）。 */
export const stateMixedLineSchema = z.union([z.string(), z.looseObject({})]);

export const chapterStateFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    chapter: z.string().min(1),
    statusLine: z.string().default(''),
    token: stateTokenSchema.default({ window: '', updatedAt: '' }),
    openItems: z.array(stateOpenItemSchema).default([]),
    review: z.array(stateLineSchema).default([]),
    weakSpots: z.array(stateLineSchema).default([]),
    mechCheck: z.looseObject({}).default({}),
    authorFixed: z.array(stateMixedLineSchema).default([]),
    lessons: z.array(stateMixedLineSchema).default([]),
    alerts: z.array(stateAlertSchema).default([]),
    updatedAt: z.string().default(''),
});
export type ChapterStateFile = z.infer<typeof chapterStateFileSchema>;
