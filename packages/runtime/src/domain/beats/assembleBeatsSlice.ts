/** 剧情切片组装器＝把「剧情件逐拍 × 验收切面 × 批注计数 × 骨架批名」拼成一片（纯函数·不读盘·§六）。
 *  使用时机：服务端 `features/beats` 按登记取好数据件后调这一处；页面只认切片的行形状。
 *  限制：拍指纹一律现算（与旧基线 `bhash` 同一把尺）；缺验收件／缺骨架件＝按空算，不报错；
 *        行顺序＝剧情件里 `scenes[].beats[]` 的文档序（拍号是位置标识·不重排·§0.1）。 */
import type {
    BeatsSlice,
    BeatRowView,
    ChapterDesignFile,
    ChapterName,
    ChapterNotesFile,
    ChapterReviewFile,
    ChapterSkeletonFile,
} from '@contracts';
import { digest } from '@runtime/core';
import { countBeatNotes } from '@runtime/domain/notes/noteHitsPara';
import { beatReviewHash } from '@runtime/domain/review/beatReviewHash';
import { projectBeatRow } from './projectBeatRow';

/** 组装一片所需的入参（调用方按登记取好·缺件传 null／空表）。 */
export interface BeatsSliceSources {
    readonly chapter: ChapterName;
    readonly design: ChapterDesignFile;
    readonly review: ChapterReviewFile | null;
    readonly notes: ChapterNotesFile;
    readonly skeleton: ChapterSkeletonFile | null;
}

/** 批名表：骨架件的 `batches[]` 按批号取（旧剧情面的批名来源）。 */
function batchNamesById(skeleton: ChapterSkeletonFile | null): Map<string, string> {
    const names = new Map<string, string>();
    if (skeleton === null) {
        return names;
    }
    for (const batch of skeleton.batches) {
        names.set(String(batch.id), batch.name || batch.label || '');
    }
    return names;
}

/** 组装剧情切片（`rev`＝剧情件规范指纹·写回守卫用它）。 */
export function assembleBeatsSlice(sources: BeatsSliceSources): BeatsSlice {
    const batchNames = batchNamesById(sources.skeleton);
    const rows: BeatRowView[] = [];
    for (const scene of sources.design.scenes) {
        for (const beat of scene.beats) {
            const entityHash = beatReviewHash(beat);
            const beatRev = digest(beat);
            const entry = sources.review?.beat[String(beat.id)];
            const counts = countBeatNotes(sources.notes, String(beat.id), beat.paraIds.map(String));
            const row = projectBeatRow(beat, {
                scene,
                batchName: batchNames.get(String(beat.id.split('.')[0] ?? '')) ?? '',
                ...(entry === undefined ? {} : { entry }),
                entityHash,
                beatRev,
                openNoteCount: counts.open,
                closedNoteCount: counts.closed,
            });
            if (row === null) {
                continue;
            }
            rows.push(row);
        }
    }
    return {
        chapter: sources.chapter,
        designState: Boolean(sources.design.designState),
        rows,
        rev: digest(sources.design),
    };
}
