/** 剧情面一行投影＝逐拍联「验收切面 × 批注计数 × 骨架批名」（纯函数·不读盘·§六）。
 *  使用时机：切片 `beats` 的生成；新增一个关注点＝加一个切面入参，剧情件本身零改动。
 *  限制：不做 I/O；行形状一次写全（§十七 6）；拍指纹一律现算（`beatReviewHash`），
 *        验收条目锁的指纹与现算不符＝作废（回落下一级并标 stale）。 */
import type { BeatRow, BeatRowView, ContentHash, ReviewEntry, SceneRow } from '@contracts';
import { toBatchId, toBeatId } from '@contracts';
import { resolveBeatReviewState } from '@runtime/domain/review/resolveReviewState';

/** 投影一行拍所需的全部切面入参（调用方按登记取好·投影器不读盘）。 */
export interface BeatRowContext {
    readonly scene: SceneRow;
    /** 骨架件里的批名（没有＝空串）。 */
    readonly batchName: string;
    /** 验收切面按拍号取到的条目（没有＝未显式判定）。 */
    readonly entry?: ReviewEntry;
    /** 这一拍的审查面指纹现算值。 */
    readonly entityHash: ContentHash;
    /** 这一拍的整拍指纹现算值（字段写回的 409 锁）。 */
    readonly beatRev: ContentHash;
    readonly openNoteCount: number;
    readonly closedNoteCount: number;
}

/** 返回 null＝这一拍的 `id` 不合拍号口径，不进视图（记日志由调用方负责）。 */
export function projectBeatRow(beat: BeatRow, context: BeatRowContext): BeatRowView | null {
    const beatId = toBeatId(beat.id);
    if (beatId === null) {
        return null;
    }
    const batchId = toBatchId(beatId.split('.')[0] ?? '');
    const resolution = resolveBeatReviewState({
        currentHash: context.entityHash,
        // 缺条目＝传 null（不用条件展开·入参形状固定·§十七 6·D-06）。
        entry: context.entry ?? null,
        archived: beat.accepted !== undefined,
        openNoteCount: context.openNoteCount,
        closedNoteCount: context.closedNoteCount,
    });
    return {
        beatId,
        batchId: batchId ?? '',
        batchName: context.batchName,
        sceneId: context.scene.id,
        sceneLabel: context.scene.label,
        sceneName: context.scene.name,
        sceneTime: context.scene.time,
        // 卡头上那一格时刻（旧 `b.time`）：拍自己写了就用拍的，没写回退到场景的时刻。
        time: beat.time !== '' ? beat.time : context.scene.time,
        title: beat.title,
        syn: beat.syn,
        location: beat.location,
        tension: beat.tension ?? null,
        actors: [...beat.actors],
        paraIds: [...beat.paraIds],
        dialogueCount: beat.dialogue.length,
        // 逐拍卡带直接摆台本（旧台面同一摆法）：早期件里台词字段叫 `text`，两者都认。
        dialogue: beat.dialogue.map((line) => ({
            did: line.did,
            speaker: line.speaker,
            to: line.to,
            manner: line.manner,
            line: line.line !== '' ? line.line : (line.text ?? ''),
        })),
        archived: beat.accepted !== undefined,
        reviewState: resolution.state,
        reviewSource: resolution.source,
        reviewStale: resolution.stale,
        reviewVoidState: resolution.voidState,
        ownState: context.entry === undefined ? null : context.entry.state,
        reviewLockedHash: resolution.lockedHash,
        reviewUpdatedAt: context.entry === undefined ? '' : context.entry.updatedAt,
        entityHash: context.entityHash,
        beatRev: context.beatRev,
        openNoteCount: context.openNoteCount,
        closedNoteCount: context.closedNoteCount,
    };
}
