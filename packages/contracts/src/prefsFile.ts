/** 偏好档（`章节创作偏好.json`）＝负责人的口味与判定（只写他说的·推断的标「推断·待实」）。
 *  使用时机：偏好面读与写回（只页面同源）；创作会话按 §0.2 当轮沉淀。
 *  限制：结构只到「节＋块」两层，块内文本原样保留（这是规范文档载体·不是结构化到 AST）。 */
import { z } from 'zod';

export const prefBlockSchema = z.looseObject({
    kind: z.string().default(''),
    text: z.string().default(''),
});
export type PrefBlock = z.infer<typeof prefBlockSchema>;

export const prefSectionSchema = z.looseObject({
    title: z.string().min(1),
    blocks: z.array(prefBlockSchema).default([]),
});
export type PrefSection = z.infer<typeof prefSectionSchema>;

export const prefsFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    file: z.string().default(''),
    role: z.string().default(''),
    owner: z.string().default(''),
    sections: z.array(prefSectionSchema).default([]),
});
export type PrefsFile = z.infer<typeof prefsFileSchema>;
