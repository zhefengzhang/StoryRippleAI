/** 状态件（`章节创作/第N章状态.json`）＝断点令牌＋未闭合事项＋审查与验收读数＋平台告警（§0.8 归属表）。
 *  使用时机：新会话 P0 只读这一件；平台的章列表与「告警」条读 `token`／`alerts`。
 *  限制：汇总数字（拍数／字数／已交付）只写在这一件的 `token` 里，别处一律引用——契约不复制数字。 */
import { z } from 'zod';
import { chapterNameSchema, contentHashSchema } from './ids';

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

/** 机械核对读数一行（旧件里 `mechCheck` 是个形状不定的对象，界面只拿得到「名字＋值」）。
 *  值一律在投影层现格式化成字符串（界面不再猜形状·§十七 3）。 */
export const mechCheckRowSchema = z.object({
    name: z.string(),
    value: z.string(),
});
export type MechCheckRow = z.infer<typeof mechCheckRowSchema>;

/** 状态切片＝状态件的界面读数（汇总数字只引用 `token`·不在别处再算一遍·§0.8）。
 *  `authorFixed`/`lessons` 的新旧混写在这一层归一成字符串行（界面只吃一种形状）。 */
export const stateSliceSchema = z.object({
    chapter: chapterNameSchema,
    statusLine: z.string(),
    token: stateTokenSchema,
    openItems: z.array(stateOpenItemSchema),
    review: z.array(z.string()),
    weakSpots: z.array(z.string()),
    mechCheck: z.array(mechCheckRowSchema),
    authorFixed: z.array(z.string()),
    lessons: z.array(z.string()),
    alerts: z.array(stateAlertSchema),
    updatedAt: z.string(),
    /** 整件指纹（界面显示与补流对账用）。 */
    rev: contentHashSchema,
});
export type StateSlice = z.infer<typeof stateSliceSchema>;
