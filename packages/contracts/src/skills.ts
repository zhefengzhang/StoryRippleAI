/** 技能目录清单（数据仓 `<项目根>/.agents/skills/<目录>/SKILL.md` 的 frontmatter 读数）＝`GET /api/skills` 的形状。
 *  使用时机：页面 `/` 的技能选择器读这一条（前端读不了盘，目录在数据仓里，必须由服务端开一条只读端点）；
 *            `requestApi('GET /api/skills', …)` 的返回类型由这里推。
 *  限制：只读形状——技能件的真源是数据仓里的 `SKILL.md` 全文，本层不解析、不存第二份；
 *        `description` 原文照搬（可能很长·可能带【】与反引号·跨行的已由服务端折成一行），这里不截断、不改写。 */
import { z } from 'zod';

/** 一条技能：`id`＝目录名、`name`＝frontmatter 的 `name`（缺了退回目录名）、`description` 原文、`dir` 项目内相对路径。 */
export const skillRowSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    dir: z.string(),
});
export type SkillRowView = z.infer<typeof skillRowSchema>;

/** 技能目录切片：目录不存在或读不到＝`rows: []`（空表不是错·真源不在位由服务端日志留痕）。 */
export const skillsSliceSchema = z.object({
    ok: z.literal(true),
    rows: z.array(skillRowSchema),
});
export type SkillsSlice = z.infer<typeof skillsSliceSchema>;
