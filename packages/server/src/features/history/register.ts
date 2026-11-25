/** 改动史功能域＝一份文件最近的提交记录（`GET /api/history`·旧基线 `tools/viz_server.py:601` 同口径：git 管字节史）。
 *  插槽＝`register(router, ctx)`。
 *  限制：只认项目内的路径（越界＝400·与旧基线那句「path 不在库内或是空」同义）·盘上没有＝404；
 *        书建在工作区之外时那一本的目录不在版本库里：按项目根的相对写法去查会查到**另一本书**的同名件（两处真相），
 *        所以这一类直接回空表带一句原话（不拿别的书的提交史冒充）；
 *        git 不在位或这一份没进过版本＝回空表并带一句 `note`（界面把这句摆在读数位·不静默当空表）；
 *        条目级改删的语义史在写回留痕（`可视化/事件/写回.jsonl`）·这一片只呈字节史。 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { HistorySlice } from '@contracts';
import { absOfGraphDocPath } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import type { Router } from '@server/http/router';

const runGit = promisify(execFile);

/** 一次最多回几条（旧基线 `-n 20` 同一把尺）。 */
const historyLimit = '20';

/** 一份文件的改动史（按项目根跑 `git log --follow`·相对路径就是 git 的路径写法）。 */
export async function historyOf(ctx: ServerContext, relRaw: string): Promise<HistorySlice> {
    const rel = relRaw.split('\\').join('/');
    if (rel === '') {
        throw new ClientRequestError(400, 'path 不在库内或是空');
    }
    let abs: string;
    try {
        // 资产库与世界观这类档的路径按**当前书目录**解析（每本书一份）：拿项目根去解会解到另一本书的同名件。
        abs = absOfGraphDocPath(ctx.handle, rel);
    } catch {
        throw new ClientRequestError(400, `path 不在库内或是空：${rel}`);
    }
    if (!existsSync(abs)) {
        throw new ClientRequestError(404, `文件不存在：${rel}`);
    }
    // 书建在工作区之外：这一份不在项目仓里，拿项目根的相对写法去查会查到**另一本书**的同名件——不冒充。
    const rootLower = ctx.handle.rootAbs.toLowerCase().replace(/[\\/]+$/, '');
    if (!abs.toLowerCase().startsWith(`${rootLower}${path.sep}`)) {
        return {
            ok: true,
            path: rel,
            commits: [],
            note: '这本书的目录不在版本库里·没有字节改动史（条目级的改与删另记在写回留痕里）',
        };
    }
    const gitPath = ctx.handle.relOf(abs);
    try {
        const out = await runGit(
            'git',
            ['log', '-n', historyLimit, '--follow', '--date=short', '--pretty=%h\t%ad\t%s', '--', gitPath],
            { cwd: ctx.handle.rootAbs, maxBuffer: 1024 * 1024 }
        );
        const commits = out.stdout
            .split('\n')
            .map((line) => line.split('\t'))
            .filter((parts) => parts.length >= 3)
            .map((parts) => ({ hash: parts[0] ?? '', date: parts[1] ?? '', subject: parts[2] ?? '' }));
        return { ok: true, path: rel, commits, note: '' };
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { ok: true, path: rel, commits: [], note: `读不到 git 改动史：${message}` };
    }
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/history', (query) => historyOf(ctx, query.path ?? ''));
}
