/** 事实档「按条改」写回口的形状（从 `storyGraph.ts` 拆出：那份过了 400 行软上限）。
 *  使用时机：`POST /api/factdoc` 的入参与回执；`runtime/domain/graph/planFactDocWrite.ts` 按 `list`＋`index` 排落盘计划。
 *  限制：只定形状；被改的档本身（`factDocSchema`）的家还在 `storyGraph.ts`。 */
import { z } from 'zod';
import { factLedgerSchema, factPathSchema, factRelationSchema } from './factSections';
import { factVisibilitySchema } from './storyGraph';

/** 事实档里可以按条／按段改的名单：两个数组＋三段自由文本（腔调／边界／知情）＋三张结构化格（关系／账面／动线）。
 *  数组认 `index`；三段文本只有一段，`index` 忽略、给 `-1`。 */
export const factDocLists = [
    'facts',
    'openQuestions',
    'voice',
    'limits',
    'knowledge',
    'relations',
    'ledger',
    'paths',
] as const;
export type FactDocList = (typeof factDocLists)[number];

/** 三段自由文本（渲成一节小标题 + 一段话）。 */
export const factDocTextFields = ['voice', 'limits', 'knowledge'] as const;
export type FactDocTextField = (typeof factDocTextFields)[number];

/** 三张结构化格的行字段（写回口按这一张表重建一行·界面与闸门也读这一份）。字段清单直接从契约形状取，
 *  不再手抄一份（手拄就是两处真相）。 */
export type FactDocRowList = 'relations' | 'ledger' | 'paths';
export const factDocRowFields: Record<FactDocRowList, readonly string[]> = {
    relations: Object.keys(factRelationSchema.shape),
    ledger: Object.keys(factLedgerSchema.shape),
    paths: Object.keys(factPathSchema.shape),
};
/** 每一行靠哪个字段认行（新行这一格空＝拦下·不落一行空壳）。 */
export const factDocRowKeyField: Record<FactDocRowList, string> = {
    relations: 'to',
    ledger: 'item',
    paths: 'to',
};

/** 按条写（一条一实体，与判 2 同一口径：`rev` ＝ `GET /api/asset` 给的那份全文指纹）。
 *  `index` 是这一条在名单里的下标（`-1` ＝新增到末尾）；`delete` 就只认 `index`。
 *  写的是 JSON 里的那一条，不是整份重写：别的条连字节都不动。 */
export const factDocWriteRequestSchema = z.object({
    path: z.string().min(1),
    list: z.enum(factDocLists),
    index: z.number().int().min(-1),
    op: z.enum(['update', 'delete']).default('update'),
    /** `update` 时至少给一样：`key`／`value`／`visibility`（facts）、`text`（openQuestions）、行字段（三张结构化格）。 */
    patch: z
        .object({
            key: z.string().optional(),
            value: z.string().optional(),
            visibility: factVisibilitySchema.optional(),
            text: z.string().optional(),
            /** 结构化格的字段（哪些字段有效看 `factDocRowFields`）。 */
            to: z.string().optional(),
            from: z.string().optional(),
            kind: z.string().optional(),
            note: z.string().optional(),
            item: z.string().optional(),
            qty: z.string().optional(),
            quota: z.string().optional(),
            inOut: z.string().optional(),
            balance: z.string().optional(),
            chapter: z.string().optional(),
            via: z.string().optional(),
        })
        .default({}),
    /** 只对三段文本有意义：`voice`／`limits`／`knowledge` 整段换成这一句（空串＝清空）。 */
    text: z.string().optional(),
    rev: z.string().default(''),
    force: z.boolean().default(false),
});
export type FactDocWriteRequest = z.infer<typeof factDocWriteRequestSchema>;

export const factDocWriteResultSchema = z.object({
    ok: z.literal(true),
    path: z.string(),
    list: z.enum(factDocLists),
    index: z.number().int(),
    /** 写完之后整份的新指纹（页面据此接着改下一条）。 */
    rev: z.string(),
    backupRel: z.string(),
    forced: z.boolean(),
});
export type FactDocWriteResult = z.infer<typeof factDocWriteResultSchema>;
