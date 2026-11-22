/** 会话请求队列的写回排布（纯函数·整份替换·旧 `_post_api_sessreq` 同口径）。
 *  使用时机：`features/sessreq` 拿到入参与件里原物后调这里，落盘与守卫在调用侧。
 *  限制：同内容不重写（旧口径·省一堆备份与一次广播）；`rev` 是载入时拿到的队列指纹·不符即冲突；
 *        冲突时照样排出新件，放不放由调用侧定（`force` 强写要能落·与批注／流程两条链同形）。 */
import type { ContentHash, SessReqItem } from '@contracts';
import type { SessReqFileDraft } from './sessReqNormalize';
import { normalizeSessReqItems, sessReqRevOf } from './sessReqNormalize';

export interface SessReqWriteInput {
    /** 件里原物（缺件传 null）。 */
    current: { items?: readonly unknown[] } | null;
    /** 入参队列（页面自己那张队列的完整形状）。 */
    items: readonly unknown[];
    /** 载入时的队列指纹（空串＝不校）。 */
    rev: string;
    /** 写进件的时刻（`nowStamp()`·与旧 `now()` 同格式）。 */
    at: string;
    /** 条目投递时刻的默认值（秒·旧 `int(time.time())` 口径）：入参没给 `at` 时补这个。 */
    atSeconds: number;
}

export interface SessReqWritePlan {
    /** 非空＝这一笔不写·界面显性报错（错误句与旧平台同字）。 */
    error: string;
    /** 入参与件里现值按同一把尺算出来一样＝不重写。 */
    unchanged: boolean;
    /** 队列指纹不符＝别盖别人的改动（调用侧回 409·带 `nowRev`）。 */
    conflict: boolean;
    /** 现值指纹（409 时回给界面重取）。 */
    nowRev: ContentHash;
    /** 被丢掉的条目数（种类不认／缺对象名／超上限）。 */
    dropped: number;
    /** 归一后的队列（结果件直接回给界面·省一次重取）。 */
    items: SessReqItem[];
    /** 排好的新件（冲突时也排·放不放由调用侧定）。 */
    file: SessReqFileDraft | null;
}

export function planSessReqWrite(input: SessReqWriteInput): SessReqWritePlan {
    const currentItems = input.current?.items ?? [];
    const normalizedCurrent = normalizeSessReqItems(currentItems).items;
    const nowRev = sessReqRevOf(normalizedCurrent);
    const { items, dropped } = normalizeSessReqItems(input.items, input.atSeconds);
    const newRev = sessReqRevOf(items);
    return {
        error: '',
        unchanged: newRev === nowRev,
        conflict: input.rev !== '' && input.rev !== nowRev,
        nowRev,
        dropped,
        items,
        file: { schemaVersion: 1, updatedAt: input.at, items },
    };
}
