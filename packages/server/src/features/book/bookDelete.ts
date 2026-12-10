/** 删一本书＝登记里摘掉这一本＋把这一本的目录归档进备份目录（不销毁·可撤销·与条目删除同一口径）。
 *  使用时机：`POST /api/book` 的 `op:'delete'`（用例名 `deleteBook`·从 `features/book/register.ts` 拆出·
 *            那个文件已到行数软上限·这一件只管「搬目录」那一段）。
 *  限制：书目录永远是「选中的父目录下面·以书名命名的那个文件夹」——那是平台自己建的那一个·
 *        整本搬进 `tmp/备份/删除/<书目录>`是安全的（用户自己父目录里的别的文件一律不动）；
 *        搬之前先摘监听（Windows 上 watcher 开着的目录句柄会让 rename 报 EPERM·真机踩过一次）。
 *
 *  ## 跨盘要能搬（2026-12-10 修）
 *  `rename` 只在同一个卷内成立。数据家在 C:、书常建在 D:（`D:/Work/...`），此时 `rename` 报
 *  `EXDEV: cross-device link not permitted`——删书整笔 500、目录留在原地、登记没改。
 *  所以「搬」分两条路：同卷先试 `rename`（快、原子）；跨卷退化「递归复制 → 校验件数 → 删源」。
 *  复制成功才删源：中途失败留下的是「源还在＋归档目录半份」，源不动＝不丢书，
 *  半份归档由调用侧的报错带出去（下一次删同一本会因落点已存在而加时间戳，不覆盖半份）。 */
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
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

/** 递归数一份目录里的普通文件数（复制后的完整性对照用·不算目录、不跟链接）。 */
function countFiles(dirAbs: string): number {
    let total = 0;
    for (const entry of readdirSync(dirAbs, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            total += countFiles(path.join(dirAbs, entry.name));
        } else if (entry.isFile()) {
            total += 1;
        }
    }
    return total;
}

/** 把一个目录搬到另一个位置：同卷 `rename`，跨卷（`EXDEV`）递归复制后删源。
 *
 *  同卷不兜底「先复制再删」：`rename` 原子且瞬时，换成复制会让大书目录慢一个量级。
 *  跨卷这一路必须保持「复制→点数→删源」的顺序：点数不符就抛错、源一个字节都不动。 */
function moveDir(fromAbs: string, toAbs: string): void {
    try {
        renameSync(fromAbs, toAbs);
        return;
    } catch (error) {
        if ((error as { code?: string }).code !== 'EXDEV') {
            throw error;
        }
    }
    const before = countFiles(fromAbs);
    cpSync(fromAbs, toAbs, { recursive: true, force: false, errorOnExist: false, preserveTimestamps: true });
    const after = countFiles(toAbs);
    if (after !== before) {
        throw new Error(`归档复制不完整：源 ${before} 个文件、落点 ${after} 个（源未删·可重试）`);
    }
    rmSync(fromAbs, { recursive: true, force: true });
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
    moveDir(bookAbs, targetAbs);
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
