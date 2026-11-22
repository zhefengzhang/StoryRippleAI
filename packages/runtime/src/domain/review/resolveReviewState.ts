/** 复核态（生效态）解析＝一处实现·派生态不落盘（§8.4）。
 *  优先级：显式判定 → 所属拍继承 → 设计件归档（legacyAccepted）→ 批注派生 → 待验收。
 *  使用时机：投影器按段／按拍调它；写回路径另外负责「顺手清失效键」（读路径与写路径各一次·不互相串）。
 *  限制：条目指纹与当前实体指纹不符＝该条作废，生效态回落下一级、`stale` 标出「已改动需复核」；
 *        `proc`（处理中）只由未收口批注派生，永不落盘。 */
import type { ContentHash, EffectiveReviewState, ReviewEntry, ReviewResolution } from '@contracts';

const pendingResolution: ReviewResolution = {
    state: 'pending',
    source: 'none',
    stale: false,
    voidState: null,
    lockedHash: null,
};

function stateOfEntry(entry: ReviewEntry): EffectiveReviewState {
    return entry.state === 'ok' ? 'ok' : 'rejected';
}

function tailResolution(archived: boolean, openNoteCount: number, closedNoteCount: number): ReviewResolution {
    if (archived) {
        return { state: 'legacy', source: 'legacyArchived', stale: false, voidState: null, lockedHash: null };
    }
    if (openNoteCount > 0) {
        return { state: 'processing', source: 'noteDerived', stale: false, voidState: null, lockedHash: null };
    }
    if (closedNoteCount > 0) {
        // 只有已收口批注落在身上：旧基线同一级（`notes` 派生 ok）·不是显式判定。
        return { state: 'ok', source: 'noteDerived', stale: false, voidState: null, lockedHash: null };
    }
    return pendingResolution;
}

/** 段级生效态的输入：当前指纹＋段与拍的显式条目＋归档与批注计数。 */
export interface ParaReviewInput {
    /** 当前段的正文指纹（`h`·缺时调用方现算）。 */
    currentHash: ContentHash;
    paraEntry: ReviewEntry | null;
    beatEntry: ReviewEntry | null;
    /** 所属拍的当前审查面指纹（拍条目的锁要比它·不比段的指纹·旧基线同一口径）。
     *  传 null＝无从判拍条目是否作旧，一律不往段上传。 */
    beatHash: ContentHash | null;
    beatArchived: boolean;
    openNoteCount: number;
    /** 落在这一段的已收口批注数（只这一级比未收口低·旧基线 `notes` 派生）。 */
    closedNoteCount: number;
}

/** 段级生效态：显式→拍继承→归档→批注派生→待验收；指纹不符则作废并标 stale。 */
export function resolveParaReviewState(input: ParaReviewInput): ReviewResolution {
    const paraEntry = input.paraEntry;
    if (paraEntry !== null && paraEntry.hash === input.currentHash) {
        return {
            state: stateOfEntry(paraEntry),
            source: 'explicit',
            stale: false,
            voidState: null,
            lockedHash: paraEntry.hash,
        };
    }
    const beatEntry = input.beatEntry;
    const beatHash = input.beatHash;
    // 拍条目锁的是拍自己的审查面指纹：那一拍被改过就不往段上传（与旧基线 `_resolve_review` 同一口径）。
    const inherited: ReviewResolution =
        beatEntry !== null && beatHash !== null && beatEntry.hash === beatHash
            ? {
                  state: stateOfEntry(beatEntry),
                  source: 'beatInherit',
                  stale: false,
                  voidState: null,
                  lockedHash: beatEntry.hash,
              }
            : tailResolution(input.beatArchived, input.openNoteCount, input.closedNoteCount);
    if (paraEntry === null) {
        return inherited;
    }
    return {
        state: inherited.state,
        source: inherited.source,
        stale: true,
        voidState: paraEntry.state,
        lockedHash: paraEntry.hash,
    };
}

/** 拍级生效态的输入（指纹＝标题＋梗概＋台本）。 */
export interface BeatReviewInput {
    /** 当前拍的审查面指纹＝标题＋梗概＋台本（与旧基线同一把尺子）。 */
    currentHash: ContentHash;
    /** 没有显式判定＝传 null（不用可选字段·入参对象形状固定·§十七 6）。 */
    entry: ReviewEntry | null;
    archived: boolean;
    openNoteCount: number;
    /** 落在这一拍上的已收口批注数（与段级同一级口径）。 */
    closedNoteCount: number;
}

/** 拍级生效态：显式→归档→批注派生→待验收；指纹不符则作废并标 stale。 */
export function resolveBeatReviewState(input: BeatReviewInput): ReviewResolution {
    const entry = input.entry;
    if (entry !== null && entry.hash === input.currentHash) {
        return {
            state: stateOfEntry(entry),
            source: 'explicit',
            stale: false,
            voidState: null,
            lockedHash: entry.hash,
        };
    }
    const tail = tailResolution(input.archived, input.openNoteCount, input.closedNoteCount);
    if (entry === null) {
        return tail;
    }
    return {
        state: tail.state,
        source: tail.source,
        stale: true,
        voidState: entry.state,
        lockedHash: entry.hash,
    };
}

/** 写回路径用：条目指纹与当前实体不符＝该删键（§8.4「写回时顺手清失效键」）。 */
export function isEntryStale(entry: ReviewEntry, currentHash: ContentHash): boolean {
    return entry.hash !== currentHash;
}
