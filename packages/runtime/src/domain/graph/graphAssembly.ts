/** 装配层＝把切片折成“每条都说得清为什么在”的载荷：说得清的全给，说不清的挡下，
 *  **挡下的一律进 `stats.omittedBy` 与 `notes`（列类别、条数与名字）**——只减不报会把“没给”读成“没有”。
 *  使用时机：`queryGraph` 在 `markRelevance` 之后调一次（CLI／`GET /api/graph`／测试台同一份）。
 *  限制：不做体量裁剪（负责人定：预算不是一条维度，信息是否正确才是）；本层不读盘、不打分，只判“有没有理由”。
 *        `truncated` 现在表示“有条目被挡下”，不是“装不下”。
 *        节点与边不过这道闸：它们就是这次查询要的邻域（`depth` 才是它们的旋钮）。 */
import type { GraphMode, GraphSlice } from '@contracts';
import { labelOfBeat, labelOfDialogue, labelOfFact } from './graphLabels';

/** 一类一条 note：列 4 个名字＋「…等 N 项」（防 notes 自己胖）。 */
function noteFor(category: string, names: string[]): string {
    const head = names.slice(0, 4).join('、');
    const more = names.length > 4 ? `…等 ${names.length} 项` : '';
    return `挡下 ${category} ${names.length} 项（说不清为什么是它）：${head}${more}`;
}

/** 说得清“为什么是它”：`via:` 只说“它在邻域／在这一章出场”，不算命中；
 *  章模式例外——“在这一章出场”就是章模式的理由，整章内容靠它留下。 */
function explainedOf(mode: GraphMode): (one: { matchedBy: string[] }) => boolean {
    return (one) =>
        one.matchedBy.some((tag) => !tag.startsWith('via:')) || (mode === 'chapter' && one.matchedBy.length > 0);
}

/** 按理由装配切片（无额度参数）：说清的全给，说不清的挡下并记账。 */
export function assembleExplained(slice: GraphSlice, mode: GraphMode): GraphSlice {
    const explained = explainedOf(mode);
    const factDrops: string[] = [];
    const factsByEntity: GraphSlice['factsByEntity'] = {};
    for (const [entityId, list] of Object.entries(slice.factsByEntity)) {
        const kept = list.filter((one) => explained(one));
        factDrops.push(...list.filter((one) => !explained(one)).map((one) => labelOfFact(entityId, one)));
        if (kept.length > 0) {
            factsByEntity[entityId] = kept;
        }
    }

    const dropped: Record<string, string[]> = {
        节点: [],
        边: [],
        拍: slice.beats.filter((one) => !explained(one)).map(labelOfBeat),
        台词: slice.dialogues.filter((one) => !explained(one)).map(labelOfDialogue),
        事实: factDrops,
    };
    const kept: GraphSlice = {
        ...slice,
        beats: slice.beats.filter((one) => explained(one)),
        dialogues: slice.dialogues.filter((one) => explained(one)),
        factsByEntity,
    };

    const notes = [...kept.notes];
    const omittedBy: Record<string, number> = {};
    let droppedTotal = 0;
    for (const [category, names] of Object.entries(dropped)) {
        if (names.length === 0) {
            continue;
        }
        omittedBy[category] = names.length;
        droppedTotal += names.length;
        notes.push(noteFor(category, names));
    }
    return {
        ...kept,
        notes,
        truncated: slice.truncated || droppedTotal > 0,
        stats: { ...slice.stats, omitted: slice.stats.omitted + droppedTotal, omittedBy },
    };
}
