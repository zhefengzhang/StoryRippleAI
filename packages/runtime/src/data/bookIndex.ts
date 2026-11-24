/** 书目行的扫盘读数（每本的章数＝`<书目录>/章节创作/*剧情.json` 的个数·旧基线 `_get_api_studio_books` 同口径）。
 *  使用时机：`GET /api/books` 的投影（不落第二份计数·每次现扫·单本目录一次 `readdirSync`）。
 *  限制：只读、不写；书目录越界（项目句柄抛错）＝按 0 本算，不报错（书目登记错了不该让整屏打不开）。 */
import { readdirSync, statSync } from 'node:fs';
import type { BookRowView, BooksFile } from '@contracts';
import type { ProjectHandle } from '@runtime/infra';

/** 一本书的剧情件章数（缺目录＝0）。 */
export function countDesignChapters(handle: ProjectHandle, dir: string): number {
    let abs: string;
    try {
        // 书可以建在工作区之外（§4 Q(a)·2026-11-26 判）·所以走 `absOfBook`（项目外绝对路径也放行）。
        abs = handle.absOfBook(`${dir}/章节创作`);
    } catch {
        return 0;
    }
    try {
        if (!statSync(abs).isDirectory()) {
            return 0;
        }
        return readdirSync(abs).filter((name) => name.endsWith('剧情.json')).length;
    } catch {
        return 0;
    }
}

/** 书目登记 → 界面一行一行（当前书标记＋章数）。 */
export function bookRows(handle: ProjectHandle, file: BooksFile): BookRowView[] {
    return file.books.map((book) => ({
        id: book.id,
        title: book.title,
        dir: book.dir,
        chapters: countDesignChapters(handle, book.dir),
        cur: book.id === file.cur,
        meta: book.meta,
    }));
}
