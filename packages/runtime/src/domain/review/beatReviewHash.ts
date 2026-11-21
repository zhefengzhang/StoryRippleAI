/** 拍级审查面指纹＝标题＋梗概＋台本台词（旧基线 `beat_review_hash` 同一把尺）。
 *  使用时机：写拍判定条目时锁、读条目时比；正文面段的第二级继承也要比它（那一拍的判定被改后不往段上传）。
 *  限制：`paraIds`／`tension` 不进指纹——落笔时给拍加 ¶ 锁、调张力不该把已验收的拍打回待验收；
 *        台词的 `line` 缺失时退 `text`（早期写法）；字段顺序与分隔符照旧基线（`|` 连字段、`
` 连行）。 */
import type { BeatRow, ContentHash } from '@contracts';
import { digest } from '@runtime/core';

/** 一行台本的指纹料（`did|speaker|to|manner|台词`）。 */
function dialoguePart(beat: BeatRow, index: number): string {
    const d = beat.dialogue[index]!;
    return [d.did, d.speaker, d.to, d.manner, d.line || d.text || ''].join('|');
}

/** 这一拍的审查面指纹。 */
export function beatReviewHash(beat: BeatRow): ContentHash {
    const parts: string[] = [beat.title || '', beat.syn || ''];
    for (let i = 0; i < beat.dialogue.length; i += 1) {
        parts.push(dialoguePart(beat, i));
    }
    return digest(parts.join('\n'));
}
