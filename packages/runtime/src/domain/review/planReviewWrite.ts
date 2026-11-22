/** 写一条显式判定的规则（旧基线 `set_review` 同口径·纯函数·不读盘不写盘）。
 *  使用时机：服务端取到「当前实体指纹」与验收件现值后调这里，再由写回管道落盘。
 *  限制：显式判定只有 `ok`／`no`；`state` 空＝撤销＝删键（交回继承链·`proc` 永不进件）；
 *        实体找不到（指纹为空）＝不写，回错误文本（与旧基线同一句说法·界面直接呈）；
 *        条目形状一次写全（`state`／`hash`／`updatedAt`·§十七 6）。 */
import type { ChapterReviewFile, ReviewEntry, ReviewZone } from '@contracts';

/** 写入计划：成功＝给出改后的整件与这一条的现值；失败＝错误文本（由服务端折成 400）。 */
export type ReviewWritePlan =
    { ok: true; file: ChapterReviewFile; entry: ReviewEntry | null; removed: boolean } | { ok: false; reason: string };

export interface ReviewWriteInput {
    readonly kind: ReviewZone;
    readonly ident: string;
    /** `ok`／`no`／空串（撤销）。 */
    readonly state: 'ok' | 'no' | '';
    /** 当前实体指纹（段＝正文现算·拍＝审查面指纹）。空＝实体不在件里。 */
    readonly entityHash: string;
    /** 验收件现值（缺件＝null）。 */
    readonly current: ChapterReviewFile | null;
    /** 写入时刻（ISO·与旧基线同格式）。 */
    readonly at: string;
}

/** 生成写入计划（不改传入对象·返回新件）。 */
export function planReviewWrite(input: ReviewWriteInput): ReviewWritePlan {
    if (input.entityHash === '') {
        return {
            ok: false,
            reason: input.kind === 'para' ? '这一段不在正文件的 pid 里' : '这一拍不在剧情件的 beats 里',
        };
    }
    const key = String(input.ident);
    const removed = input.state === '';
    // 删键改成「滤掉那个键重建」（D-12·§十七 6）：`delete` 会让对象从快模式转成字典模式，
    // 后面同形状的条目写入与指纹遍历全部去优化。
    const rebuild = (source: Record<string, ReviewEntry>): Record<string, ReviewEntry> =>
        removed ? Object.fromEntries(Object.entries(source).filter(([name]) => name !== key)) : { ...source };
    const beat = rebuild(input.current?.beat ?? {});
    const para = rebuild(input.current?.para ?? {});
    if (removed) {
        return { ok: true, file: { beat, para }, entry: null, removed: true };
    }
    const entry: ReviewEntry = { state: input.state, hash: input.entityHash, updatedAt: input.at };
    if (input.kind === 'beat') {
        beat[key] = entry;
    } else {
        para[key] = entry;
    }
    return { ok: true, file: { beat, para }, entry, removed: false };
}
