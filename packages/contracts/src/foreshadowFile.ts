/** 伏笔账（`章节大纲/仙管所小说剧情伏笔设计.md` 的表行）＝跨章伏笔的编号·埋设·进度·回收指向。
 *  使用时机：伏笔面按行显示并翻状态（只页面同源）；本期的真源载体仍是 md 表（P6 转 JSON·登记在 `项目.json`）。
 *  限制：`progress` 是原样文本（含标记后的说明），翻状态只换标记不动说明。 */
import { z } from 'zod';

export const foreshadowIdRe = /^F-\d+$/;
export const foreshadowIdSchema = z.string().regex(foreshadowIdRe);

/** 三态＝行内标记的派生（☐ 未回收／◇ 推进／☑ 已回收）。写回用这个枚举，标记字符由写侧渲染。 */
export const foreshadowStateSchema = z.enum(['open', 'advancing', 'closed']);
export type ForeshadowState = z.infer<typeof foreshadowStateSchema>;

export const foreshadowMark: Record<ForeshadowState, string> = {
    open: '☐ 未回收',
    advancing: '◇ 推进',
    closed: '☑ 已回收',
};

/** 表行投影（列：编号｜内容｜埋设位置｜当前进度｜回收指向）。 */
export const foreshadowRowViewSchema = z.object({
    id: foreshadowIdSchema,
    content: z.string().default(''),
    setup: z.string().default(''),
    progress: z.string().default(''),
    state: foreshadowStateSchema,
    payoff: z.string().default(''),
});
export type ForeshadowRowView = z.infer<typeof foreshadowRowViewSchema>;
