/** 偏好档（`章节创作偏好.json`）＝负责人的口味与判定（只写他说的·推断的标「推断·待实」）。
 *  使用时机：偏好面读与写回（只页面同源）；创作会话按 §0.2 当轮沉淀。
 *  限制：结构只到「节＋块」两层，块内文本原样保留（这是规范文档载体·不是结构化到 AST）。 */
import { z } from 'zod';

export const prefBlockSchema = z.looseObject({
    /** 块类型（真件里是 `t`：`text`／`table`／`list`·不认识的值原样留）。
     *  旧基线 `tools/viz_server.py:621 _get_api_prefs` 不读这一项，页面按 `t` 分形态画（`tools/web/45-prefs.js`）。 */
    t: z.string().default(''),
    /** `t: 'text'` 的正文（markdown 风味：`**粗**`、`> 引用`·原样保留）。 */
    text: z.string().default(''),
    /** `t: 'table'` 的表头与行（单元格只校到标量·不猜含义）。 */
    head: z.array(z.unknown()).optional(),
    rows: z.array(z.array(z.unknown())).optional(),
    /** `t: 'list'` 的条目行（旧 `prefsBlockHtml` 逐条画成 `.pftext`）。 */
    items: z.array(z.unknown()).optional(),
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

/** 偏好面的一块（投影后的形态：文字块给 `text`，表格块给 `head`/`rows`，列表块给 `items`，都不认识时给原文）。
 *  `h`＝这一块在件里的原物指纹（写回时逐块带的锁·与写侧现算同一基准）。 */
export const prefBlockViewSchema = z.object({
    kind: z.enum(['text', 'table', 'list', 'other']),
    text: z.string(),
    head: z.array(z.string()),
    rows: z.array(z.array(z.string())),
    items: z.array(z.string()),
    h: z.string(),
});
export type PrefBlockView = z.infer<typeof prefBlockViewSchema>;

/** 偏好面的一节。 */
export const prefSectionViewSchema = z.object({
    title: z.string(),
    blocks: z.array(prefBlockViewSchema),
});
export type PrefSectionView = z.infer<typeof prefSectionViewSchema>;

/** 切片 `prefs` 的投影形状。`raw`＝件里原物的文本（编辑页签改的就是这一份·不是投影）。 */
export const prefsSliceSchema = z.object({
    file: z.string(),
    role: z.string(),
    owner: z.string(),
    schemaVersion: z.number().int().nullable(),
    sections: z.array(prefSectionViewSchema),
    blockCount: z.number().int().nonnegative(),
    raw: z.string(),
    rev: z.string(),
});
export type PrefsSlice = z.infer<typeof prefsSliceSchema>;
