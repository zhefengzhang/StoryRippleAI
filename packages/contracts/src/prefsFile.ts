/** 偏好档（`章节创作偏好.json`）＝负责人的口味与判定（只写他说的·推断的标「推断·待实」）。
 *  使用时机：偏好面读与写回（只页面同源）；创作会话按 §0.2 当轮沉淀。
 *  限制：结构只到「节＋块」两层，块内文本原样保留（这是规范文档载体·不是结构化到 AST）；
 *        这一族归书籍项目侧（平台不登记不持有），往件里落笔的常常是创作会话，它们习惯把一条口味写成一行
 *        （`{topic, preference}`·没有 `blocks` 那一层）——读侧先按 `normalizePrefsFile` 折成规范形再过契约（只折名目·不猜内容）。 */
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

/** 节名在创作侧落笔时的别名键（`title` 之外·按顺序取第一个非空串）。 */
const sectionTitleKeys = ['topic', 'name', 'heading', 'section'] as const;
/** 节正文在创作侧落笔时的别名键（按顺序取第一个：一条文本＝一块 `text`·一串字符串＝一块 `list`）。 */
const sectionTextKeys = ['preference', 'text', 'content', 'body', 'detail'] as const;

/** 一节的简写形折成规范的「节＋块」：`{topic, preference}` → `{title, blocks:[{t:'text', text}]}`。
 *  只折名目：折走的别名键从折出来的那一节里删掉（界面把它原样交回写入口时不会留双份）；
 *  认不出的（既没节名也没正文·或正文是个说不清的形状）原样交回，让契约显性报错·不猜不静默丢。 */
function foldSection(section: unknown): unknown {
    if (typeof section === 'string') {
        const title = section.trim();
        return title === '' ? section : { title, blocks: [] };
    }
    if (section === null || typeof section !== 'object' || Array.isArray(section)) {
        return section;
    }
    const src = section as Record<string, unknown>;
    const out: Record<string, unknown> = { ...src };
    let touched = false;
    if (!(typeof out.title === 'string' && out.title.trim() !== '')) {
        for (const key of sectionTitleKeys) {
            const alias = out[key];
            if (typeof alias === 'string' && alias.trim() !== '') {
                out.title = alias.trim();
                delete out[key];
                touched = true;
                break;
            }
        }
    }
    if (!Array.isArray(out.blocks)) {
        for (const key of sectionTextKeys) {
            const alias = out[key];
            if (typeof alias === 'string' && alias.trim() !== '') {
                out.blocks = [{ t: 'text', text: alias }];
                delete out[key];
                touched = true;
                break;
            }
            if (Array.isArray(alias) && alias.length > 0 && alias.every((item) => typeof item === 'string')) {
                out.blocks = [{ t: 'list', items: alias }];
                delete out[key];
                touched = true;
                break;
            }
        }
    }
    return touched ? out : section;
}

/** 一摞节（写入口的 `sections` 入参用这一把尺·与读侧同一个口径）。一节都没折＝原件原样交回（不造第二份）。 */
export function normalizePrefsSections(sections: unknown): unknown {
    if (!Array.isArray(sections)) {
        return sections;
    }
    let touched = false;
    const next = sections.map((section) => {
        const folded = foldSection(section);
        if (folded !== section) {
            touched = true;
        }
        return folded;
    });
    return touched ? next : sections;
}

/** 件里原物 → 过契约前的那一份（只动 `sections`·别的键原样带）。
 *  限制：这是**视图**·不落盘——件级 `rev` 与每块 `h` 仍按盘上那一份现算（`assemblePrefsSlice`／`planPrefsWrite` 那条「同源」不因此改口径）；
 *        简写形的节第一次写回就升级成规范形（`planPrefsWrite` 的 `sectionToRawShape` 认 `title`/`blocks` 这两个规范键）。 */
export function normalizePrefsFile(value: unknown): unknown {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return value;
    }
    const sections = (value as { sections?: unknown }).sections;
    if (!Array.isArray(sections)) {
        return value;
    }
    const folded = normalizePrefsSections(sections);
    return folded === sections ? value : { ...value, sections: folded };
}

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
