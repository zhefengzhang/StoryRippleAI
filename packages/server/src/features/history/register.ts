/** 改动史功能域＝一份文件最近的提交记录（`GET /api/history`·旧基线 `tools/viz_server.py:601` 同口径：git 管字节史）。
 *  插槽＝`register(router, ctx)`。
 *  限制：只认项目内的路径（越界＝400·与旧基线那句「path 不在库内或是空」同义）·盘上没有＝404；
 *        git 不在位或这一份没进过版本＝回空表并带一句 `note`（界面把这句摆在读数位·不静默当空表）；
 *        条目级改删的语义史在写回留痕（`可视化/事件/写回.jsonl`）·这一片只呈字节史。 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';
import type { HistorySlice } from '@contracts';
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
        abs = ctx.handle.absOf(rel);
    } catch {
        throw new ClientRequestError(400, `path 不在库内或是空：${rel}`);
    }
    if (!existsSync(abs)) {
        throw new ClientRequestError(404, `文件不存在：${rel}`);
    }
    try {
        const out = await runGit(
            'git',
            ['log', '-n', historyLimit, '--follow', '--date=short', '--pretty=%h\t%ad\t%s', '--', rel],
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
