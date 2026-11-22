/** 件里原物（未套契约默认值）里的拍与台词定位——写回要在原物上改，只动点到的字段。
 *  使用时机：`planDesignBeatWrite`／`planDesignDialogueWrite` 排新件时。
 *  限制：这里不套默认值也不补字段（默认值只给读侧投影用·落盘添默认字段会把整件 diff 撑爆）；
 *        件里形状不合（`scenes` 不是数组等）＝当作没有，由调用侧回 404。 */
import type { DesignBeatFields, DesignDialogueFields } from '@contracts';

/** 件里原物的一层记录。 */
export type RawRecord = Record<string, unknown>;

/** 件里原物里存的标量取成字符串（不是字符串＝当作空·不拿对象的默认字串化充数）。 */
function scalarText(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

/** 在件里原物里找那一拍（`scenes[].beats[].id`·文档序）。找不到＝null。 */
export function findRawBeat(file: RawRecord, beatId: string): RawRecord | null {
    const scenes = Array.isArray(file['scenes']) ? (file['scenes'] as unknown[]) : [];
    for (const scene of scenes) {
        if (scene === null || typeof scene !== 'object') {
            continue;
        }
        const beats = (scene as RawRecord)['beats'];
        if (!Array.isArray(beats)) {
            continue;
        }
        for (const beat of beats) {
            if (beat !== null && typeof beat === 'object' && scalarText((beat as RawRecord)['id']) === beatId) {
                return beat as RawRecord;
            }
        }
    }
    return null;
}

/** 在一拍里找那一句台词（`dialogue[].did`）。找不到＝null。 */
export function findRawDialogue(beat: RawRecord, did: string): RawRecord | null {
    const lines = Array.isArray(beat['dialogue']) ? (beat['dialogue'] as unknown[]) : [];
    for (const line of lines) {
        if (line !== null && typeof line === 'object' && scalarText((line as RawRecord)['did']) === did) {
            return line as RawRecord;
        }
    }
    return null;
}

/** 把点到的几个拍字段落到原物上（旧 `_post_api_design_beat` 同口径：字符串落盘前 trim）。 */
export function applyBeatFields(beat: RawRecord, fields: DesignBeatFields): void {
    if (fields.title !== undefined) {
        beat['title'] = fields.title.trim();
    }
    if (fields.syn !== undefined) {
        beat['syn'] = fields.syn.trim();
    }
    if (fields.tension !== undefined) {
        beat['tension'] = fields.tension;
    }
    if (fields.actors !== undefined) {
        beat['actors'] = fields.actors.map((one) => one.trim()).filter((one) => one !== '');
    }
}

/** 把点到的几个台词字段落到原物上（旧 `_post_api_design_dialogue` 同口径）。 */
export function applyDialogueFields(line: RawRecord, fields: DesignDialogueFields): void {
    if (fields.line !== undefined) {
        line['line'] = fields.line.trim();
    }
    if (fields.speaker !== undefined) {
        line['speaker'] = fields.speaker.trim();
    }
    if (fields.to !== undefined) {
        line['to'] = fields.to.trim();
    }
    if (fields.manner !== undefined) {
        line['manner'] = fields.manner.trim();
    }
}
