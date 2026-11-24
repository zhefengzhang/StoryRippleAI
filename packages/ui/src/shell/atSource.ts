/** `@` 面板的取数那一层：书目录（`books` 切片）＋一本书的章清单（`chapters`）＋当前章的批／拍／正文（`beats`／`prose`）。
 *  使用时机：`shell/atPicker.ts` 每次需要读一层目录时调 `ensureBooks()`／`ensureData()`，取回来走 `onLoaded` 回叫重画。
 *  口径：`beats`／`prose` 两片按章取数（契约登记 `scope: 'chapter'`），所以一个 `AtSource` 只装**一章**的批拍正文；
 *        换章要重新 `ensureData()`（换书也要——上一个书的读数不能顶上来）。
 *  限制：取不到就说原因（`error()`），不把空目录画成「这一级是空的」；同一本来回钻不重复取（按 `bookId+chapter` 记住）。 */

import type { UiContext } from '@ui/common/panelSlot';
import type { TreeBook, TreeData } from '@ui/shell/atTree';

export interface AtSource {
    /** 书目录（还没取到＝null）。 */
    books(): TreeBook[] | null;
    /** 这本书这一章的读数（还没取到＝null）。 */
    data(): TreeData | null;
    /** 取数失败的原因（空串＝没有失败）。 */
    error(): string;
    /** 要书目录：已经取过／正在取就不再发一笔。 */
    ensureBooks(onLoaded: () => void): void;
    /** 要这一本这一章的读数：`bookId` 与当前读数的书一致、章也一致时不再取。 */
    ensureData(bookId: string, chapter: string, onLoaded: () => void): void;
    /** 这一份要不要作废（换书后旧书目录仍在，但批拍读数必须按新书重取）。 */
    clear(): void;
}

export interface AtSourceDeps {
    ctx: UiContext;
    /** 取数失败要说一句（状态条·禁静默）。 */
    warn(message: string): void;
    /** 这一件已经销毁了就别再改状态。 */
    alive(): boolean;
}

export function createAtSource(deps: AtSourceDeps): AtSource {
    const { ctx } = deps;
    let bookRows: TreeBook[] | null = null;
    let bookError = '';
    let booksPending = false;
    let dataRows: TreeData | null = null;
    let dataError = '';
    /** 正在取的那一把的键（`bookId|chapter`）：同一把不重复发。 */
    let dataPending = '';

    return {
        books(): TreeBook[] | null {
            return bookRows;
        },
        data(): TreeData | null {
            return dataRows;
        },
        error(): string {
            return dataError !== '' ? dataError : bookError;
        },
        ensureBooks(onLoaded: () => void): void {
            if (bookRows !== null || booksPending) {
                return;
            }
            booksPending = true;
            ctx.store
                .loadAs('books')
                .then((slice) => {
                    if (!deps.alive()) {
                        return;
                    }
                    bookRows = slice.rows.map((row) => ({
                        id: row.id,
                        title: row.title,
                        cur: row.cur,
                        chapters: row.chapters,
                    }));
                    bookError = '';
                    onLoaded();
                })
                .catch((error: unknown) => {
                    if (!deps.alive()) {
                        return;
                    }
                    bookRows = [];
                    bookError = `书目录没取到：${error instanceof Error ? error.message : String(error)}`;
                    deps.warn(bookError);
                    onLoaded();
                })
                .finally(() => {
                    booksPending = false;
                });
        },
        ensureData(bookId: string, chapter: string, onLoaded: () => void): void {
            if (bookId === '' || chapter === '') {
                return;
            }
            const key = `${bookId}|${chapter}`;
            if (dataPending === key) {
                return;
            }
            if (dataRows !== null && dataRows.id === bookId && dataRows.chapter === chapter) {
                return;
            }
            dataPending = key;
            Promise.all([
                ctx.store.loadAs('chapters'),
                ctx.store.loadAs('beats', { chapter }),
                ctx.store.loadAs('prose', { chapter }),
            ])
                .then(([chapterList, beats, prose]) => {
                    if (!deps.alive()) {
                        return;
                    }
                    dataRows = {
                        id: bookId,
                        chapters: chapterList.chapters,
                        beats: beats.rows.map((row) => ({
                            beatId: row.beatId,
                            batchId: row.batchId,
                            batchName: row.batchName,
                            sceneLabel: row.sceneLabel,
                            title: row.title,
                            syn: row.syn,
                            paraIds: row.paraIds,
                            dialogueCount: row.dialogueCount,
                        })),
                        paras: prose.rows.map((row) => ({ pid: row.paraId, text: row.text })),
                        chapter,
                    };
                    dataError = '';
                    onLoaded();
                })
                .catch((error: unknown) => {
                    if (!deps.alive()) {
                        return;
                    }
                    dataRows = { id: bookId, chapters: [], beats: [], paras: [], chapter };
                    dataError = `这一本的目录没取到：${error instanceof Error ? error.message : String(error)}`;
                    deps.warn(dataError);
                    onLoaded();
                })
                .finally(() => {
                    dataPending = '';
                });
        },
        clear(): void {
            bookRows = null;
            bookError = '';
            booksPending = false;
            dataRows = null;
            dataError = '';
            dataPending = '';
        },
    };
}
