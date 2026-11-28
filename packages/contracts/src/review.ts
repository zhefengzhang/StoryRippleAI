/** 验收判定的条目形状与生效态口径（§8.3 §8.4）。
 *  落点（负责人 2026-11-29 定）：判定**内联在它判的那一处实体上**——拍进 `第N章剧情.json` 的 `beats[].review`、
 *  段进 `第N章正文.json` 的 `paras[].review`；不再有单独的 `可视化/数据/第N章验收.json`（旧件由 `scripts/migrate-review-inline.mts` 搬完归档）。
 *  使用时机：页面点 ✓／Space 写一条显式判定（写回落在那一处的实体件里）；投影层按「显式判定→所属拍继承→设计件归档→批注派生→待验收」算生效态。
 *  限制：一条判定锁「判定那一刻的实体指纹」——读侧比对不符即作废（改字后自动回落并标「已改动需复核」）；
 *        显式判定只有 ok／no，`proc`（处理中）与「待验收」都是派生态，永不落盘（§四 原则 5）。 */
import { z } from 'zod';
import { chapterNameSchema, contentHashSchema } from './ids';

export const reviewStateSchema = z.enum(['ok', 'no']);
export type ReviewState = z.infer<typeof reviewStateSchema>;

/** 一条显式判定＝实体上的 `review` 那一格（拍／段同一个形状·没有判定＝这一格不在）。 */
export const reviewEntrySchema = z.looseObject({
    state: reviewStateSchema,
    /** 判定那一刻锁定的实体指纹（段＝正文现算·拍＝审查面指纹）。实体件里不存实体自己的指纹，
     *  这一格存的锁是判定那一刻的现算值——读侧与现算不符即作废（改字回落还要能看见「原判定 ok」）。 */
    hash: contentHashSchema,
    updatedAt: z.string().min(1),
});
export type ReviewEntry = z.infer<typeof reviewEntrySchema>;

/** 判定落在哪一面（写回入参·不再指数据件种类）。 */
export const reviewZoneSchema = z.enum(['beat', 'para']);
export type ReviewZone = z.infer<typeof reviewZoneSchema>;

/** 写一条显式判定的入参（`state` 空＝撤销＝删键·交回继承链）。 */
export const reviewWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    kind: reviewZoneSchema,
    ident: z.string().min(1),
    state: z.enum(['ok', 'no', '']),
    /** 判 2（写回协议统一）：`rev`＝这一格当前的实体指纹（段＝正文文字指纹·拍＝拍评审指纹）·
     *  与盘上不符即 409（两个标签页点判定不再静默覆盖）；`force`＝已提醒过仍要写入。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type ReviewWriteRequest = z.infer<typeof reviewWriteRequestSchema>;

/** 写入结果（页面据此就地刷新那一格·留痕与事件同源）。 */
export const reviewWriteResultSchema = z.object({
    ok: z.literal(true),
    /** 真正落盘的那一件（判定写进实体件里：`章节创作/第N章剧情.json` 或 `第N章正文.json`）。 */
    rel: z.string(),
    chapter: chapterNameSchema,
    kind: reviewZoneSchema,
    /** 这一笔落进了哪一类数据件（界面与留痕据此知道动的是剧情件还是正文件）。 */
    writtenKind: z.enum(['design', 'body']),
    ident: z.string(),
    state: z.enum(['ok', 'no', '']),
    removed: z.boolean(),
    entry: reviewEntrySchema.nullable(),
    /** 写进条目的实体指纹（现算·读侧比对不符即作废）。 */
    entityHash: contentHashSchema,
    /** 原子写重试次数（NTFS 偶发占用·现场可读）。 */
    attempts: z.number().int().nonnegative(),
    backupRel: z.string().nullable(),
    /** 带 `force` 强写过＝回 true（留痕里同步记·界面要看得见）。 */
    forced: z.boolean(),
});
export type ReviewWriteResult = z.infer<typeof reviewWriteResultSchema>;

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

/** 验收台账的一行＝一个实体（段或拍）的判定切面（派生·不落盘·由正文切片与剧情切片拼出）。
 *  使用时机：负责人整章验收时一眼看完「哪些已判、哪些作废、哪些还待验收」。
 *  限制：这里不重算生效态——只把两面已有的解析结果汇到一处（单一来源·§十七 3）。 */
export const checkRowViewSchema = z.object({
    kind: z.enum(['para', 'beat']),
    /** 段＝`pid`·拍＝拍号（写回 `POST /api/review` 的 `ident` 就是它）。 */
    ident: z.string(),
    /** 人读定位：段＝`第3段 p3`·拍＝`1.2 标题`。 */
    label: z.string(),
    /** 位置坐标：段行给所属拍号（无锚＝空串）·拍行给批名。 */
    at: z.string(),
    /** 正文或梗概的节选（台账里能认出是哪一处·不拉全文）。 */
    excerpt: z.string(),
    ownState: reviewStateSchema.nullable(),
    effectiveState: effectiveReviewStateSchema,
    source: reviewSourceSchema,
    stale: z.boolean(),
    voidState: reviewStateSchema.nullable(),
    entityHash: contentHashSchema,
    lockedHash: contentHashSchema.nullable(),
    updatedAt: z.string(),
});
export type CheckRowView = z.infer<typeof checkRowViewSchema>;

/** 台账计数（一次遍历算全·界面汇总行直接用）。 */
export const checkCountsSchema = z.object({
    paras: z.number().int(),
    beats: z.number().int(),
    judgedParas: z.number().int(),
    judgedBeats: z.number().int(),
    pendingParas: z.number().int(),
    pendingBeats: z.number().int(),
    /** 条目在、但指纹不符＝作废（已改动需复核）。 */
    voidCount: z.number().int(),
    /** 靠设计件归档算已收的段／拍（旧口径 legacy）。 */
    archivedParas: z.number().int(),
    archivedBeats: z.number().int(),
});
export type CheckCounts = z.infer<typeof checkCountsSchema>;

/** 来源分布（写成行、不用动态键）。 */
export const checkSourceRowSchema = z.object({ source: reviewSourceSchema, count: z.number().int() });
export type CheckSourceRow = z.infer<typeof checkSourceRowSchema>;

export const checkSliceSchema = z.object({
    chapter: chapterNameSchema,
    rows: z.array(checkRowViewSchema),
    counts: checkCountsSchema,
    sourceCounts: z.array(checkSourceRowSchema),
    /** 整片指纹＝两面切片指纹的规范指纹（界面与写回守卫都拿它做对照）。 */
    rev: contentHashSchema,
});
export type CheckSlice = z.infer<typeof checkSliceSchema>;
