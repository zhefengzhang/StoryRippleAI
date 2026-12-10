/** 创作事实那几屏的写回口契约＝改一份 md 载体／写一张资产卡／条目删除归档／偏好按块写／改动史读。
 *  使用时机：`apiFactsRows.ts` 的端点行按这里的 req/res 写；面板按路由键发（`requestApi('POST /api/mdedit', …)`）。
 *  限制（判 2 与 D-32 那条）：每条 POST 都同时带 `rev` 与 `force`；`rev` 的取样基准＝读侧给页面的那一份原物指纹
 *        （md／资产＝整件文本指纹·与 `GET /api/libraryfile`、`GET /api/asset` 回的 `rev` 同一把尺；
 *         偏好＝每一块各自的指纹·与 `GET /api/prefs` 块视图上的 `h` 同源），不符且无 `force`＝409 带 `{now}`。
 *        写＝按段按块：md 只换那一节的行、偏好只换那几块，绝不拿页面上那份副本整件覆盖（旧基线那是「整文件重写无守卫」）。 */
import { z } from 'zod';
import type { DataFileKind } from './slices';
import { prefBlockSchema } from './prefsFile';

/** 改一份 md 载体（世界观设定／规则本体／规则索引／写作标准库）。
 *  `mode:'file'`＝编辑页签整份换；`mode:'section'`＝只换 `line` 那一节（标题行起·到下一个同级或更高的标题为止），
 *  `text` 给空串＝删掉这一节（旧 `deleteSection` 那一笔·新平台在端口切行·不让页面拼整份）。 */
export const mdEditRequestSchema = z.object({
    path: z.string().min(1),
    mode: z.enum(['file', 'section']).default('file'),
    /** 那一节标题所在行（1 起·`mode:'section'` 必填·file 模式不填＝0）。 */
    line: z.number().int().nonnegative().default(0),
    text: z.string(),
    /** 这份 md 的现值指纹（`GET /api/libraryfile` 回的 `rev`）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type MdEditRequest = z.infer<typeof mdEditRequestSchema>;

export const mdEditResultSchema = z.object({
    ok: z.literal(true),
    path: z.string(),
    mode: z.enum(['file', 'section']),
    /** 这一笔换掉的行数（section 模式给·file 模式＝0）。 */
    sectionLines: z.number().int().nonnegative(),
    /** 写完之后这份 md 的新指纹（页面据此接着改）。 */
    rev: z.string(),
    lines: z.number().int().nonnegative(),
    size: z.number().int().nonnegative(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type MdEditResult = z.infer<typeof mdEditResultSchema>;

/** 写一张资产卡（`资产库/<库>/<区>/<档>.md`）＝一件一实体：整张卡的文本就是那个实体。 */
export const assetWriteRequestSchema = z.object({
    path: z.string().min(1),
    text: z.string(),
    /** 这张卡的现值指纹（`GET /api/asset` 回的 `rev`）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type AssetWriteRequest = z.infer<typeof assetWriteRequestSchema>;

export const assetWriteResultSchema = z.object({
    ok: z.literal(true),
    path: z.string(),
    rev: z.string(),
    size: z.number().int().nonnegative(),
    attempts: z.number().int().positive(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type AssetWriteResult = z.infer<typeof assetWriteResultSchema>;

/** 删得动的数据件种类＝**可重生资源**（负责人 2026-11-28 定）：资产卡（平台「＋ 新卡」建、AI 照资产 skill 也能建）
 *  加建书／建章自动种的章级五件（骨架／正文／状态／流程／本章伏笔账·剧情件不种·正文验收过关后第⑪步按成稿落件）与本章批注件。
 *  名单只在这一处：写回口与界面置灰都读它，别处不再列一份。 */
export const deletableDataKinds: readonly DataFileKind[] = [
    'asset',
    'skeleton',
    'design',
    'body',
    'flow',
    'state',
    'foreshadow',
    'note',
];

/** 这一类删不删得动（闸门谓词）。 */
export function isDeletableDataKind(kind: DataFileKind): boolean {
    return (deletableDataKinds as readonly string[]).includes(kind);
}

/** 不给删的那一句原话（创作侧的话·不摆种类名）。 */
export function notDeletableReason(): string {
    return (
        '这一份是这本书唯一的真源（偏好档、世界观、书目与会话那几本账、验收判定都算）——删了就没了，不给删；' +
        '要改就在它自己那一屏里改'
    );
}

/** 条目删除＝归档（移到备份目录下的 `删除/`·原件不销毁）·只开可重生资源（`deletableDataKinds`）·`已入文/` 那一片不得删（入文即锁）。 */
export const fileOpRequestSchema = z.object({
    op: z.enum(['delete']),
    path: z.string().min(1),
    /** 这一份的现值指纹（删的也是「我看到的那一份」·不是「我以为还在的那一份」）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type FileOpRequest = z.infer<typeof fileOpRequestSchema>;

export const fileOpResultSchema = z.object({
    ok: z.literal(true),
    op: z.literal('delete'),
    path: z.string(),
    /** 归档后的相对路径（可撤销的落点）。 */
    archive: z.string(),
    forced: z.boolean(),
});
export type FileOpResult = z.infer<typeof fileOpResultSchema>;

/** 偏好按块写：页面把编辑后的节与块交回来·端口只动真变了的那几块（每块各带自己的现值指纹）。 */
export const prefsWriteRequestSchema = z.object({
    /** 编辑后的整份节结构（件里原物形·不是界面投影）。 */
    sections: z.array(z.object({ title: z.string().min(1), blocks: z.array(prefBlockSchema).default([]) })),
    /** 每一块的现值指纹·按「节序×块序」展平（`GET /api/prefs` 块视图上的 `h`）。 */
    blockRevs: z.array(z.string()).default([]),
    /** 这份偏好件的现值指纹（切片的 `rev`）。 */
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type PrefsWriteRequest = z.infer<typeof prefsWriteRequestSchema>;

export const prefsWriteResultSchema = z.object({
    ok: z.literal(true),
    file: z.string(),
    /** 真落下去的块数与没动的块数（没动的块连字节都不改）。 */
    written: z.number().int().nonnegative(),
    skipped: z.number().int().nonnegative(),
    sections: z.number().int().nonnegative(),
    rev: z.string(),
    /** 落盘尝试次数（0＝这一笔一个字都没变·没动盘）。 */
    attempts: z.number().int().nonnegative(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type PrefsWriteResult = z.infer<typeof prefsWriteResultSchema>;

/** 改动史（旧 `GET /api/history` 同口径：git 管字节史·按路径取最近 20 次提交）。 */
export const historyRequestSchema = z.object({ path: z.string().min(1) });
export type HistoryRequest = z.infer<typeof historyRequestSchema>;

export const historyRowSchema = z.object({
    hash: z.string(),
    date: z.string(),
    subject: z.string(),
});
export type HistoryRow = z.infer<typeof historyRowSchema>;

export const historySliceSchema = z.object({
    ok: z.literal(true),
    path: z.string(),
    commits: z.array(historyRowSchema),
    /** git 不在位或这一份没进过版本＝给一句说明（界面把这句摆在读数位·不静默当空表）。 */
    note: z.string().default(''),
});
export type HistorySlice = z.infer<typeof historySliceSchema>;
