/** 书级登记件（`<书目录>/项目.json`）的合成（负责人 2026-11-28 定：每本书一份·平台只读目标书籍那一份）。
 *  使用时机：建书那一笔落种子件时（`features/book/register.ts`）、旧书补齐（`features/book/projectScaffold.ts` 的
 *        `ensureBookProjectFile`·启动给当前书补一次、切书给切到的那本补一次）都调这一份纯函数，两处落盘同一把尺。
 *  口径：身份与项目描述信息从**书目那一行**来（id／书名／meta／创作模式／对标书·建书卡片上填的那一份原样），
 *        数据件登记从**宿主登记件**克隆（行内容同形：书级行按这一本的目录解析、平台级账按宿主根——
 *        与今天 `useBook` 的解析尺一字不差，换读书级件不改变任何路径落点）；
 *        `books`／`events`／`flowTemplate`／`backup` 照抄宿主（跨书账的落点不在书目录里）。
 *  限制：纯函数不碰盘（落盘由调用侧走 `atomicWriteLf`）；`root`／宿主根不写进件里（§8.5·句柄本来就同时握着两头）。 */
import type { BookRow, ProjectFile } from '@contracts';

/** 合成这一本书的登记件（`createdAt`＝建书那一刻·与书目那一笔的 `at` 同格式）。 */
export function buildBookProjectFile(hostFile: ProjectFile, row: BookRow, at: string): Record<string, unknown> {
    return {
        schemaVersion: hostFile.schemaVersion,
        id: row.id,
        name: row.title,
        book: true,
        meta: structuredClone(row.meta ?? {}),
        creationMode: row.creationMode,
        benchmarks: structuredClone(row.benchmarks ?? []),
        createdAt: at,
        dataFiles: structuredClone(hostFile.dataFiles),
        books: hostFile.books,
        events: hostFile.events,
        flowTemplate: hostFile.flowTemplate,
        backup: hostFile.backup,
    };
}
