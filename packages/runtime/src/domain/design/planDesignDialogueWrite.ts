/** 改一句台词（原句／说话人／对谁说／怎么说）的写回排布（纯函数·旧 `_post_api_design_dialogue` 同口径）。
 *  使用时机：`features/design` 拿到入参与件里原物后调这里。
 *  限制：锁的是**整拍**指纹（旧 `_rev_bad(body, digest(beat))` 同位·不是单句）——同一拍里改哪句都算这一拍被改过；
 *        原句不能清空（旧句「台词原句不能清空（要删句走设计件侧）」·删句归剧情总监写设计件，页面不做）。 */
import type { ContentHash, DesignDialogueFields } from '@contracts';
import { applyDialogueFields, findRawBeat, findRawDialogue, type RawRecord } from './rawBeatLookup';
import type { DesignWritePlan } from './planDesignBeatWrite';

export interface DesignDialogueWriteInput {
    readonly raw: RawRecord;
    /** 所在拍的现值指纹（按契约视图现算·与切片行的 `beatRev` 同一把尺）。 */
    readonly nowRev: ContentHash;
    readonly beatId: string;
    readonly did: string;
    readonly fields: DesignDialogueFields;
    readonly rev: string;
}

export function planDesignDialogueWrite(input: DesignDialogueWriteInput): DesignWritePlan {
    const stop = (error: string, status: number = 400): DesignWritePlan => ({
        error,
        status,
        conflict: false,
        nowRev: input.nowRev,
        file: null,
    });
    if (input.beatId === '' || input.did === '' || Object.keys(input.fields).length === 0) {
        return stop('name/beatId/did/fields 不合法');
    }
    if (input.fields.line !== undefined && input.fields.line.trim() === '') {
        return stop('台词原句不能清空（要删句走设计件侧）');
    }
    const beat = findRawBeat(input.raw, input.beatId);
    const item = beat === null ? null : findRawDialogue(beat, input.did);
    if (item === null) {
        return stop(`拍 ${input.beatId} 里没有台词句 ${input.did}`, 404);
    }
    const next: RawRecord = structuredClone(input.raw);
    const nextBeat = findRawBeat(next, input.beatId);
    const nextItem = nextBeat === null ? null : findRawDialogue(nextBeat, input.did);
    if (nextItem === null) {
        return stop(`拍 ${input.beatId} 里没有台词句 ${input.did}`, 404);
    }
    applyDialogueFields(nextItem, input.fields);
    return {
        error: '',
        status: 200,
        conflict: input.rev !== '' && input.rev !== input.nowRev,
        nowRev: input.nowRev,
        file: next,
    };
}
