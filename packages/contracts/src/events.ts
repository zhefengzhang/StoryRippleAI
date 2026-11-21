/** 变更流事件的形状与上限：服务端 publish、watcher 扫盘、页面 store 三处共用一份（§九 §12.2）。
 *  使用时机：写回成功后发事件、watcher 扫到外部改动发事件、页面按 `slice`＋`ids` 做字段级 patch。
 *  限制：事件环只留最近 `eventRingCap` 条（断线重连不撑爆内存）；`origin` 标出这一笔是谁写的，
 *        本进程自己写的走 `self`（watcher 的 `lastWrittenHashes` 会吞掉重复扫盘，不刷第二遍）。 */
import { z } from 'zod';
import { sliceKeys } from './slices';

export const eventRingCap = 500;

export const eventOriginSchema = z.enum(['self', 'external', 'ai']);
export type EventOrigin = z.infer<typeof eventOriginSchema>;

export const changeEventSchema = z.object({
    seq: z.number().int().nonnegative(),
    slice: z.enum(sliceKeys),
    /** 这一片里被改到的实体身份（pid／拍号／批注 id·空＝整片重取）。 */
    ids: z.array(z.string()).default([]),
    /** 变更来自哪个数据件种类（页面据此判断要不要重取别的片）。 */
    kind: z.string().min(1),
    origin: eventOriginSchema,
    at: z.number().int().nonnegative(),
});
export type ChangeEvent = z.infer<typeof changeEventSchema>;

export const changeFeedSchema = z.object({
    ok: z.literal(true),
    seq: z.number().int().nonnegative(),
    events: z.array(changeEventSchema),
});
export type ChangeFeed = z.infer<typeof changeFeedSchema>;
