/** 书侧 StoryGraph CLI 的注入（负责人 2026-12 定：平台侧那套 `tools/storygraph.mjs` 要跟着书走一份）。
 *  为什么要一份：AI 创作会话的工作区是**它自己那本书的目录**，通常还被限制只能访问本书目录；
 *  平台仓 `D:\Work\Git\novel-platform\tools\` 在工作区之外，这种会话里根本跑不到——于是「查图谱」这件小事
 *  变成要先申请越界访问。把命令壳与图引擎单件铺进 `<书目录>/tools/`，会话在自己的工作区里就能跑。
 *  使用时机：建书那一笔（`features/book/register.ts` 的 `writeBook`·种子件与文档模板之后）与启动时给当前书补一次
 *        （`server.ts` 的 `startServer`·旧书建的时候还没有这一份）。
 *  口径：**只拷两份**——`storygraph.mjs`（命令壳·源码原样）与 `storygraph-engine.mjs`（图引擎单件·`npm run build` 出），
 *        两份必须同目录（命令壳按「同级有没有引擎件」判断走哪条路）。
 *        与 `AGENTS.md`／`创作产物契约.md` 那几份不同：**这不是创作资产，是平台工具的副本**——内容按平台现版本覆盖
 *        （旧副本留在盘上才是坑：改了引擎却还跑上一版），但内容一致时不落盘（避免每次启动都写一遍）。
 *  限制：源件在 `<平台仓>/dist/tools/` 下（`npm run build` 出的）；没出码＝不注入并显性记一行 warn（不静默）；
 *        主书（`dir` 是 `.`／空串＝平台仓根本身）不注入：那儿 `tools/` 就是平台自己的，再拷一遍等于自己盖自己。 */
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { atomicWriteLf } from '@runtime';
import type { ServerContext } from '@server/context';

/** 书目录里的落点（相对书目录·与平台仓 `tools/` 同名同位置，会话侧命令写法一份不改）。 */
const cliIntoBookRel = 'tools';

/** 要拷的两份：源（相对平台仓根）与落点文件名。 */
const cliFiles: readonly { src: string; name: string }[] = [
    { src: 'dist/tools/storygraph.mjs', name: 'storygraph.mjs' },
    { src: 'dist/tools/storygraph-engine.mjs', name: 'storygraph-engine.mjs' },
];

/** 一份件读不出来（不在位／不是文件／读失败）＝null。 */
function readSource(abs: string): string | null {
    try {
        if (!existsSync(abs) || !statSync(abs).isFile()) {
            return null;
        }
        return readFileSync(abs, 'utf8');
    } catch {
        return null;
    }
}

/** 落 `<书目录>/tools/{storygraph.mjs,storygraph-engine.mjs}`：内容不同才写（同内容不落盘）。
 *  回了这一笔写了几份（0＝已在位且一致，或源件缺）。 */
export async function writeBookCliTool(ctx: ServerContext, bookDir: string): Promise<number> {
    if (bookDir === '' || bookDir === '.') {
        return 0;
    }
    let written = 0;
    for (const file of cliFiles) {
        const sourceAbs = path.join(ctx.platformRootAbs, file.src);
        const text = readSource(sourceAbs);
        if (text === null) {
            ctx.logger.warn('书侧 CLI 的源件不在位·这一份不注入（先跑 npm run build）', { path: file.src });
            continue;
        }
        const targetAbs = ctx.handle.absOfBook(`${bookDir}/${cliIntoBookRel}/${file.name}`);
        if (readSource(targetAbs) === text) {
            continue;
        }
        mkdirSync(path.dirname(targetAbs), { recursive: true });
        await atomicWriteLf(targetAbs, text);
        written += 1;
    }
    if (written > 0) {
        ctx.logger.info('书侧 CLI 已铺进书目录（AI 会话在本工作区里就能跑）', {
            dir: `${bookDir}/${cliIntoBookRel}`,
            files: written,
        });
    }
    return written;
}
