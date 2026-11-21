/** 正文面投影器＝按 pid 把「正文 × 验收 × 批注 × 拍归属」联成一行（§8.2·无副作用的纯函数）。
 *  使用时机：切片 `prose` 的生成；新增一个关注点＝加一个切面文件＋这里加一行入参，正文件本身零改动。
 *  限制：不做 I/O、不读盘（数据由调用方按登记取好传进来）；行形状一次写全，投影循环里不增删属性（§十七 6）。 */
import {
    toContentHash,
    toParaId,
    type BatchId,
    type BeatId,
    type ContentHash,
    type DialogueScan,
    type ParaRow,
    type ProseRowView,
    type ReviewEntry,
} from '@contracts';
import { digest } from '@runtime/core';
import { resolveParaReviewState } from '@runtime/domain/review/resolveReviewState';

/** 投影一行正文所需的全部切面入参（调用方按登记取好·投影器不读盘）。 */
export interface ProseRowContext {
    /** ¶ 显示序数（文档顺序·可随删段漂移）。 */
    paraIndex: number;
    beatId: BeatId | null;
    batchId: BatchId | null;
    /** 验收切面按 pid 取到的条目（没有＝未显式判定）。 */
    paraEntry?: ReviewEntry;
    /** 所属拍的显式判定（段的第二级继承源）。 */
    beatEntry?: ReviewEntry;
    /** 所属拍的当前审查面指纹（拍条目的锁比它·不比段指纹）。 */
    beatHash?: ContentHash;
    beatArchived: boolean;
    openNoteCount: number;
    closedNoteCount: number;
    dialogues: DialogueScan[];
}

/** 返回 null＝这一段的 `pid` 不合身份口径，不进视图（记日志由调用方负责）。 */
export function projectProseRow(para: ParaRow, context: ProseRowContext): ProseRowView | null {
    const paraId = toParaId(para.pid);
    if (paraId === null) {
        return null;
    }
    // 段指纹一律现算：验收条目锁的是「判定那一刻」的指纹，现算与锁定的不符即作废（§四 原则 5）。
    const currentHash: ContentHash = digest(para.t);
    const storedHash: ContentHash | null = toContentHash(para.h);
    const resolution = resolveParaReviewState({
        currentHash,
        ...(context.paraEntry !== undefined ? { paraEntry: context.paraEntry } : {}),
        ...(context.beatEntry !== undefined ? { beatEntry: context.beatEntry } : {}),
        ...(context.beatHash !== undefined ? { beatHash: context.beatHash } : {}),
        beatArchived: context.beatArchived,
        openNoteCount: context.openNoteCount,
        closedNoteCount: context.closedNoteCount,
    });
    return {
        paraIndex: context.paraIndex,
        paraId,
        text: para.t,
        hash: currentHash,
        beatId: context.beatId,
        batchId: context.batchId,
        reviewState: resolution.state,
        reviewSource: resolution.source,
        reviewStale: resolution.stale,
        reviewVoidState: resolution.voidState,
        reviewLockedHash: resolution.lockedHash,
        ownState: context.paraEntry?.state ?? null,
        storedHash,
        hashDrift: storedHash !== null && storedHash !== currentHash,
        openNoteCount: context.openNoteCount,
        closedNoteCount: context.closedNoteCount,
        dialogues: context.dialogues,
    };
}
