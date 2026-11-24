/** 删一本书＝登记里摘掉这一本＋把这一本的目录归档进备份目录（不销毁·可撤销·与条目删除同一口径）。
 *  使用时机：`POST /api/book` 的 `op:'delete'`（用例名 `deleteBook`·从 `features/book/register.ts` 拆出·
 *            那个文件已到行数软上限·这一件只管「搬目录」那一段）。
 *  限制：书目录永远是「选中的父目录下面·以书名命名的那个文件夹」——那是平台自己建的那一个·
 *        整本搬进 `tmp/备份/删除/<书目录>`是安全的（用户自己父目录里的别的文件一律不动）；
 *        搬之前先摘监听（Windows 上 watcher 开着的目录句柄会让 rename 报 EPERM·真机踩过一次）。 */
import { existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import { countDesignChapters } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';

/** 搬完的结果：搬去了哪（相对项目根·留痕用）·搬的是整本还是只有章件那一份。 */
export interface BookArchiveResult {
    /** 归档后的绝对路径（没搬＝空串）。 */
    readonly targetAbs: string;
    /** 这一本在工作区之外（只搬了章件那一份·没搬整个目录）。 */
    readonly outsideRoot: boolean;
}

/** 把这一本的目录搬进备份区的 删除/ 下·返回搬去了哪。
 *
 *  口径（§4 Q(a)·2026-11-26 判）：书目录永远是「选中的父目录下面·以书名命名的那个文件夹」——
 *  那是平台自己建的那一个·所以整本搬走是安全的（用户自己的父目录里别的文件一律不动）。
 *  旧口径「把用户选的目录本身当书目录」已撤·那种情形下搬整个目录会搬走别人的仓（实测 rename `D:\Work\Git` 直接 EPERM）。 */
export function archiveBookDir(ctx: ServerContext, dir: string, bookAbs: string): BookArchiveResult {
    const dirOnDisk = existsSync(bookAbs) && statSync(bookAbs).isDirectory();
    // 归档落点：项目内的书照旧 `tmp/备份/删除/<书目录>`；项目外的书按目录名收进同一处。
    const archiveLeaf = path.isAbsolute(dir) ? path.basename(dir) : dir;
    let targetAbs = ctx.handle.absOf(`${ctx.handle.file.backup}/删除/${archiveLeaf}`);
    if (!dirOnDisk) {
        return { targetAbs: '', outsideRoot: false };
    }
    // 这一本在工作区之外（只报出来·不改变搬法：搬的是我们自己建的那一个文件夹）。
    const outsideRoot = !path.resolve(bookAbs).startsWith(path.resolve(ctx.handle.rootAbs));
    if (existsSync(targetAbs)) {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        targetAbs = `${targetAbs}-${stamp}`;
    }
    mkdirSync(path.dirname(targetAbs), { recursive: true });
    renameSync(bookAbs, targetAbs);
    return { targetAbs, outsideRoot };
}

/** 这一本有几章（扫盘现算·章件件数）。 */
export function chaptersOfBook(ctx: ServerContext, dir: string): number {
    return countDesignChapters(ctx.handle, dir);
}

/** 删书这一笔里可能出的错（目录不在项目里·登记件读不出）：抛给调用侧折状态码。 */
export function bookDirError(dir: string): ClientRequestError {
    return new ClientRequestError(400, `这本书的目录不在项目里：${dir}`);
}
