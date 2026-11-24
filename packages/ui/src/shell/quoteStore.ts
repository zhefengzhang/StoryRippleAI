/** 会话引用清单（右栏会话框上那排 `第N章#7`／`第N章·拍2.1` 芯片）的本机存与复原。
 *  使用时机：`shell/aiRail.ts` 建栏时把上一次攒的接回来、每次改过引用（点芯片 ×／清空／发出去之后）落一份；
 *           面板删掉一条批注时走 `UiContext.uncite()` 把对应芯片摘掉，这一份跟着改写。
 *  口径：存的是「标签串」原样（不存折好的 @ 路径——换章、换书、改件之后路径会变，标签不会）；
 *        记一个书目录：换了书整份不接（标签只有章号，折路径时会落到当前这本书的件上）；
 *        接回来之前按数据件核一遍：批注在别处删了／上次没来得及收的那几条剔掉，不留在会话框里等着发出去指空；
 *        取不到那一章的批注件＝原样留着（不静默吞引用·`common/uiState.ts` 同一套「不拦页面」的口径）。 */
import type { UiContext } from '@ui/common/panelSlot';
import { localGet, localSet } from '@ui/common/uiState';
import { chapterOfLabel, noteIdOfLabel } from '@ui/shell/aiRailAsk';

const quotesKey = 'novel-platform:quotes';

export interface SavedQuotes {
    /** 存这份清单时在哪本书（空串＝当时还不知道是哪一本）。 */
    book: string;
    quotes: string[];
}

export interface RestoredQuotes {
    /** 这一局该摆在会话框里的引用（已剔掉不存在的批注）。 */
    quotes: string[];
    /** 现在这本书的目录（下次存这份清单时带上）。 */
    book: string;
    /** 剔掉了几条（「这条批注已经没了」要说出口）。 */
    dropped: number;
    /** 上一次那份是另一本书攒的＝整份没接。 */
    otherBook: boolean;
}

/** 本机存的那一份（没存过或存坏了回空）。 */
export function loadSavedQuotes(): SavedQuotes {
    const raw = localGet(quotesKey);
    if (raw === '') {
        return { book: '', quotes: [] };
    }
    try {
        const record = JSON.parse(raw) as { book?: unknown; quotes?: unknown };
        const list = Array.isArray(record.quotes)
            ? record.quotes.filter((item): item is string => typeof item === 'string' && item !== '')
            : [];
        return { book: typeof record.book === 'string' ? record.book : '', quotes: list };
    } catch {
        return { book: '', quotes: [] };
    }
}

/** 落一份（存不进去只影响下一局·不拦这一屏）。 */
export function saveQuotes(book: string, quotes: readonly string[]): void {
    localSet(quotesKey, JSON.stringify({ book, quotes: [...quotes] }));
}

/** 各章还在的批注号（取不到的那一章不列表＝它的引用原样留着）。 */
async function aliveByChapter(ctx: UiContext, labels: readonly string[]): Promise<Map<string, Set<string>>> {
    const table = new Map<string, Set<string>>();
    for (const label of labels) {
        const chapter = chapterOfLabel(label);
        if (chapter === '' || noteIdOfLabel(label) === '' || table.has(chapter)) {
            continue;
        }
        try {
            const slice = await ctx.store.loadAs('notes', { chapter });
            table.set(chapter, new Set(slice.rows.map((row) => String(row.id))));
        } catch {
            // 这一章取不到：不留表＝调用侧把它的引用保留。
        }
    }
    return table;
}

/** 接回上一次攒的引用：先判书，再按数据件剔掉已经不存在的批注，最后把净化后的那一份写回去。 */
export async function restoreQuotes(ctx: UiContext): Promise<RestoredQuotes> {
    const saved = loadSavedQuotes();
    let book = saved.book;
    try {
        const books = await ctx.store.loadAs('books');
        book = books.rows.find((row) => row.cur)?.dir ?? '';
    } catch {
        // 取不到书目：原样接回来（不拿猜出来的书范围删引用）。
        return { quotes: saved.quotes, book: saved.book, dropped: 0, otherBook: false };
    }
    if (saved.book !== '' && book !== '' && saved.book !== book) {
        saveQuotes(book, []);
        return { quotes: [], book, dropped: saved.quotes.length, otherBook: true };
    }
    if (saved.quotes.length === 0) {
        saveQuotes(book, []);
        return { quotes: [], book, dropped: 0, otherBook: false };
    }
    const alive = await aliveByChapter(ctx, saved.quotes);
    const kept = saved.quotes.filter((label) => {
        const id = noteIdOfLabel(label);
        if (id === '') {
            return true;
        }
        const set = alive.get(chapterOfLabel(label));
        return set === undefined || set.has(id);
    });
    saveQuotes(book, kept);
    return { quotes: kept, book, dropped: saved.quotes.length - kept.length, otherBook: false };
}
