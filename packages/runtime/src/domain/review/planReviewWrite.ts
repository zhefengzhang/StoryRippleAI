/** 写一条显式判定的规则（旧基线 `set_review` 同口径·纯函数·不读盘不写盘）。
 *  落点（负责人 2026-11-29 定）：判定**内联在它判的那一处实体上**——拍写进剧情件的 `beats[].review`、
 *  段写进正文件的 `paras[].review`；不再排一张单独的验收件。
 *  使用时机：服务端取到「当前实体指纹」与目标件的件里原物后调这里，再由写回管道落盘。
 *  限制：显式判定只有 `ok`／`no`；`state` 空＝撤销＝抹掉那一格（交回继承链·`proc` 永不进件）；
 *        实体找不到（指纹为空）＝不写，回错误文本（与旧基线同一句说法·界面直接呈）；
 *        条目形状一次写全（`state`／`hash`／`updatedAt`·§十七 6）；
 *        改的是**件里原物**（`readKindRaw`）：只动那一格，其余字段原样带过（不套契约默认值）。 */
import type { RawRecord } from '@runtime/domain/design/rawBeatLookup';
import type { ReviewEntry, ReviewZone } from '@contracts';

/** 写入计划：成功＝给出改后的整件（剧情件或正文件）与这一条的现值；失败＝错误文本（由服务端折成 400）。 */
export type ReviewWritePlan =
    { ok: true; file: RawRecord; entry: ReviewEntry | null; removed: boolean } | { ok: false; reason: string };

export interface ReviewWriteInput {
    readonly kind: ReviewZone;
    readonly ident: string;
    /** `ok`／`no`／空串（撤销）。 */
    readonly state: 'ok' | 'no' | '';
    /** 当前实体指纹（段＝正文现算·拍＝审查面指纹）。空＝实体不在件里。 */
    readonly entityHash: string;
    /** 目标件的件里原物：拍＝剧情件，段＝正文件。 */
    readonly current: RawRecord;
    /** 写入时刻（ISO·与旧基线同格式）。 */
    readonly at: string;
}

/** 把实体上的 `review` 那一格换掉／抹掉：重建实体（D-12·§十七 6——`delete` 会把对象从快模式转成字典模式）。 */
function withReview(entity: RawRecord, entry: ReviewEntry | null): RawRecord {
    const kept: RawRecord = {};
    for (const [key, value] of Object.entries(entity)) {
        if (key !== 'review') {
            kept[key] = value;
        }
    }
    if (entry !== null) {
        kept['review'] = entry;
    }
    return kept;
}

/** 把改过的那一处实体放回它所在的数组位（只动那一处·其余原样·不改传入对象）。 */
function replaceAt<T>(list: readonly T[], index: number, next: T): T[] {
    return [...list.slice(0, index), next, ...list.slice(index + 1)];
}

/** 实体上的身份字段取成字符串（不是标量＝当空串·与 `rawBeatLookup.scalarText` 同一把尺）。 */
function identityText(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

/** 生成写入计划（不改传入对象·返回新件）。 */
export function planReviewWrite(input: ReviewWriteInput): ReviewWritePlan {
    if (input.entityHash === '') {
        return {
            ok: false,
            reason: input.kind === 'para' ? '这一段不在正文件的 pid 里' : '这一拍不在剧情件的 beats 里',
        };
    }
    const removed = input.state === '';
    const entry: ReviewEntry | null = removed
        ? null
        : { state: input.state, hash: input.entityHash, updatedAt: input.at };
    const nextFile: RawRecord = structuredClone(input.current);
    const want = String(input.ident);

    if (input.kind === 'para') {
        const paras: unknown[] = Array.isArray(nextFile['paras']) ? (nextFile['paras'] as unknown[]) : [];
        const index = paras.findIndex(
            (para) => para !== null && typeof para === 'object' && identityText((para as RawRecord)['pid']) === want
        );
        const target = paras[index];
        if (index < 0 || target === undefined || typeof target !== 'object') {
            return { ok: false, reason: '这一段不在正文件的 pid 里' };
        }
        const nextParas: unknown[] = replaceAt<unknown>(paras, index, withReview(target as RawRecord, entry));
        nextFile['paras'] = nextParas;
        return { ok: true, file: nextFile, entry, removed };
    }

    const scenes: unknown[] = Array.isArray(nextFile['scenes']) ? (nextFile['scenes'] as unknown[]) : [];
    for (let sceneIndex = 0; sceneIndex < scenes.length; sceneIndex += 1) {
        const scene = scenes[sceneIndex];
        if (scene === null || typeof scene !== 'object') {
            continue;
        }
        const sceneRecord = scene as RawRecord;
        const beats: unknown[] = Array.isArray(sceneRecord['beats']) ? (sceneRecord['beats'] as unknown[]) : [];
        const index = beats.findIndex(
            (beat) => beat !== null && typeof beat === 'object' && identityText((beat as RawRecord)['id']) === want
        );
        const target = beats[index];
        if (index < 0 || target === undefined || typeof target !== 'object') {
            continue;
        }
        sceneRecord['beats'] = replaceAt<unknown>(beats, index, withReview(target as RawRecord, entry));
        nextFile['scenes'] = scenes;
        return { ok: true, file: nextFile, entry, removed };
    }
    return { ok: false, reason: '这一拍不在剧情件的 beats 里' };
}
