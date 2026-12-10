/** 章标题写回＝排一次「只改正文件 `title` 那一格」的落盘计划（作者 2026-12-03 提：正文面要能看与改章节名称）。
 *  使用时机：`POST /api/prose/title` 的处理器（用例名 `writeProseTitle`）。
 *  限制：纯函数（不碰盘、不碰 http）·`rev` 比的是**整份正文件的规范指纹**（`digest(current)`·与正文切片的 `rev` 同一把尺）——
 *        标题是件级字段，锁只能到件级（段写回锁的是那一段·两回事）；
 *        只动 `title` 与件级 `updatedAt`：段、字数、`schemaVersion` 等其余键一律原样带过（键集合不变·§8.5）；
 *        标题不得清空、不得超 60 字（超长在落盘前挡·不写进件里再靠读侧兜）；
 *        章号（`第N章`）是文件身份，不在这里改——要挪章号走删章重建，那是另一条链。 */
import type { ChapterProseFile, ContentHash, ProseStats } from '@contracts';
import { digest } from '@runtime/core';
import { recountProseStats } from './planProseWrite';

export interface ProseTitlePlanInput {
    /** 件里原物（`readKindRaw`·不是套过默认值的投影）。 */
    readonly current: ChapterProseFile;
    readonly title: string;
    readonly rev: string;
    /** 件级 `updatedAt` 要写的时刻（本地分钟精度·与段写回同一格式）。 */
    readonly at: string;
}

export interface ProseTitlePlan {
    /** 非空＝这一笔落不下去（400 类·调用侧按文案回错）。 */
    readonly error: string;
    /** 整件指纹不符＝这一笔是「覆盖别人」（调用侧定：不带 `force` 就 409）。 */
    readonly conflict: boolean;
    /** 这一份正文件当前的整件指纹（409 时回给页面重取用）。 */
    readonly nowHash: ContentHash;
    /** 排好的新件（只有 `error` 那种情形才是 `null`；冲突时也照样排出，放不放由调用侧定）。 */
    readonly file: ChapterProseFile | null;
    readonly title: string;
    readonly stats: ProseStats;
}

export function planProseTitle(input: ProseTitlePlanInput): ProseTitlePlan {
    const nowHash: ContentHash = digest(input.current);
    const stats = recountProseStats(input.current.paras ?? []);
    const title = input.title.trim();
    if (title === '') {
        return { error: '章标题不得清空（这一章要有个名字）', conflict: false, nowHash, file: null, title, stats };
    }
    if (Array.from(title).length > 60) {
        return { error: '章标题最多 60 字', conflict: false, nowHash, file: null, title, stats };
    }
    const conflict = input.rev !== '' && input.rev !== nowHash;
    return {
        error: '',
        conflict,
        nowHash,
        file: { ...input.current, title, updatedAt: input.at },
        title,
        stats,
    };
}
