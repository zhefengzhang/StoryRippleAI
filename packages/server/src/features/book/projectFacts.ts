/** 把建书卡片上选的**创作模式**与**对标书籍**写进 `项目.json`（负责人 2026-11-26 定：这两项落项目登记件）。
 *  使用时机：`features/book/register.ts` 的建书那一笔（那一件到了 400 行软上限·这段拆到这里·`ci:arch` 的 warn 不涨）。
 *  限制：只动 `creationMode`／`benchmarks` 两键——读件里原物、改完原样落回（写前备份·留痕走建书那一笔的日志）；
 *        读不出或不是对象＝明确报错（不静默造一份新登记件）。 */
import { readFileSync } from 'node:fs';
import type { BookWriteRequest } from '@contracts';
import { atomicWriteLf, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';

/** 落这两键（`request` 里带的就是卡片上选中的值）。 */
export async function writeProjectFacts(ctx: ServerContext, request: BookWriteRequest): Promise<void> {
    const abs = ctx.handle.absOf('项目.json');
    const rel = ctx.handle.relOf(abs);
    let raw: unknown;
    try {
        raw = JSON.parse(readFileSync(abs, 'utf8')) as unknown;
    } catch {
        throw new ClientRequestError(400, `项目登记件读不出：${rel}`);
    }
    if (typeof raw !== 'object' || raw === null) {
        throw new ClientRequestError(400, `项目登记件读不出：${rel}`);
    }
    const next = {
        ...(raw as Record<string, unknown>),
        creationMode: request.creationMode,
        benchmarks: request.benchmarks,
    };
    await atomicWriteLf(abs, renderJson(next), {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: rel,
    });
}
