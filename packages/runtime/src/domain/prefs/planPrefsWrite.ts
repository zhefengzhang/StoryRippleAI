/** 偏好档的写回＝排一次「按块写」的落盘计划（旧基线 `tools/viz_server.py:1347 _post_api_prefs` 是整文件重写无守卫·
 *  新平台按判 2 改：每一块各锁各的（块指纹＝这一块在件里的原物现算·读侧 `GET /api/prefs` 的块视图 `h` 就是它），
 *  页面把编辑后的节与块交回来，端口只把真变了的那几块换下去·没动的块连字节都不改）。
 *  使用时机：`POST /api/prefs` 的处理器（用例名 `writePrefsBlocks`）；`assemblePrefsSlice` 也调 `prefBlockHash` 给页面算 `h`（同一处算·这一处比）。
 *  限制：纯函数（不碰盘）·件级还有一道 `rev`（这份件的现值指纹）兜底：节与块的数目对不上（页面上加了／删了／改了一节的标题）＝
 *        退回整份节结构替换·那时只认件级指纹。
 *  **落盘只写件里原物形**（§8 第 5 条）：没改的块原样拿件里那一份（不是套过契约默认值的投影块），
 *        改了的块也只留它与原件键集相同的那些键——否则第一次写就给每块添上 `head/rows/items` 这类默认字段，
 *        版本库 diff 成倍爆量。 */
import type { PrefBlock, PrefsFile, PrefSection } from '@contracts';
import { digest } from '@runtime/core';

/** 一块的指纹＝这一块在件里的原物现算（读侧与写侧都调这一处·判 2 那条「同源」在这一处收口）。 */
export function prefBlockHash(block: unknown): string {
    return digest(block);
}

export interface PrefsWritePlanInput {
    /** 件里原物（`readKindRaw`·不是套过契约默认值的投影）。 */
    readonly current: PrefsFile;
    /** 同一份原物（判 2：件级 `rev` 与块级 `h` 都必须与读侧同源——
     *  读侧 `assemblePrefsSlice` 算的是件里原物，写侧若用套过契约默认值的 `current` 算，
     *  两边永远对不上、每一笔都 409（台账 §8 第 8 条）。 */
    readonly rawFile: unknown;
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

/** 件里原物的第 `sectionAt` 节的块（取不到就回 null·调用侧退回投影块）。 */
function rawBlocksOf(rawFile: unknown, sectionAt: number): readonly unknown[] | null {
    const sections = (rawFile as { sections?: unknown } | null)?.sections;
    if (!Array.isArray(sections)) {
        return null;
    }
    const section = sections[sectionAt] as { blocks?: unknown } | undefined;
    return Array.isArray(section?.blocks) ? (section as { blocks: unknown[] }).blocks : null;
}

/** 把页面交回的块折回件里原物形：只留原块键集里有的键（旧件里没 `head`/`rows`/`items` 就不添）。
 *  原块取不到（新加的块）时直接用它自己的键（不补空数组）。 */
function backToRawShape(next: PrefBlock, rawOld: unknown): unknown {
    if (rawOld === null || typeof rawOld !== 'object') {
        return next;
    }
    const keep = new Set(Object.keys(rawOld));
    const source: Record<string, unknown> = { ...next };
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(source)) {
        if (keep.has(key) && source[key] !== undefined) {
            out[key] = source[key];
        }
    }
    return out;
}

/** 节一级同理（`title`/`blocks`·原节里没有的键不往件里写）。
 *  例外：规范形的这两个键永远留——原节是简写形（`{topic, preference}`·没有 `blocks` 那一层）时
 *  只按原键集折会把这一节空掉（`title`/`blocks` 都被当成「原件里没有」），落一份没内容的节＝事故；
 *  留着它们＝简写形的节第一次写回就升级成规范形（内容不丢·折走的 `topic`/`preference` 不再留双份）。 */
function sectionToRawShape(section: PrefSection, rawSection: unknown): unknown {
    if (rawSection === null || typeof rawSection !== 'object') {
        return section;
    }
    const keep = new Set(Object.keys(rawSection));
    keep.add('title');
    keep.add('blocks');
    const source: Record<string, unknown> = { ...section };
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(source)) {
        if (keep.has(key) && source[key] !== undefined) {
            out[key] = source[key];
        }
    }
    return out;
}

export function planPrefsWrite(input: PrefsWritePlanInput): PrefsWritePlan {
    // 件级指纹按件里原物算（与 `assemblePrefsSlice` 的 `rev` 同一处口径·判 2）
    const nowHash = digest(input.rawFile);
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
    const nextSections: unknown[] = [];
    let written = 0;
    let skipped = 0;
    let cursor = 0;
    for (const [sectionAt, oldSection] of input.current.sections.entries()) {
        const incoming = input.sections[sectionAt];
        if (incoming === undefined) {
            continue;
        }
        const rawBlocks = rawBlocksOf(input.rawFile, sectionAt);
        const blocks: unknown[] = [];
        // `blockRevs` 是按「节序×块序」展平的那一列（全件共用一个游标）·块本身仍按本节的下标取
        // （拿游标去取 `incoming.blocks` 会从第二节开始错位：第一节长 1 块时第二节就取到自己的第 2 块，
        //   取不到则退回旧块——改了字也当成没改）。
        const flatBase = cursor;
        let conflictHash = '';
        let conflictAt = 0;
        for (let blockAt = 0; blockAt < oldSection.blocks.length; blockAt += 1) {
            const oldBlock = oldSection.blocks[blockAt];
            if (oldBlock === undefined) {
                continue;
            }
            const newBlock = incoming.blocks[blockAt] ?? oldBlock;
            // 块指纹按件里原物算（与读侧 `blockView` 调 `prefBlockHash(rawBlock ?? block)` 完全同一处口径）
            const rawOld = rawBlocks?.[blockAt];
            const oldHash = prefBlockHash(rawOld ?? oldBlock);
            cursor += 1;
            // 「变了没有」按**件里原物**比（两边同一把尺）
            if (digest(newBlock) === digest(rawOld ?? oldBlock)) {
                skipped += 1;
                blocks.push(rawOld ?? oldBlock);
                continue;
            }
            const given = input.blockRevs[flatBase + blockAt] ?? '';
            if (given !== '' && given !== oldHash) {
                conflictHash = oldHash;
                conflictAt = blockAt + 1;
                break;
            }
            written += 1;
            blocks.push(backToRawShape(newBlock, rawOld ?? null));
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
    // 节级同理：原节里没有的键（默认值补的）不往件里写
    const rawSections = (input.rawFile as { sections?: unknown } | null)?.sections;
    const cleanSections = nextSections.map((section, at) => {
        const rawSection: unknown = Array.isArray(rawSections) ? (rawSections[at] ?? null) : null;
        return sectionToRawShape(section as PrefSection, rawSection);
    });
    const file: PrefsFile = { ...input.current, sections: cleanSections as PrefSection[] };
    return {
        error: '',
        conflict: fileConflict,
        conflictLabel: '这份偏好件',
        nowHash,
        file,
        written,
        skipped,
    };
}
