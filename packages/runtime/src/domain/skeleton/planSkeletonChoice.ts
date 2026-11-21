/** 选型写入的落盘计划（纯函数·旧基线 `platform_data.py:889 set_skeleton` 的 choose／unpick 两支）。
 *  使用时机：`POST /api/skeleton` 的处理器按这份计划写盘（只页面同源·AI 与脚本不得代写选型）。
 *  限制：只改 `choice` 与件级 `updatedAt`，其余字段原样不动（候选与批不重排·§0.1 稳定标识）；
 *        旧基线的 unpick 只弹历史键 `skeletonChoice`、`choice` 还在（撤回其实没撤回）——
 *        这里两处都清掉，撤回就是撤回；`id` 不在候选里即报错，不静默写。 */
import type { ChapterSkeletonFile, SkeletonChoice } from '@contracts';

export interface SkeletonChoiceInput {
    readonly current: ChapterSkeletonFile;
    readonly op: 'choose' | 'unpick';
    readonly id: string;
    readonly note: string;
    /** 写入时刻（`nowStamp()` 格式）。 */
    readonly at: string;
}

export interface SkeletonChoicePlan {
    /** 错误文本（空串＝可以写）。 */
    readonly error: string;
    /** 改后的整件（出错时＝原件不动）。 */
    readonly file: ChapterSkeletonFile;
    /** 写后的选型（撤回＝null）。 */
    readonly choice: SkeletonChoice | null;
}

/** 算出这一笔选型该怎么落。 */
export function planSkeletonChoice(input: SkeletonChoiceInput): SkeletonChoicePlan {
    const file = { ...input.current } as ChapterSkeletonFile & { skeletonChoice?: unknown };
    if (input.op === 'unpick') {
        delete file.choice;
        delete file.skeletonChoice;
        file.updatedAt = input.at;
        return { error: '', file, choice: null };
    }
    const cid = input.id.trim().slice(0, 12);
    if (cid === '') {
        return { error: 'choice 不能为空', file: input.current, choice: null };
    }
    const ids = (file.options ?? []).map((option) => String(option.id ?? '')).filter((value) => value !== '');
    if (ids.length > 0 && !ids.includes(cid)) {
        return { error: `选型 id 不在候选里：${cid}`, file: input.current, choice: null };
    }
    const choice: SkeletonChoice = { id: cid, at: input.at, by: '负责人', note: input.note.trim().slice(0, 400) };
    file.choice = choice;
    file.updatedAt = input.at;
    return { error: '', file, choice };
}
