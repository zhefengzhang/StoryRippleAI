/** 骨架切片＝选型评审台读的那一份（旧基线 `platform_data.py:835 skeleton()` 与 `_shell_of` 的对应面）。
 *  使用时机：`GET /api/skeleton?chapter=第19章`；写回选型后也按这份重画。
 *  限制：这里只投影不判定——骨架选型归负责人（§0.2），界面只呈候选与留痕；
 *        候选按旧基线上限归一（见 `normalizeSkeletonOption`）；`rev`＝骨架件规范指纹（写回守卫用）。 */
import type { ChapterSkeletonFile, SkeletonOptionView, SkeletonSlice } from '@contracts';
import { digest } from '@runtime/core';
import { normalizeSkeletonOption, skeletonMaxOptions } from './normalizeSkeletonOption';

/** 骨架件上投影层要读的、契约里没登记形状的字段（旧件里写法不统一·松散件容得下）。 */
interface SkeletonExtras {
    designState?: boolean | undefined;
    foreshadowSource?: string | undefined;
}

export interface SkeletonSliceSources {
    readonly chapter: string;
    readonly skeleton: ChapterSkeletonFile;
}

/** 把骨架件投影成切片。 */
export function assembleSkeletonSlice(sources: SkeletonSliceSources): SkeletonSlice {
    const file = sources.skeleton;
    const extras = file as ChapterSkeletonFile & SkeletonExtras;
    const options: SkeletonOptionView[] = [];
    const rows = (file.options ?? []).slice(0, skeletonMaxOptions);
    for (let index = 0; index < rows.length; index += 1) {
        const view = normalizeSkeletonOption(rows[index], index);
        if (view !== null) {
            options.push(view);
        }
    }
    return {
        chapter: sources.chapter,
        designState: extras.designState === true,
        source: file.source,
        foreshadowSource: extras.foreshadowSource ?? '',
        by: file.by,
        updatedAt: file.updatedAt,
        batches: file.batches,
        options,
        choice: file.choice ?? null,
        rev: digest(file),
    };
}
