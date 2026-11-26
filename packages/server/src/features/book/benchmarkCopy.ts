/** 建书时把随书参考书（对标＋写作辅助材料·可多本）复制进书目录（负责人 2026-11-28 定：选来的文件随书走——复制进 `<书目录>/对标书/`，
 *  书目的那一行与书级 `项目.json` 里不再写源头的本机路径，改写**相对书目录**的路径 `对标书/<文件名>`，角色（对标／辅助）照行留着；
 *  这样创作侧在书目录里干活时直接读得到这些书档，平台也不用依赖那台机器上源文件还在不在原位）。
 *  使用时机：`features/book/register.ts` 的建书那一笔——种子件落完（书目录已在）、写书目段之前复制并改写，
 *        复制后的行同时进登记件与书级自述件（两处同一把尺）。
 *  限制：源文件不在盘上＝保留原路径并显性记一行 warn（不拦建书——参考件不是命根子）；
 *        同名撞车退一步加 `-2`；复制走 `copyFileSync`（源件原地不动）。 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { BenchmarkBook } from '@contracts';
import type { ServerContext } from '@server/context';

/** 书目录里放对标书档的文件夹名。 */
const benchmarkDir = '对标书';

export function copyBenchmarksIntoBook(
    ctx: ServerContext,
    bookDir: string,
    benchmarks: readonly BenchmarkBook[]
): BenchmarkBook[] {
    if (benchmarks.length === 0) {
        return [];
    }
    const dirAbs = ctx.handle.absOfBook(`${bookDir}/${benchmarkDir}`);
    mkdirSync(dirAbs, { recursive: true });
    const out: BenchmarkBook[] = [];
    for (const one of benchmarks) {
        if (one.path === '' || !existsSync(one.path) || !statSync(one.path).isFile()) {
            ctx.logger.warn('随书参考书不在盘上，这一条保留原路径', { title: one.title, path: one.path });
            out.push({ ...one });
            continue;
        }
        const base = path.basename(one.path).replace(/[\\/:*?"<>|]/g, '-');
        let targetAbs = path.join(dirAbs, base);
        if (existsSync(targetAbs)) {
            const dot = base.lastIndexOf('.');
            const stem = dot > 0 ? base.slice(0, dot) : base;
            const ext = dot > 0 ? base.slice(dot) : '';
            targetAbs = path.join(dirAbs, `${stem}-2${ext}`);
        }
        copyFileSync(one.path, targetAbs);
        ctx.logger.info('随书参考书已复制进书目录（行里改写相对路径）', {
            title: one.title,
            role: one.role,
            from: one.path,
            to: ctx.handle.relOf(targetAbs),
        });
        out.push({ ...one, path: `${benchmarkDir}/${path.basename(targetAbs)}` });
    }
    return out;
}
