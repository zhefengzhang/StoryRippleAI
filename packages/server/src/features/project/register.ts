/** 项目功能域＝项目身份与数据件登记摘要（页面顶栏与自检面读·登记只此一份·§8.5）。
 *  插槽＝`register(router, ctx)`。
 *  限制：这里只投影 `平台登记.json` 的读数，不改登记（登记由 `scripts/init-project.mts` 生成、由负责人维护）。 */
import type { ProjectSlice } from '@contracts';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';

/** 项目切片＝身份＋登记摘要＋平台版本（`root` 由句柄给·登记件里不写根）。
 *  身份走句柄活取（`handle.id`/`name`）：换了书就是那一本自述里那一对（负责人 2026-11-28：平台只读目标书籍的 `项目.json` 认身份）；
 *  登记摘要仍是宿主那一份（平台侧管理）。 */
export function projectSlice(ctx: ServerContext): ProjectSlice {
    const file = ctx.handle.file;
    return {
        id: ctx.handle.id,
        name: ctx.handle.name,
        root: ctx.handle.rootAbs,
        schemaVersion: file.schemaVersion,
        dataFiles: [...file.dataFiles],
        books: file.books,
        events: file.events,
        flowTemplate: file.flowTemplate,
        backup: file.backup,
        platformVersion: ctx.platformVersion,
    };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/project', () => projectSlice(ctx));
}
