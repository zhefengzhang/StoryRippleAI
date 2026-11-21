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

export const stateOpenItemSchema = z.looseObject({
    id: z.string().default(''),
    text: z.string().min(1),
    state: z.string().default(''),
});

export const chapterStateFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    chapter: z.string().min(1),
    statusLine: z.string().default(''),
    token: stateTokenSchema.default({ window: '', updatedAt: '' }),
    openItems: z.array(stateOpenItemSchema).default([]),
    review: z.array(z.looseObject({})).default([]),
    weakSpots: z.array(z.looseObject({})).default([]),
    mechCheck: z.looseObject({}).default({}),
    authorFixed: z.array(z.looseObject({})).default([]),
    lessons: z.array(z.looseObject({})).default([]),
    alerts: z.array(stateAlertSchema).default([]),
    updatedAt: z.string().default(''),
});
export type ChapterStateFile = z.infer<typeof chapterStateFileSchema>;
