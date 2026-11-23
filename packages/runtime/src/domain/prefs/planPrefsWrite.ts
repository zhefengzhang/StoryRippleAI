/** 偏好档的写回＝排一次「按块写」的落盘计划（旧基线 `tools/viz_server.py:1347 _post_api_prefs` 是整文件重写无守卫·
 *  新平台按判 2 改：每一块各锁各的（块指纹＝这一块在件里的原物现算·读侧 `GET /api/prefs` 的块视图 `h` 就是它），
 *  页面把编辑后的节与块交回来，端口只把真变了的那几块换下去·没动的块连字节都不改）。
 *  使用时机：`POST /api/prefs` 的处理器（用例名 `writePrefsBlocks`）；`assemblePrefsSlice` 也调 `prefBlockHash` 给页面算 `h`（同一处算·这一处比）。
 *  限制：纯函数（不碰盘）·件级还有一道 `rev`（这份件的现值指纹）兜底：节与块的数目对不上（页面上加了／删了／改了一节的标题）＝
 *        退回整份节结构替换·那时只认件级指纹。 */
import type { PrefBlock, PrefsFile, PrefSection } from '@contracts';
import { digest } from '@runtime/core';

/** 一块的指纹＝这一块在件里的原物现算（读侧与写侧都调这一处·判 2 那条「同源」在这一处收口）。 */
export function prefBlockHash(block: PrefBlock): string {
    return digest(block);
}

export interface PrefsWritePlanInput {
    /** 件里原物（`readKindRaw`·不是套过契约默认值的投影）。 */
    readonly current: PrefsFile;
    /** 页面编辑后的节与块（件形）。 */
    readonly sections: readonly PrefSection[];
    /** 每一块的现值指纹·按「节序×块序」展平（页面从切片上的 `h` 抄回来）。 */
    readonly blockRevs: readonly string[];
    /** 这份件的现值指纹（切片上的 `rev`）。 */
    readonly rev: string;
}

export interface PrefsWritePlan {
    /** 非空＝这一笔落不下去（400 类）。 */
    readonly error: string;
    /** 指纹不符＝这一笔是「覆盖别人」（调用侧定：不带 `force` 就 409）。 */
    readonly conflict: boolean;
    /** 冲突落在哪一块／哪一层（409 文案用）。 */
    readonly conflictLabel: string;
    /** 冲突那一头的现值指纹（409 回给页面重取用）。 */
    readonly nowHash: string;
    /** 排好的新件（`error` 那种情款才是 null；冲突时也照样排出，放不放由调用侧定）。 */
    readonly file: PrefsFile | null;
    /** 真落下去的块数与没动的块数。 */
    readonly written: number;
    readonly skipped: number;
}

/** 节与块的数目与标题都对得上＝能逐块比；对不上＝这一笔只能按整份节结构替换。 */
function sameShape(current: readonly PrefSection[], incoming: readonly PrefSection[]): boolean {
    return (
        current.length === incoming.length &&
        current.every((section, at) => {
            const other = incoming[at];
            return (
                other !== undefined && other.title === section.title && other.blocks.length === section.blocks.length
            );
        })
    );
}

export function planPrefsWrite(input: PrefsWritePlanInput): PrefsWritePlan {
    const nowHash = digest(input.current);
    const fileConflict = input.rev !== '' && input.rev !== nowHash;
    if (!sameShape(input.current.sections, input.sections)) {
        const flat = input.sections.reduce((sum, section) => sum + section.blocks.length, 0);
        return {
            error: '',
            conflict: fileConflict,
            conflictLabel: '这份偏好件（节有增删或改了标题）',
            nowHash,
            file: { ...input.current, sections: [...input.sections] },
            written: flat,
            skipped: 0,
        };
    }
    const nextSections: PrefSection[] = [];
    let written = 0;
    let skipped = 0;
    let cursor = 0;
    for (const oldSection of input.current.sections) {
        const index = input.current.sections.indexOf(oldSection);
        const incoming = input.sections[index];
        if (incoming === undefined) {
            continue;
        }
        const blocks: PrefBlock[] = [];
        let conflictHash = '';
        let conflictAt = 0;
        for (let blockAt = 0; blockAt < oldSection.blocks.length; blockAt += 1) {
            const oldBlock = oldSection.blocks[blockAt];
            if (oldBlock === undefined) {
                continue;
            }
            const newBlock = incoming.blocks[cursor] ?? oldBlock;
            const oldHash = prefBlockHash(oldBlock);
            cursor += 1;
            if (digest(newBlock) === oldHash) {
                skipped += 1;
                blocks.push(oldBlock);
                continue;
            }
            const given = input.blockRevs[cursor - 1] ?? '';
            if (given !== '' && given !== oldHash) {
                conflictHash = oldHash;
                conflictAt = blockAt + 1;
                break;
            }
            written += 1;
            blocks.push(newBlock);
        }
        if (conflictHash !== '') {
            return {
                error: '',
                conflict: true,
                conflictLabel: `「${oldSection.title}」第 ${conflictAt} 块`,
                nowHash: conflictHash,
                file: null,
                written: 0,
                skipped,
            };
        }
        nextSections.push({ ...oldSection, ...incoming, blocks });
    }
    return {
        error: '',
        conflict: fileConflict,
        conflictLabel: '这份偏好件',
        nowHash,
        file: { ...input.current, sections: nextSections },
        written,
        skipped,
    };
}
