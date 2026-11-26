/** 书级自述件（`<书目录>/项目.json`）的合成（负责人 2026-11-28 定：每本书一份·平台按书目 `cur` 只读目标书籍那一份）。
 *  使用时机：建书那一笔（`features/book/register.ts`）与旧书补齐（`features/book/projectScaffold.ts` 的
 *        `ensureBookProjectFile`·启动给当前书补一次、切书给切到的那本补一次）都调这一份纯函数，两处落盘同一把尺。
 *  口径（负责人 2026-11-28 补定）：这一份＝**这一本书对创作侧的自述**，只摆创作侧要读的东西——
 *        身份（书目 id／书名）＋项目描述信息（建书卡片上填的笔名／简介／频道／分类／标签／创作模式／对标书·原样）＋建书时刻；
 *        平台侧的管理字段一概不进：数据件登记行（`kind`／`writeApi`／载体与归属·`一X一档.json` 这类人读名）、
 *        书目／会话请求／会话分区这类跨书账、事件／备份／流程模板指针都住在宿主根的 `平台登记.json` 里（平台侧）。
 *  限制：纯函数不碰盘（落盘由调用侧走 `atomicWriteLf`）；`root`／宿主根不写进件里（§8.5·句柄本来就同时握着两头）。 */
import type { BookRow } from '@contracts';
import { normalizeCreationMode } from '@contracts';

/** 合成这一本书的自述件（`createdAt`＝建书那一刻·与书目那一笔的 `at` 同格式；创作模式按中文落·负责人 2026-11-28 定）。 */
export function buildBookProjectFile(row: BookRow, at: string): Record<string, unknown> {
    return {
        schemaVersion: 1,
        id: row.id,
        name: row.title,
        book: true,
        meta: structuredClone(row.meta ?? {}),
        creationMode: normalizeCreationMode(row.creationMode),
        benchmarks: structuredClone(row.benchmarks ?? []),
        createdAt: at,
    };
}

/** 书级自述件里**不该在的**平台侧键（负责人 2026-11-28 补定）：旧写法（把登记行克隆进书目录）落出来的件按这一清单认，
 *  见到就瘦身重写（`ensureBookProjectFile` 迁移那一条）。 */
export const bookProjectPlatformKeys: readonly string[] = ['dataFiles', 'books', 'events', 'flowTemplate', 'backup'];
