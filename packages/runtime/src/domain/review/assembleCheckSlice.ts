/** 验收台账组装器＝把正文切片与剧情切片里已解析的判定汇成一片（纯函数·不读盘·§六）。
 *  使用时机：服务端 `features/review` 取两面切片后调这一处；界面只认台账行的形状。
 *  限制：这里不重算生效态（生效态只在 `resolveReviewState` 一处·§十七 3）；判定时刻从验收件里的条目取，
 *        没有显式条目＝空串；行序＝先段（文档序）后拍（文档序），界面按 kind 分组呈。 */
import type {
    BeatsSlice,
    ChapterName,
    ChapterReviewFile,
    CheckCounts,
    CheckRowView,
    CheckSlice,
    CheckSourceRow,
    ProseSlice,
    ReviewSource,
} from '@contracts';
import { digest } from '@runtime/core';

/** 组装台账一片所需的入参（两面切片已由各自组装器算好·验收件只用来取判定时刻）。 */
export interface CheckSliceSources {
    readonly chapter: ChapterName;
    /** 两面可以缺一（这一章还没正文件或还没剧情件）＝那一边无行。 */
    readonly prose: ProseSlice | null;
    readonly beats: BeatsSlice | null;
    readonly review: ChapterReviewFile | null;
}

/** 节选：台账里认出是哪一处就够，长文不在这里摊全。 */
function excerptOf(text: string, limit: number): string {
    const flat = text.replace(/\s+/g, ' ').trim();
    return flat.length <= limit ? flat : `${flat.slice(0, limit)}…`;
}

/** 一次遍历算全的计数（对象形状一次写全·循环里不增删属性·§十七 6）。 */
function emptyCounts(): CheckCounts {
    return {
        paras: 0,
        beats: 0,
        judgedParas: 0,
        judgedBeats: 0,
        pendingParas: 0,
        pendingBeats: 0,
        voidCount: 0,
        archivedParas: 0,
        archivedBeats: 0,
    };
}

const sourceOrder: readonly ReviewSource[] = ['explicit', 'beatInherit', 'legacyArchived', 'noteDerived', 'none'];

export function assembleCheckSlice(sources: CheckSliceSources): CheckSlice {
    const review = sources.review;
    const rows: CheckRowView[] = [];
    const counts = emptyCounts();
    const sourceTally = new Map<ReviewSource, number>();

    for (const row of sources.prose?.rows ?? []) {
        counts.paras += 1;
        if (row.ownState !== null) {
            counts.judgedParas += 1;
        }
        if (row.reviewState === 'pending') {
            counts.pendingParas += 1;
        }
        if (row.reviewStale) {
            counts.voidCount += 1;
        }
        if (row.reviewState === 'legacy') {
            counts.archivedParas += 1;
        }
        sourceTally.set(row.reviewSource, (sourceTally.get(row.reviewSource) ?? 0) + 1);
        rows.push({
            kind: 'para',
            ident: row.paraId,
            label: `第${row.paraIndex}段 ${row.paraId}`,
            at: row.beatId ?? '',
            excerpt: excerptOf(row.text, 90),
            ownState: row.ownState,
            effectiveState: row.reviewState,
            source: row.reviewSource,
            stale: row.reviewStale,
            voidState: row.reviewVoidState,
            entityHash: row.hash,
            lockedHash: row.reviewLockedHash,
            updatedAt: review?.para[row.paraId]?.updatedAt ?? '',
        });
    }

    for (const row of sources.beats?.rows ?? []) {
        counts.beats += 1;
        if (row.ownState !== null) {
            counts.judgedBeats += 1;
        }
        if (row.reviewState === 'pending') {
            counts.pendingBeats += 1;
        }
        if (row.reviewStale) {
            counts.voidCount += 1;
        }
        if (row.reviewState === 'legacy') {
            counts.archivedBeats += 1;
        }
        sourceTally.set(row.reviewSource, (sourceTally.get(row.reviewSource) ?? 0) + 1);
        rows.push({
            kind: 'beat',
            ident: row.beatId,
            label: `${row.beatId} ${row.title || '（无题）'}`,
            at: row.batchName || row.batchId,
            excerpt: excerptOf(row.syn, 90),
            ownState: row.ownState,
            effectiveState: row.reviewState,
            source: row.reviewSource,
            stale: row.reviewStale,
            voidState: row.reviewVoidState,
            entityHash: row.entityHash,
            lockedHash: row.reviewLockedHash,
            updatedAt: review?.beat[row.beatId]?.updatedAt ?? '',
        });
    }

    const sourceCounts: CheckSourceRow[] = sourceOrder
        .filter((source) => sourceTally.has(source))
        .map((source) => ({ source, count: sourceTally.get(source) ?? 0 }));

    return {
        chapter: sources.chapter,
        rows,
        counts,
        sourceCounts,
        rev: digest({ prose: sources.prose?.rev ?? '', beats: sources.beats?.rev ?? '' }),
    };
}
