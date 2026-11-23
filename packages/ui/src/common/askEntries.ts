/** 台面「＋ 新段」「＋ 新拍」这两类入口＝旧 `newParaDialog()`（`99b-layer.js:3581`）与 `newBeatDialog()`（`:3567`）。
 *  口径（逐字照旧版那两段）：
 *  · 新段的开头**可选**（旧 placeholder 就写着「（可选）先写一句开头」·旧版 `askTx` 按 `v` 有无拼「，开头：」）；
 *  · 交给会话那句话＝`请在《书名》<章> 正文新增一段` ＋（开头非空时 `，开头：` 那一句）＋`（按执行包落笔）。`；
 *    台账里的 `ask` 不带最后那句（那是说给会话听的）·`title` ＝`(开头 || '新段').slice(0, 30)`；
 *  · `base` ＝交出去那一刻手上的段数／拍数（旧 `proseCount()`／`(beats()||[]).length`）；
 *  · 确认后两件一起做：先落会话请求台账、再走投递出口真投一次（旧 `reqAdd()` 加 `askSend()`）。
 *  限制：面板不自己发 postMessage·投递只走 `ctx.askSession`（没嵌／没绑定那两道闸门在 `shell/aiRailAsk`·不绕过）。 */
import type { UiContext } from '@ui/common/panelSlot';
import { errorText, queueAndAskSession } from '@ui/common/sessReqQueue';

/** 当前那本书的名字（旧 `BK.title || '本书'`·交给会话那句话里要带书名）。 */
async function bookTitle(ctx: UiContext): Promise<string> {
    try {
        const books = await ctx.store.loadAs('books');
        return books.rows.find((row) => row.cur)?.title ?? '';
    } catch (error) {
        ctx.notify(`书名没取到（交给会话那句话里写「本书」）：${errorText(error)}`, 'warn');
    }
    return '';
}

/** 交出去时手上的段数（旧 `proseCount(S.cur)`）·取不到回 `null` 并说出来（台账的 `base` 记空）。 */
async function proseCount(ctx: UiContext, chapter: string): Promise<number | null> {
    try {
        return (await ctx.store.loadAs('prose', { chapter })).rows.length;
    } catch (error) {
        ctx.notify(`当前段数没取到（台账的 base 记空）：${errorText(error)}`, 'warn');
    }
    return null;
}

/** 交出去时手上的拍数（旧 `(beats() || []).length`）·取不到回 `null` 并说出来。 */
async function beatCount(ctx: UiContext, chapter: string): Promise<number | null> {
    try {
        return (await ctx.store.loadAs('beats', { chapter })).rows.length;
    } catch (error) {
        ctx.notify(`当前拍数没取到（台账的 base 记空）：${errorText(error)}`, 'warn');
    }
    return null;
}

/** 没定章就不知道这一笔往哪一章交：说出来并把对话框留着（不静默、不交一笔没头的）。 */
function needChapter(ctx: UiContext, what: string): boolean {
    if (ctx.chapter.current() !== '') {
        return true;
    }
    ctx.notify(`先选一章再交（这一屏没定章·不知道把${what}交到哪一章）`, 'warn');
    return false;
}

/** 「新建一段正文」：开头可空·确认后落台账＋真投递。回 `false`＝这一笔没交出去（框留着）。 */
export async function askNewPara(ctx: UiContext, opening: string): Promise<boolean> {
    if (!needChapter(ctx, '这一段正文')) {
        return false;
    }
    const chapter = ctx.chapter.current();
    const book = await bookTitle(ctx);
    const head = `请在《${book === '' ? '本书' : book}》${chapter} 正文新增一段`;
    const ask = opening === '' ? head : `${head}，开头：${opening}`;
    const base = await proseCount(ctx, chapter);
    await queueAndAskSession(
        ctx,
        {
            kind: 'para',
            name: chapter,
            title: (opening === '' ? '新段' : opening).slice(0, 30),
            ask,
            expect: '本章正文多出一段',
            base,
        },
        { text: `${ask}（按执行包落笔）。` }
    );
    return true;
}

/** 「新建一张拍」：标题必填（旧 `:3570` 那一句）·确认后同样落台账＋真投递（旧版两处都调了 `askSend`）。 */
export async function askNewBeat(ctx: UiContext, title: string): Promise<boolean> {
    if (!needChapter(ctx, '这一张拍')) {
        return false;
    }
    const chapter = ctx.chapter.current();
    const book = await bookTitle(ctx);
    const ask = `请在《${book === '' ? '本书' : book}》${chapter} 按现有的批与场景接着排下一张拍「${title}」（先给梗概与台本）`;
    const base = await beatCount(ctx, chapter);
    await queueAndAskSession(
        ctx,
        { kind: 'beat', name: chapter, title, ask, expect: '本章多出一拍', base },
        { text: ask }
    );
    return true;
}
