/** 正文切片组装器＝把「正文件（带内联的验收判定）× 剧情件拍锚（拍上的判定往下继承）× 批注」拼成一片（纯函数·不读盘·§六）。
 *  使用时机：服务端 `features/prose` 按登记取好两份数据件后调这一处；页面只认切片的行形状。
 *  限制：段指纹一律现算（`digest(para.t)`）——正文件不再存 `h`；判定在段自己身上（`paras[].review`）；
 *        条目锁的指纹与现算不符＝作废（`reviewVoidState`）；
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

/** 一段的锚与拍上的判定（由剧情件算出·喂给投影器）。 */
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
    /** 本章批注（负作批注派生那一级·没传＝计数 0）。 */
    readonly notes?: readonly NoteRow[];
}

/** 拍→段锚表：`scenes[].beats[].paraIds` 的值就是 pid（§7.4）。 */
function anchorsByPara(design: ChapterDesignFile | null): Map<ParaId, ParaAnchor> {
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
            const beatEntry = beat.review;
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
    const anchors = anchorsByPara(sources.design);
    const notes = sources.notes ?? [];
    const rows: ProseRowView[] = [];
    let chars = 0;
    let index = 0;
    for (const para of sources.prose.paras) {
        index += 1;
        const anchor = anchors.get(toParaId(para.pid) ?? ('' as ParaId));
        const paraEntry = para.review;
        const pidForCounts = toParaId(para.pid) ?? ('' as ParaId);
        const noteCounts = countParaNotes(notes, pidForCounts, index);
        const row = projectProseRow(para, {
            paraIndex: index,
            beatId: anchor?.beatId ?? null,
            batchId: anchor?.batchId ?? null,
            paraEntry: paraEntry ?? null,
            beatEntry: anchor?.beatEntry ?? null,
            beatHash: anchor?.beatHash ?? null,
            beatArchived: anchor?.beatArchived ?? false,
            openNoteCount: noteCounts.open,
            closedNoteCount: noteCounts.closed,
        });
        if (row === null) {
            continue;
        }
        chars += Array.from(para.t).length;
        rows.push(row);
    }
    // 件里的 `stats` 是创作侧写的读数（件里原物可能缺格）：缺的格按现算补，别把整片读数拖成 NaN。
    const declared = sources.prose.stats;
    const stats = {
        chars: declared?.chars ?? chars,
        paras: declared?.paras ?? rows.length,
    };
    return {
        chapter: sources.chapter,
        title: sources.prose.title,
        rows,
        stats,
        rev: digest(sources.prose),
    };
}
