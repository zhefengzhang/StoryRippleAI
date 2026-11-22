/** 一拍的回件详情（改台词时按需取·台词不进逐拍列表·§十七 5 载荷有界）。
 *  使用时机：`GET /api/beatdialogue` 的投影。
 *  限制：早期件里台词原句存的是 `text`——`line` 给归一后的值（编辑框放这个），`storedLine` 给件里 `line` 字段的原值
 *        （空＝这一句原先只有 `text`·写回后件里会多一个 `line` 键·与旧平台同一落法）；
 *        找不到那一拍＝回 null（调用侧 404）。 */
import type { BeatDialogueSlice, ChapterDesignFile, ChapterName } from '@contracts';
import { digest } from '@runtime/core';

export interface BeatDialogueSources {
    readonly chapter: ChapterName;
    /** 剧情件（按契约视图读·默认值已套上）。 */
    readonly design: ChapterDesignFile;
    readonly beatId: string;
}

export function assembleBeatDialogue(sources: BeatDialogueSources): BeatDialogueSlice | null {
    for (const scene of sources.design.scenes) {
        for (const beat of scene.beats) {
            if (String(beat.id) !== sources.beatId) {
                continue;
            }
            return {
                chapter: sources.chapter,
                beatId: sources.beatId,
                title: beat.title,
                syn: beat.syn,
                tension: beat.tension ?? null,
                actors: [...beat.actors],
                beatRev: digest(beat),
                rows: beat.dialogue.map((line) => {
                    const stored = line.line;
                    const legacy = typeof line.text === 'string' ? line.text : '';
                    return {
                        did: line.did,
                        speaker: line.speaker,
                        to: line.to,
                        manner: line.manner,
                        line: stored === '' ? legacy : stored,
                        storedLine: stored,
                    };
                }),
            };
        }
    }
    return null;
}
