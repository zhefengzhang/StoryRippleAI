/** 本章伏笔件的一次写回计划（纯函数·不碰盘·§十七 5）：只改那一行或删那一行，其余原样。
 *  使用时机：`POST /api/foreshadow` 的用例 `writeForeshadow` 按这份计划落盘（旧基线 `_post_api_foresh` 三个分支的对应实现）。
 *  限制：`op: 'status'` 只换件里的 `state` 字段（`progress` 的说明文字一字不动·md 那套行首标记字符已随载体退出）；
 *        `op: 'text'` 不得清空（要移除条目走 `delete`·旧基线同句）；
 *        守卫＝这一行的现值指纹（`rev` 空串＝不校·旧基线同口径），不符即 `conflict`（调用侧据此 409 或带 `force` 强写）；
 *        件里其余键（`_guide`／`chapter`／`updatedAt`）与其余条目原样带着走，不往旧条目添默认字段（§8.5）；
 *        立空账走 `seedForeshadowFile`（章件不在盘上时补一份·建书·建章那一步没走到的章）；
 *        入参的 `id` 可以缺（`op: 'seed'` 不指条目）：缺到这一层＝排一句「没给条目编号」（调用侧回 400·不静默）。 */
import type { ChapterForeshadowFile, ChapterForeshadowRow, ForeshadowState } from '@contracts';
import { nowStamp } from '@runtime/core';
import { foreshadowRowHash } from './foreshadowRowHash';

/** 章级伏笔件开头的 `_guide`（给创作侧看的写入方提示）：建书·建章种的种子件与这里立的空账共用一份。
 *  键名不是标识符·在件里用计算键写（`planBookCreate` 同一写法）。 */
export const foreshadowGuideText =
    '本章伏笔账：rows 每条带 id（F-N·本章内唯一）／content／setup／progress／state（open／advancing／closed／voided）。写入方＝剧情总监（落条目）与负责人（页面翻状态）。';

export interface ForeshadowWriteInput {
    /** 这一章伏笔件的件里原物（`readKindRaw` 读到的那份）。 */
    readonly file: ChapterForeshadowFile;
    /** 要动哪一条（`F-N`）·`op: 'seed'` 不指条目·可以不传。 */
    readonly id?: string | undefined;
    readonly op: 'status' | 'text' | 'delete' | 'seed';
    /** 翻状态时给（`op: 'status'`）。 */
    readonly state?: ForeshadowState | undefined;
    /** `op: 'text'` 的新条目文本。 */
    readonly content?: string | undefined;
    /** 页面内存里这一行的指纹（空串＝不校）。 */
    readonly rev: string;
}

export interface ForeshadowWritePlan {
    /** 非空＝这一笔落不下去（错误文案与旧基线同句）。 */
    readonly error: string;
    /** 行指纹不符＝这一笔是「覆盖别人」。 */
    readonly conflict: boolean;
    /** 这一行当前的内容指纹（409 时回给页面重取）。 */
    readonly nowHash: string;
    /** 改后的整件（落盘用·`error` 非空时是原样的拷贝）。 */
    readonly file: ChapterForeshadowFile;
    /** 改后的那一行（件里的形状·删除＝`null`）。 */
    readonly row: ChapterForeshadowRow | null;
}

/** 排一次伏笔写回：只动那一条条目，其余一字不动。 */
export function planForeshadowWrite(input: ForeshadowWriteInput): ForeshadowWritePlan {
    const rows = (input.file.rows ?? []).map((row) => ({ ...row }));
    const where = rows.findIndex((row) => row.id === input.id);
    const nextFile = (): ChapterForeshadowFile => ({ ...input.file, rows });
    if (input.id === undefined || input.id === '') {
        return { error: '没给条目编号（要改哪一条·F-N）', conflict: false, nowHash: '', file: nextFile(), row: null };
    }
    if (where < 0) {
        return { error: `没有伏笔 ${input.id}`, conflict: false, nowHash: '', file: nextFile(), row: null };
    }
    const hit = rows[where] as ChapterForeshadowRow;
    const nowHash = foreshadowRowHash(hit);
    const conflict = input.rev !== '' && input.rev !== nowHash;
    if (input.op === 'delete') {
        rows.splice(where, 1);
        return { error: '', conflict, nowHash, file: nextFile(), row: null };
    }
    if (input.op === 'text') {
        const content = (input.content ?? '').trim();
        if (content === '') {
            return {
                error: 'id 与 text 不得为空（要移除条目走 delete）',
                conflict,
                nowHash,
                file: nextFile(),
                row: null,
            };
        }
        hit.content = content;
    } else {
        hit.state = input.state ?? 'open';
    }
    return { error: '', conflict, nowHash, file: nextFile(), row: hit };
}

/** 给这一章立一份空的伏笔账（字段与建书·建章种的种子件一字不差）。落盘由调用侧做（备份与事件都在那一层）。
 *  `_guide` 不进契约（计算键·件里自背一段写入方提示）·所带的形状比契约那份多这一格。 */
export function seedForeshadowFile(chapter: string): ChapterForeshadowFile & { _guide: string } {
    /** 键名不是标识符·用计算键写进去（与 `planBookCreate` 里的种子件同一写法）。 */
    const guideKey = '_guide';
    return {
        [guideKey]: foreshadowGuideText,
        schemaVersion: 1,
        chapter,
        rows: [],
        updatedAt: nowStamp(),
    };
}
