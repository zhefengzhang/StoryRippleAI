/** 书目一族＝书目登记件的现值指纹、建书后的收尾、切书与删书（从 `ui.ts` 抽出来·行为一字不变）。
 *  使用时机：顶栏那枚书胶囊点开的书库菜单（切书／删书／新建作品三件事都从这里出）；
 *            壳开局取一份书目切片填顶栏读数（`loadInitial()`）。
 *  口径：切书与建书是整页重载（`?sw=`／`?nb=`）·过来一句 toast 讲刚做了什么（旧 `resetToBook` 那句的对应物）；
 *        删书分两种：删掉的**不是**当前书＝原地重取书目切片（不重载·不闪·§0.2 ③：没必要的整页重载就是闪一下）；
 *        删掉的**是**当前书＝服务端把 `cur` 移到剩下第一本·那时才整页重载（当前书换了·章级件两头要对上）。
 *        动之前都带登记件的现值指纹做锁（判 2·`booksRev()` 取的就是那一份）；
 *        本机章号（`novel-platform:c`）在重载前清掉：留着就还挂着上一本的章·章级件两头对不上。
 *  限制：这一件只管书这一族·不碰章表与底栏读数；不挂监听（整页重载后自然重来）。 */
import type { BooksSlice } from '@contracts';
import { openNewBookCard } from '@ui/common/newBookCard';
import { requestApi } from '@ui/common/requestApi';
import type { SliceStore } from '@ui/runtime/store';

export interface BookSwitchDeps {
    /** 页面切片仓库（取书目切片·与壳共用同一份缓存）。 */
    store: SliceStore;
    /** 提示一句（顶栏那三件事出错时显性报错·禁静默）。 */
    notify: (message: string, level?: 'info' | 'warn' | 'error') => void;
    /** 书目那一族变了（删了一本·切了一本）：让壳把顶栏那一枚书胶囊与书库菜单重画·不重载页面。
     *  只重画那一枚：顶栏的页签与工具条与书目无关，整块清空重画就是闪一下（§0.2 ③）。 */
    onBooksChanged(): void;
    /** 删掉的是当前书：服务端已把 `cur` 移到剩下第一本·壳就地换到那一本（清切片缓存·重认章·重挂当前屏）。
     *  不整页重载：新建的书就是当前书（`planBookCreate` 把 `cur` 指过去），删它必然走到这一条路——
     *  整页重载在真机上就是白一下（负责人 2026-11-26 报「删完还是会闪」的真因）。 */
    rebase(): Promise<void>;
}

export interface BookSwitch {
    /** 当前书名（顶栏品牌旁那一枚胶囊）。 */
    bookLabel(): string;
    /** 书库菜单里的每一本（书目登记＋扫盘现算的章数）。 */
    bookRows(): BooksSlice['rows'];
    /** 当前书 id（菜单里标「在写」的那一本）。 */
    bookCur(): string;
    /** 书目登记件的现值指纹（建书与切书都要带它做锁·判 2）。 */
    booksRev(): Promise<string>;
    /** 开局取一份书目切片（读不到不填顶栏那一枚胶囊·不拦启动）。 */
    loadInitial(): Promise<void>;
    /** 切书（书库菜单里点非当前书那一行）。 */
    switchBook(id: string): void;
    /** 删书（菜单行尾那枚 🗑）。 */
    deleteBook(id: string): void;
    /** 新建作品（开旧那张 `.nbk-card` 卡片）。 */
    newBook(): void;
}

