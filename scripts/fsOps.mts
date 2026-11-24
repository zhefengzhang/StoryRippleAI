/** `scripts/fsOps.mts`＝出码与校验脚本共用的文件用具（与「出码流水线」本身无关）：
 *  `replaceWithRetry()`＝把一个文件换到目标位置；`walkFiles()`＝递归列一个目录根里的文件。
 *  使用时机：`scripts/build.mts` 把暂存产物（`dist.tmp/`）换进现役 `dist/` 时用这一份。
 *  限制：现役产物正被平台服务读着——改名会临时失败（Windows 上 EPERM），所以带退避重试；
 *        不做事务、不备份：换到一半失败由调用方决定停在哪、怎么报（调用方自己保证「壳页最后换」）。 */
import { copyFile, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';

/** 单文件换上去：先改名（同卷·最快），改名不动就退回覆盖拷贝，两种都退让几次（服务偶尔正读同一个件）。 */
export async function replaceWithRetry(srcAbs: string, dstAbs: string, attempts: number = 5): Promise<void> {
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            await rename(srcAbs, dstAbs);
            return;
        } catch (renameError) {
            lastError = renameError;
            try {
                await copyFile(srcAbs, dstAbs);
                await rm(srcAbs, { force: true });
                return;
            } catch (copyError) {
                lastError = copyError;
            }
            await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
        }
    }
    throw new Error(`试了 ${attempts} 次仍失败：${String(lastError)}`);
}

/** 递归列一个目录根里的文件（绝对路径·目录本身不列）。 */
export async function walkFiles(dirAbs: string): Promise<string[]> {
    const found: string[] = [];
    for (const entry of await readdir(dirAbs, { withFileTypes: true })) {
        const abs = path.join(dirAbs, entry.name);
        if (entry.isDirectory()) {
            found.push(...(await walkFiles(abs)));
        } else if (entry.isFile()) {
            found.push(abs);
        }
    }
    return found;
}
