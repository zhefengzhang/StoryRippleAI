/** 正文切片组装器＝把「正文件 × 剧情件拍锚 × 验收切面」拼成一片（纯函数·不读盘·§六）。
 *  使用时机：服务端 `features/prose` 按登记取好三份数据件后调这一处；页面只认切片的行形状。
 *  限制：段指纹一律现算（`digest(para.t)`），件里写的 `h` 只作对照——两者不符＝`hashDrift`，
 *        验收条目锁的指纹与现算不符＝作废（`reviewVoidState`）；引文归属扫描归 P3（本期 `dialogues` 只给空数组）。
 *        行形状一次写全，循环里不增删属性（§十七 6）。 */
import {
    toBatchId,
    toBeatId,
    toParaId,
    type BatchId,
    type BeatId,
    type ChapterDesignFile,
    type ChapterName,
    type ChapterProseFile,
    type ChapterReviewFile,
    type ContentHash,
    type NoteRow,
    type ParaId,
    type ProseRowView,
    type ProseSlice,
    type ReviewEntry,
} from '@contracts';
import { digest } from '@runtime/core';
import { countParaNotes } from '@runtime/domain/notes/noteHitsPara';
import { beatReviewHash } from '@runtime/domain/review/beatReviewHash';
import { projectProseRow } from './projectProseRow';

/** 一段的锚与切面（由剧情件与验收件算出·喂给投影器）。 */
interface ParaAnchor {
    beatId: BeatId | null;
    batchId: BatchId | null;
    beatEntry: ReviewEntry | undefined;
    /** 所属拍的当前审查面指纹（拍条目的锁比它·旧基线同一口径）。 */
    beatHash: ContentHash | undefined;
    beatArchived: boolean;
}
/** 组装一片所需的入参（调用方按登记取好·缺件传 null·投影器不读盘）。 */
export interface ProseSliceSources {
    readonly chapter: ChapterName;
    readonly prose: ChapterProseFile;
    readonly design: ChapterDesignFile | null;
    readonly review: ChapterReviewFile | null;
    /** 本章批注（负作批注派生那一级·没传＝计数 0）。 */
    readonly notes?: readonly NoteRow[];
}

/** 拍→段锚表：`scenes[].beats[].paraIds` 的值就是 pid（§7.4）。 */
function anchorsByPara(design: ChapterDesignFile | null, review: ChapterReviewFile | null): Map<ParaId, ParaAnchor> {
    const table = new Map<ParaId, ParaAnchor>();
    if (design === null) {
        return table;
    }
    for (const scene of design.scenes) {
        for (const beat of scene.beats) {
            const beatId = toBeatId(beat.id);
            if (beatId === null) {
                continue;
            }
            const batchId = toBatchId(beatId.split('.')[0] ?? '');
            const beatEntry = review !== null ? review.beat[beatId] : undefined;
            const beatHash = beatEntry !== undefined ? beatReviewHash(beat) : undefined;
            for (const raw of beat.paraIds) {
                const paraId = toParaId(raw);
                if (paraId === null || table.has(paraId)) {
                    continue;
                }
                table.set(paraId, {
                    beatId,
                    batchId,
                    beatEntry,
                    beatHash,
                    beatArchived: beat.accepted !== undefined,
                });
            }
        }
    }
    return table;
}

/** 组装正文切片（`rows` 按文档序·`rev`＝整片正文件的规范指纹·写回守卫用它）。 */
export function assembleProseSlice(sources: ProseSliceSources): ProseSlice {
    const anchors = anchorsByPara(sources.design, sources.review);
    const notes = sources.notes ?? [];
    const paraEntries = sources.review?.para ?? {};
    const rows: ProseRowView[] = [];
    let chars = 0;
    let index = 0;
    for (const para of sources.prose.paras) {
        index += 1;
        const anchor = anchors.get(toParaId(para.pid) ?? ('' as ParaId));
        const paraEntry = paraEntries[para.pid];
        const pidForCounts = toParaId(para.pid) ?? ('' as ParaId);
        const noteCounts = countParaNotes(notes, pidForCounts, index);
        const row = projectProseRow(para, {
            paraIndex: index,
            beatId: anchor?.beatId ?? null,
            batchId: anchor?.batchId ?? null,
            ...(paraEntry === undefined ? {} : { paraEntry }),
            ...(anchor?.beatEntry === undefined ? {} : { beatEntry: anchor.beatEntry }),
            ...(anchor?.beatHash === undefined ? {} : { beatHash: anchor.beatHash }),
            beatArchived: anchor?.beatArchived ?? false,
            openNoteCount: noteCounts.open,
            closedNoteCount: noteCounts.closed,
            dialogues: [],
        });
        if (row === null) {
            continue;
        }
        chars += para.t.length;
        rows.push(row);
    }
    const declared = sources.prose.stats;
    const stats = declared ?? { chars, paras: rows.length, dlg: 0, inner: 0 };
    return {
        chapter: sources.chapter,
        title: sources.prose.title,
        rows,
        stats,
        rev: digest(sources.prose),
    };
}
