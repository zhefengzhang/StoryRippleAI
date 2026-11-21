/** 候选归一＝骨架面画得出的字段与上限（旧基线 `platform_data.py:848 _sk_option` 同口径）。
 *  使用时机：骨架切片投影时逐份候选过一遍；写回选型后回候选也走这一份。
 *  限制：一屏最多 8 份候选、单份最多 40 拍（再多负责人就比不动·防手抄进整章正文）；
 *        张力只收 0–5，候选自己没给张力就退回从拍里取；字段按上限截断，不静默丢整份。 */
import type { SkeletonBeatView, SkeletonOptionView } from '@contracts';

/** 一屏最多摆 8 份候选（旧 `SKELETON_MAX`）。 */
export const skeletonMaxOptions = 8;
/** 单份候选最多留 40 拍（旧 `SKELETON_BEATS_MAX`）。 */
export const skeletonBeatsMax = 40;
const idMax = 12;
const beatIdMax = 16;
const titleMax = 120;
const synMax = 600;
const proseFieldMax = 800;
const hookMax = 400;
const riskMax = 600;
const termMax = 40;
const termsMax = 12;

/** 张力读数：非数＝null，越界钳到 0–5（旧 `_num` 同口径）。 */
function tensionOf(raw: unknown): number | null {
    const value = typeof raw === 'number' ? raw : Number(typeof raw === 'string' ? raw.trim() : Number.NaN);
    if (!Number.isFinite(value)) {
        return null;
    }
    return Math.max(0, Math.min(5, value));
}

function clip(value: unknown, max: number): string {
    if (typeof value === 'string') {
        return value.slice(0, max);
    }
    if (typeof value === 'number') {
        return String(value).slice(0, max);
    }
    return '';
}

/** 一份候选的归一（不是对象＝null·由调用侧跳过）。入参取 `unknown`：旧件里同一字段可能缺失或写成别的形状。 */
export function normalizeSkeletonOption(raw: unknown, index: number): SkeletonOptionView | null {
    if (typeof raw !== 'object' || raw === null) {
        return null;
    }
    const row = raw as Record<string, unknown>;
    const rawBeats = Array.isArray(row.beats) ? row.beats : [];
    const beats: SkeletonBeatView[] = [];
    for (const beat of rawBeats) {
        if (typeof beat !== 'object' || beat === null) {
            continue;
        }
        const b = beat as Record<string, unknown>;
        beats.push({
            id: clip(b.id, beatIdMax),
            title: clip(b.title, titleMax),
            syn: clip(b.syn, synMax),
            tension: tensionOf(b.tension),
        });
        if (beats.length >= skeletonBeatsMax) {
            break;
        }
    }
    const rawTension = Array.isArray(row.tension) ? row.tension : [];
    const tension: number[] = [];
    for (const value of rawTension) {
        const num = tensionOf(value);
        if (num !== null) {
            tension.push(num);
        }
        if (tension.length >= skeletonBeatsMax) {
            break;
        }
    }
    const filled =
        tension.length === 0
            ? beats.map((beat) => beat.tension).filter((value): value is number => value !== null)
            : tension;
    const rawTerms = Array.isArray(row.newTerms) ? row.newTerms : [];
    const newTerms: string[] = [];
    for (const term of rawTerms) {
        const text = (typeof term === 'string' ? term : clip((term as Record<string, unknown>).term, termMax)).trim();
        if (text === '') {
            continue;
        }
        newTerms.push(text.slice(0, termMax));
        if (newTerms.length >= termsMax) {
            break;
        }
    }
    const rawId = clip(row.id, idMax).trim();
    return {
        id: rawId === '' ? `A${index + 1}` : rawId,
        title: clip(row.title, titleMax),
        angle: clip(row.angle, proseFieldMax),
        winBy: clip(row.winBy, proseFieldMax),
        hook: clip(row.hook, hookMax),
        risk: clip(row.risk, riskMax),
        tension: filled,
        beats,
        newTerms,
    };
}
