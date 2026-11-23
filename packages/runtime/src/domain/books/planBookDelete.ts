/** 删一本书＝排一次「书目登记摘掉这一本」的落盘计划（纯函数·不碰盘）。
 *  使用时机：`POST /api/book` 的 `op:'delete'`（用例名 `deleteBook`）——目录整本归档由处理器做（要碰盘）。
 *  限制：登记里只剩一本＝不删（删了就没有书可写·旧口径不留空登记）；
 *        项目根那一本（`dir: '.'`·主书）不在可删范围——它的数据件就在项目根，归档等于搬走整个项目；
 *        删的是当前书＝`cur` 跟着移到剩下第一本（调用侧据此把句柄指过去）；
 *        件里原物上只换 `books` 与（必要时）`cur`·不套契约默认值、不重排键序（§8.12）。 */
import type { BooksFile } from '@contracts';

export interface BookDeletePlanInput {
    /** 书目登记件里原物（`readKindRaw`）。 */
    readonly current: BooksFile;
    readonly id: string;
}

export interface BookDeletePlan {
    /** 非空＝这一笔落不下去（400／404 由调用侧折状态码）。 */
    readonly error: string;
    readonly title: string;
    readonly dir: string;
    /** 摘掉这一本之后的登记（出错＝原物）。 */
    readonly next: BooksFile;
    /** `cur` 从被删那本移到了哪一本（删的不是当前书＝空串）。 */
    readonly curMovedTo: string;
}

export function planBookDelete(input: BookDeletePlanInput): BookDeletePlan {
    const empty: BookDeletePlan = {
        error: '',
        title: '',
        dir: '',
        next: input.current,
        curMovedTo: '',
    };
    const hit = input.current.books.find((book) => book.id === input.id);
    if (hit === undefined) {
        return { ...empty, error: `书目登记里没有这本书：${input.id}` };
    }
    if (hit.dir === '.' || hit.dir === '') {
        return { ...empty, error: '这一本的数据件就在项目根（dir 是 `.`）·不在可删范围' };
    }
    if (input.current.books.length <= 1) {
        return { ...empty, error: '书目里只剩这一本·删了就没有书可写（先建一本再接着删）' };
    }
    const left = input.current.books.filter((book) => book.id !== input.id);
    const wasCur = input.current.cur === input.id;
    const nextCur = wasCur ? (left[0]?.id ?? '') : input.current.cur;
    return {
        error: '',
        title: hit.title,
        dir: hit.dir,
        next: { ...input.current, cur: nextCur, books: left },
        curMovedTo: wasCur ? nextCur : '',
    };
}
