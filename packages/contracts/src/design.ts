/** 剧情件（`章节创作/第N章剧情.json`）＝逐拍规格＋台本＋本章要点。字段名照数据件原名（§7.4）。
 *  使用时机：剧情面按 `scenes[].beats[]` 投影；`beats[].paraIds` 是「拍→段」的锚；`beats[].accepted` 是设计件归档（legacyAccepted·只读）。
 *  限制：字段只结构化到平台要读的那几项，其余原样保留（`looseObject`）——AI 会话写的字段不能被契约丢掉。
 *        验收判定内联在这一拍上（`beats[].review`·负责人 2026-11-29 定：不再单独摆 `可视化/数据/第N章验收.json`）。 */
import { z } from 'zod';
import { beatIdSchema, chapterNameSchema, chapterRefSchema, contentHashSchema } from './ids';
import { reviewEntrySchema, reviewSourceSchema, reviewStateSchema } from './review';

export const dialogueLineSchema = z.looseObject({
    did: z.string().min(1),
    speaker: z.string().default(''),
    to: z.string().default(''),
    manner: z.string().default(''),
    line: z.string().default(''),
    /** 早期件里台词字段叫 `text`，读侧两者都认。 */
    text: z.string().optional(),
});
export type DialogueLine = z.infer<typeof dialogueLineSchema>;

/** 设计件归档（旧口径的「已验收」·只读·生效态链的第三级）。 */
export const beatArchivedSchema = z.looseObject({
    at: z.string().default(''),
    by: z.string().default(''),
});

export const beatSchema = z.looseObject({
    id: beatIdSchema,
    title: z.string().default(''),
    /** 拍→段锚：值＝pid */
    paraIds: z.array(z.string()).default([]),
    tension: z.number().int().min(1).max(5).optional(),
    /** 拍自己的时刻（旧台面卡头那一格）·没写＝空串·投影时回退到场景时刻。 */
    time: z.string().default(''),
    actors: z.array(z.string()).default([]),
    location: z.string().default(''),
    syn: z.string().default(''),
    dialogue: z.array(dialogueLineSchema).default([]),
    accepted: beatArchivedSchema.optional(),
    /** 这一拍的显式验收判定（没有＝这一格不在·写回只走 `POST /api/review`）。 */
    review: reviewEntrySchema.optional(),
});
export type BeatRow = z.infer<typeof beatSchema>;

export const sceneSchema = z.looseObject({
    id: z.string().min(1),
    label: z.string().default(''),
    name: z.string().default(''),
    time: z.string().default(''),
    /** 场景地点收 `null`（旧件与旧契约一直写 `null`·与骨架件 `batches[].location` 同一口径）：投影成空串。
     *  早先只收 `z.string()`，一份带 `null` 的旧件会把整个剧情件拒掉（连带正文、章况几屏）。加法不升版。 */
    location: z.string().nullable().default(''),
    paraIds: z.array(z.string()).default([]),
    beats: z.array(beatSchema).default([]),
});
export type SceneRow = z.infer<typeof sceneSchema>;

export const castRowSchema = z.looseObject({
    name: z.string().min(1),
    kind: z.string().default(''),
});

/** 本章要点（`brief`·大纲主编出·写前读）。 */
export const briefSchema = z.looseObject({
    risks: z.array(z.string()).default([]),
});

export const chapterDesignFileSchema = z.looseObject({
    schemaVersion: z.number().int().optional(),
    /** 数据件里章号写法不统一（`18`／`'10'`／`第18章`）·形状只校“能认”，归一走 `toChapterRef()`。 */
    chapter: chapterRefSchema,
    designState: z.boolean().optional(),
    scenes: z.array(sceneSchema).default([]),
    cast: z.array(castRowSchema).default([]),
    foreshadow: z.array(z.looseObject({ id: z.string().min(1) })).default([]),
    assetFiles: z.array(z.string()).default([]),
    /** 取料指针（`{term,path,side,used,note}`·旧件里没有 `id`）。 */
    flowAssets: z.array(z.looseObject({ term: z.string().min(1) })).default([]),
    assetAliases: z.array(z.looseObject({ term: z.string().min(1) })).default([]),
    /** 台词改写（`{para,prefix,speaker}`·以段序数定位）。 */
    dialogueOverrides: z.array(z.looseObject({ speaker: z.string().default('') })).default([]),
    newTerms: z.array(z.string()).default([]),
    brief: briefSchema.optional(),
    by: z.string().default(''),
    updatedAt: z.string().default(''),
});
export type ChapterDesignFile = z.infer<typeof chapterDesignFileSchema>;

/** 卡上直接摆的一行台本（旧 `beatItem()` 的 `dlg` 段·`line` 已把早期件里的 `text` 归一）。 */
export const beatDialogueViewSchema = z.object({
    did: z.string(),
    speaker: z.string(),
    to: z.string(),
    manner: z.string(),
    line: z.string(),
});
export type BeatDialogueView = z.infer<typeof beatDialogueViewSchema>;

