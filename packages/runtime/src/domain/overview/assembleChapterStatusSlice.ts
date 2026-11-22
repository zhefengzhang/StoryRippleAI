/** 章况总览组装器＝逐章调正文／剧情／流程三片装配器，把行收成一行读数（纯函数·不读盘·§六）。
 *  使用时机：服务端 `features/overview` 按登记取好每章六件后调这一处。
 *  限制：计数一律从装配出来的行数（与逐章界面同一个来源·§十七 3）；状态件的 `token` 只引用不重算；
 *        缺件＝该章该类 0 行并在 `files` 里标出来，不报错。 */
import type {
    ChapterDesignFile,
    ChapterFilesPresence,
    ChapterFlowFile,
    ChapterName,
    ChapterProseFile,
    ChapterReviewFile,
    ChapterStateFile,
    ChapterStatusRow,
    ChapterStatusSlice,
    ChapterStatusTotals,
    NoteRow,
} from '@contracts';
import { isOpenNote } from '@contracts';
import { digest } from '@runtime/core';
import { assembleBeatsSlice } from '@runtime/domain/beats/assembleBeatsSlice';
import { assembleFlowSlice } from '@runtime/domain/flow/assembleFlowSlice';
import { assembleProseSlice } from '@runtime/domain/prose/assembleProseSlice';

/** 一章的入参（调用方按登记取好·缺件传 null／空表）。 */
export interface ChapterStatusSource {
    readonly chapter: ChapterName;
    readonly prose: ChapterProseFile | null;
    readonly design: ChapterDesignFile | null;
    readonly review: ChapterReviewFile | null;
    /** 批注件：null＝件不在位（在位但空＝空数组·六件在位的标记看这个，不看条数）。 */
    readonly notes: NoteRow[] | null;
    readonly flow: ChapterFlowFile | null;
    readonly state: ChapterStateFile | null;
}

export interface ChapterStatusSources {
    readonly chapters: readonly ChapterStatusSource[];
}

function emptyTotals(): ChapterStatusTotals {
    return {
        chapters: 0,
        paras: 0,
        chars: 0,
        beats: 0,
        judged: 0,
        pending: 0,
        voidCount: 0,
        openNotes: 0,
        flowOpen: 0,
    };
}

function presenceOf(source: ChapterStatusSource): ChapterFilesPresence {
    return {
        body: source.prose !== null,
        design: source.design !== null,
        review: source.review !== null,
        note: source.notes !== null,
        flow: source.flow !== null,
        state: source.state !== null,
    };
}

/** 一处的判定分布（段行与拍行共用·生效态口径与验收台账同一套）。 */
function tallyOf(rows: readonly { ownState: 'ok' | 'no' | null; reviewState: string; reviewStale: boolean }[]): {
    judged: number;
    pending: number;
    voidCount: number;
    archived: number;
    processing: number;
} {
    const tally = { judged: 0, pending: 0, voidCount: 0, archived: 0, processing: 0 };
    for (const row of rows) {
        if (row.ownState !== null) {
            tally.judged += 1;
        }
        if (row.reviewState === 'pending') {
            tally.pending += 1;
        } else if (row.reviewState === 'legacy') {
            tally.archived += 1;
        } else if (row.reviewState === 'processing') {
            tally.processing += 1;
        }
        if (row.reviewStale) {
            tally.voidCount += 1;
        }
    }
    return tally;
}

export function assembleChapterStatusSlice(sources: ChapterStatusSources): ChapterStatusSlice {
    const rows: ChapterStatusRow[] = [];
    const totals = emptyTotals();

    for (const source of sources.chapters) {
        const noteRows = source.notes ?? [];
        const proseRows =
            source.prose === null
                ? []
                : assembleProseSlice({
                      chapter: source.chapter,
                      prose: source.prose,
                      design: source.design,
                      review: source.review,
                      notes: noteRows,
                  }).rows;
        const beatRows =
            source.design === null
                ? []
                : assembleBeatsSlice({
                      chapter: source.chapter,
                      design: source.design,
                      review: source.review,
                      notes: noteRows,
                      skeleton: null,
                  }).rows;

        const paraTally = tallyOf(proseRows);
        const beatTally = tallyOf(beatRows);
        let chars = 0;
        for (const row of proseRows) {
            chars += row.text.length;
        }

        let openNotes = 0;
        for (const note of noteRows) {
            if (isOpenNote(note)) {
                openNotes += 1;
            }
        }

        const flow = source.flow === null ? null : assembleFlowSlice({ chapter: source.chapter, flow: source.flow });
        const token = source.state?.token;

        const row: ChapterStatusRow = {
            chapter: source.chapter,
            paras: proseRows.length,
            chars,
            beats: beatRows.length,
            judged: paraTally.judged + beatTally.judged,
            pending: paraTally.pending + beatTally.pending,
            voidCount: paraTally.voidCount + beatTally.voidCount,
            archived: paraTally.archived + beatTally.archived,
            processing: paraTally.processing + beatTally.processing,
            openNotes,
            closedNotes: noteRows.length - openNotes,
            flowOpen: flow?.openTasks ?? 0,
            flowUnknown: flow?.unknownTasks ?? 0,
            flowArchived: flow?.archived ?? false,
            tokenBeats: token?.beats ?? null,
            tokenDelivered: token?.delivered ?? null,
            tokenUpdatedAt: token?.updatedAt ?? '',
            stateUpdatedAt: source.state?.updatedAt ?? '',
            files: presenceOf(source),
        };
        rows.push(row);

        totals.chapters += 1;
        totals.paras += row.paras;
        totals.chars += row.chars;
        totals.beats += row.beats;
        totals.judged += row.judged;
        totals.pending += row.pending;
        totals.voidCount += row.voidCount;
        totals.openNotes += row.openNotes;
        totals.flowOpen += row.flowOpen;
    }

    return {
        rows,
        totals,
        rev: digest(
            rows.map((row) => [row.chapter, row.paras, row.chars, row.beats, row.judged, row.pending, row.voidCount])
        ),
    };
}
