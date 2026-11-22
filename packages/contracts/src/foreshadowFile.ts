/** 伏笔账（`章节大纲/仙管所小说剧情伏笔设计.md` 的表行）＝跨章伏笔的编号·埋设·进度·回收指向。
 *  使用时机：伏笔面按行显示并翻状态（只页面同源）；真源载体仍是 md 表（P6 转 JSON·登记在 `项目.json`）。
 *  限制：列序按表头固定＝编号｜内容（埋了什么）｜埋设位置｜当前进度｜回收指向；
 *        `progress` 是原样文本（标记后的说明），翻状态只换行首标记字符、不动说明；
 *        四态标记按盘上真值：`☐` 未回收／`◇` 推进／`☑` 已回收／`✗` 不作为伏笔（负责人判）。 */
import { z } from 'zod';

export const foreshadowIdRe = /^F-\d+$/;
export const foreshadowIdSchema = z.string().regex(foreshadowIdRe);

/** 四态＝「当前进度」行首标记的派生。写回用这个枚举，标记字符由写侧渲染。 */
export const foreshadowStateSchema = z.enum(['open', 'advancing', 'closed', 'voided']);
export type ForeshadowState = z.infer<typeof foreshadowStateSchema>;

export const foreshadowMark: Record<ForeshadowState, string> = {
    open: '☐ 未回收',
    advancing: '◇ 推进',
    closed: '☑ 已回收',
    voided: '✗ 不作为伏笔',
};

/** 标记字符（行首那一个）·写回时只换它。 */
const markOpen = '☐';
const markAdvancing = '◇';
const markClosed = '☑';
const markVoided = '✗';

/** 标记字符 → 态（认不出的标记按 `open` 算·不静默丢行）。 */
export const foreshadowStateByMarkChar: Record<string, ForeshadowState> = {
    [markOpen]: 'open',
    [markAdvancing]: 'advancing',
    [markClosed]: 'closed',
    [markVoided]: 'voided',
};

/** 表行投影（列：编号｜内容｜埋设位置｜当前进度｜回收指向·`h`＝这一行的现值指纹·写回守卫用）。 */
export const foreshadowRowViewSchema = z.object({
    id: foreshadowIdSchema,
    content: z.string().default(''),
    setup: z.string().default(''),
    progress: z.string().default(''),
    state: foreshadowStateSchema,
    payoff: z.string().default(''),
    h: z.string().default(''),
});
export type ForeshadowRowView = z.infer<typeof foreshadowRowViewSchema>;

/** 切片 `foreshadow` 的投影形状（本期真源载体是 md·行由解析得到）。 */
export const foreshadowSliceSchema = z.object({
    file: z.string(),
    rows: z.array(foreshadowRowViewSchema),
    open: z.number().int().nonnegative(),
    advancing: z.number().int().nonnegative(),
    closed: z.number().int().nonnegative(),
    voided: z.number().int().nonnegative(),
    skippedLines: z.number().int().nonnegative(),
    rev: z.string(),
});
export type ForeshadowSlice = z.infer<typeof foreshadowSliceSchema>;

/** 伏笔写回：翻标记、改条目文本、删一行（旧基线 `POST /api/foresh` 的三个分支·只页面同源＋行指纹）。 */
export const foreshadowWriteRequestSchema = z.object({
    id: foreshadowIdSchema,
    op: z.enum(['status', 'text', 'delete']).default('status'),
    state: foreshadowStateSchema.optional(),
    text: z.string().default(''),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ForeshadowWriteRequest = z.infer<typeof foreshadowWriteRequestSchema>;

export const foreshadowWriteResultSchema = z.object({
    ok: z.literal(true),
    file: z.string(),
    id: z.string(),
    row: foreshadowRowViewSchema.nullable(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type ForeshadowWriteResult = z.infer<typeof foreshadowWriteResultSchema>;