/** 剧情面一行＝投影结果（切片 `beats` 的元素·形状一次写全·§十七 6）。 */
export const beatRowViewSchema = z.object({
    beatId: beatIdSchema,
    batchId: z.string(),
    batchName: z.string(),
    sceneId: z.string(),
    sceneLabel: z.string(),
    sceneName: z.string(),
    sceneTime: z.string(),
    time: z.string(),
    title: z.string(),
    syn: z.string(),
    location: z.string(),
    tension: z.number().int().nullable(),
    actors: z.array(z.string()),
    paraIds: z.array(z.string()),
    dialogueCount: z.number().int().nonnegative(),
    /** 逐拍卡带直接摆的台本（旧台面同一摆法：卡里直接列台词）。`GET /api/beatdialogue` 仍留给详情抽屉按需取。 */
    dialogue: z.array(beatDialogueViewSchema),
    archived: z.boolean(),
    reviewState: z.enum(['pending', 'ok', 'rejected', 'processing', 'legacy']),
    reviewSource: reviewSourceSchema,
    reviewStale: z.boolean(),
    reviewVoidState: reviewStateSchema.nullable(),
    /** 这一拍自己的显式判定（没有＝null·界面轮转钮按它走）。 */
    ownState: reviewStateSchema.nullable(),
    /** 判定条目锁的指纹（悬停证据·没判定＝null）。 */
    reviewLockedHash: contentHashSchema.nullable(),
    /** 判定那一刻（没显式条目＝空串·验收台账那一列用它）。 */
    reviewUpdatedAt: z.string(),
    /** 这一拍的审查面指纹现算值（写回锁与悬停证据·与旧基线 `bhash` 同一把尺）。 */
    entityHash: contentHashSchema,
    /** 这一拍整拍指纹现算值（字段写回的 409 锁·旧 `_rev_bad(body, digest(beat))` 同位）。 */
    beatRev: contentHashSchema,
    openNoteCount: z.number().int().nonnegative(),
    closedNoteCount: z.number().int().nonnegative(),
});
export type BeatRowView = z.infer<typeof beatRowViewSchema>;

/** 切片 `beats` 的整片形状（`rev`＝剧情件规范指纹·写回守卫用它）。 */
export const beatsSliceSchema = z.object({
    chapter: chapterNameSchema,
    designState: z.boolean(),
    rows: z.array(beatRowViewSchema),
    rev: contentHashSchema,
});
export type BeatsSlice = z.infer<typeof beatsSliceSchema>;

/** 改一拍的字面（旧 `DESIGN_BEAT_FIELDS` 白名单同尺·`strictObject`＝不在白名单的字段直接拒）。
 *  字段为空＝不写（旧回 400「name/beatId/fields 不合法」·校在 domain 的排布里，JSON Schema 装不下这一条）。 */
export const designBeatFieldsSchema = z.strictObject({
    title: z.string().optional(),
    syn: z.string().optional(),
    tension: z.number().int().min(1).max(5).optional(),
    actors: z.array(z.string()).optional(),
});
export type DesignBeatFields = z.infer<typeof designBeatFieldsSchema>;

/** 改一句台词（旧 `DESIGN_DLG_FIELDS` 白名单）。 */
export const designDialogueFieldsSchema = z.strictObject({
    line: z.string().optional(),
    speaker: z.string().optional(),
    to: z.string().optional(),
    manner: z.string().optional(),
});
export type DesignDialogueFields = z.infer<typeof designDialogueFieldsSchema>;

/** 写回入参：只改点到的字段·`rev`＝载入时拿到的整拍指纹。 */
export const designBeatWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    beatId: beatIdSchema,
    fields: designBeatFieldsSchema,
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type DesignBeatWriteRequest = z.infer<typeof designBeatWriteRequestSchema>;

export const designDialogueWriteRequestSchema = z.object({
    chapter: chapterNameSchema,
    beatId: beatIdSchema,
    did: z.string().min(1),
    fields: designDialogueFieldsSchema,
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type DesignDialogueWriteRequest = z.infer<typeof designDialogueWriteRequestSchema>;

/** 写回结果：新的整拍指纹（写完后界面拿它接着改下一字段·不必重取整片）。 */
export const designWriteResultSchema = z.object({
    ok: z.literal(true),
    file: z.string(),
    beatId: beatIdSchema,
    did: z.string(),
    beatRev: contentHashSchema,
    backupRel: z.string().nullable(),
    attempts: z.number().int().nonnegative(),
    forced: z.boolean(),
});
export type DesignWriteResult = z.infer<typeof designWriteResultSchema>;

/** 一拍的回件详情（`GET /api/beatdialogue`·台词只在改台词时按需取·不进逐拍列表）。
 *  `line` 已把早期件里的 `text` 归一过来；件里原句另给 `storedLine`·改完能看出差异。 */
export const beatDialogueSliceSchema = z.object({
    chapter: chapterNameSchema,
    beatId: beatIdSchema,
    title: z.string(),
    syn: z.string(),
    tension: z.number().int().nullable(),
    actors: z.array(z.string()),
    beatRev: contentHashSchema,
    rows: z.array(
        z.object({
            did: z.string(),
            speaker: z.string(),
            to: z.string(),
            manner: z.string(),
            line: z.string(),
            storedLine: z.string(),
        })
    ),
});
export type BeatDialogueSlice = z.infer<typeof beatDialogueSliceSchema>;
