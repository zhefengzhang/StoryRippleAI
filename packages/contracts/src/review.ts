/** 验收切面（`可视化/数据/第N章验收.json`）的形状与生效态口径（§8.3 §8.4）。
 *  使用时机：页面点 ✓／Space 写一条显式判定；投影层按「显式判定→所属拍继承→设计件归档→批注派生→待验收」算生效态。
 *  限制：一条判定锁「判定那一刻的实体指纹」——读侧比对不符即作废（改字后自动回落并标「已改动需复核」）；
 *        显式判定只有 ok／no，`proc`（处理中）与「待验收」都是派生态，永不落盘（§四 原则 5）。 */
import { z } from 'zod';
import { contentHashSchema } from './ids';

export const reviewStateSchema = z.enum(['ok', 'no']);
export type ReviewState = z.infer<typeof reviewStateSchema>;

export const reviewEntrySchema = z.looseObject({
    state: reviewStateSchema,
    /** 判定那一刻锁定的实体指纹（段＝正文 h·拍＝标题＋梗概＋台本）。 */
    hash: contentHashSchema,
    updatedAt: z.string().min(1),
});
export type ReviewEntry = z.infer<typeof reviewEntrySchema>;

export const chapterReviewFileSchema = z.looseObject({
    /** 键＝拍号 */
    beat: z.record(z.string(), reviewEntrySchema).default({}),
    /** 键＝pid */
    para: z.record(z.string(), reviewEntrySchema).default({}),
});
export type ChapterReviewFile = z.infer<typeof chapterReviewFileSchema>;

/** 生效态（投影出来的五态·只有前两种可能来自显式判定）。 */
export const effectiveReviewStateSchema = z.enum(['pending', 'ok', 'rejected', 'processing', 'legacy']);
export type EffectiveReviewState = z.infer<typeof effectiveReviewStateSchema>;

/** 这一格现在的判定是从哪儿来的（界面 title 要写清来源与指纹·§11.3）。 */
export const reviewSourceSchema = z.enum(['explicit', 'beatInherit', 'legacyArchived', 'noteDerived', 'none']);
export type ReviewSource = z.infer<typeof reviewSourceSchema>;

/** 一处实体的复核态解析结果：形状一次性写全，投影循环里不增删属性（§十七 6）。 */
export const reviewResolutionSchema = z.object({
    state: effectiveReviewStateSchema,
    source: reviewSourceSchema,
    /** 显式判定在、但条目指纹与当前实体不符＝作废（界面标灰「已改动需复核」）。 */
    stale: z.boolean(),
    /** 作废的那条原本判的是什么（没作废＝null·界面要能说「原判定 ok 已失效」）。 */
    voidState: reviewStateSchema.nullable(),
    /** 判定条目锁的指纹（没有显式判定＝null）。 */
    lockedHash: contentHashSchema.nullable(),
});
export type ReviewResolution = z.infer<typeof reviewResolutionSchema>;