export function createBookSwitch(deps: BookSwitchDeps): BookSwitch {
    /** 当前书名（顶栏品牌旁那一枚胶囊·点开就是书库菜单）。 */
    let bookLabel = '';

    /** 书目切片（壳在启动时取一份·书胶囊点开的菜单与建书后的重取都用这一份·面板不各自再取）。 */
    let booksSlice: BooksSlice | null = null;

    /** 书目登记里的当前书指针与每一本（建书与切书都要带那份登记件的现值指纹·判 2）。 */
    async function booksRev(): Promise<string> {
        const slice = await deps.store.loadAs('books', { force: true });
        booksSlice = slice;
        bookLabel = slice.rows.find((row) => row.cur)?.title ?? '';
        return slice.rev;
    }

    /** 「新建作品」卡片建成之后：建书也把登记里的 `cur` 指到新那一本（服务端句柄跟着换目录＋监听重挂），
     *  页上同样清掉本机章号、整页重载到工作台（同切书／删书那两条）——不重载就还挂着上一本的章·章级件两头对不上。 */
    function createdBook(title: string): void {
        try {
            window.localStorage.removeItem('novel-platform:c');
        } catch {
            // 清不掉就算了：重载后按新书的章清单重认（新书只带它自带的那一章）。
        }
        window.location.assign(`/desk?nb=${encodeURIComponent(title)}`);
    }

    /** 书库菜单里点非当前书那一行＝切书（旧 `switchBook()`＋`resetToBook()`：切完书内状态清零、重拉这一本的章表、回工作台）。
     *  新平台走整页重载：上一本书的切片缓存、选中、滚动位都不留在页上（§陷阱「状态不泄漏」）；
     *  开屏落在哪一章由 `resolveChapter` 按新书的章清单重认（本机存的旧章号不在清单里就回落到第一本有正文的章）。 */
    async function switchBook(id: string): Promise<void> {
        try {
            const rev = await booksRev();
            const out = await requestApi('POST /api/book', { op: 'switch', id, rev });
            try {
                window.localStorage.removeItem('novel-platform:c');
            } catch {
                // 存不进去就算了：重载后会按新书的章清单重认。
            }
            const label = out.switched === '' ? out.id : out.switched;
            window.location.assign(`/desk?sw=${encodeURIComponent(label)}`);
        } catch (error) {
            deps.notify(error instanceof Error ? error.message : String(error), 'warn');
        }
    }

    /** 书库菜单行尾那枚 🗑＝删书（旧基线没这一钮·负责人 2026-11-23 要）：登记里摘掉这一本，
     *  整本目录归档进 `tmp/备份/删除/<书目录>`（不销毁·可撤销·与条目删除同一口径）。锁＝这份登记件的现值指纹（判 2）。
     *  两种情形都不整页重载（§0.2 ③：没必要的整页重载就是闪一下——负责人 2026-11-26 报的那一闪）：
     *  删掉的**不是**当前书＝当前书没换·只重画书目那一枚；
     *  删掉的**是**当前书＝服务端把 `cur` 移到剩下第一本·壳就地换过去（清切片与章号·重认章·重挂当前屏）。
     *  新建的书就是当前书（`planBookCreate` 把 `cur` 指到新那一本），所以「删掉刚建的那本别的书」走的是第二条路。 */
    async function deleteBook(id: string): Promise<void> {
        try {
            const rev = await booksRev();
            const wasCur = booksSlice?.cur === id;
            const out = await requestApi('POST /api/book', { op: 'delete', id, rev });
            const label = out.removed === '' ? out.id : out.removed;
            // 重取书目切片：删的是当前书时这一份里的 `cur` 已经是剩下的第一本。
            await booksRev();
            if (!wasCur) {
                // 删的不是当前书：当前书没换·章级件还是那些·只需把书库菜单与顶栏那一枚胶囊重画（不重载·不闪）。
                deps.onBooksChanged();
                deps.notify(`已删掉《${label}》`, 'info');
                return;
            }
            // 删的是当前书：章级件两头要对上（章轨、正文、拍、批注都按新书的目录解析）·但不必整页重载。
            deps.onBooksChanged();
            await deps.rebase();
            deps.notify(`已删掉《${label}》（整本目录已归档 tmp/备份/删除/·可撤销）`, 'info');
        } catch (error) {
            deps.notify(error instanceof Error ? error.message : String(error), 'warn');
        }
    }

    return {
        bookLabel: () => bookLabel,
        bookRows: () => booksSlice?.rows ?? [],
        bookCur: () => booksSlice?.cur ?? '',
        booksRev: () => booksRev(),
        async loadInitial(): Promise<void> {
            try {
                booksSlice = await deps.store.loadAs('books');
                bookLabel = booksSlice.rows.find((row) => row.cur)?.title ?? '';
            } catch {
                // 书目读不到就不填顶栏那一枚胶囊·不拦启动。
            }
        },
        switchBook: (id: string) => void switchBook(id),
        deleteBook: (id: string) => void deleteBook(id),
        newBook: () =>
            openNewBookCard({ notify: deps.notify, revOf: () => booksRev(), onCreated: (title) => createdBook(title) }),
    };
}
