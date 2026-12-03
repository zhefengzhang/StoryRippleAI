/** 换书就地重认＝当前书被删掉之后把页面接到剩下的第一本（不整页重载）。
 *  使用时机：书库菜单删掉的是**当前书**时由 `bookSwitch.deleteBook` 调（服务端已把 `cur` 移到剩下第一本）。
 *  口径：切片缓存键只带章号（`common/store.ts` `keyOf`）——换书后同名章会读到上一本的读数，所以整片清掉；
 *        本机章号（`novel-platform:c`）是上一本的，清掉后按新书的章清单重认（`resolveChapter` 同一把尺）；
 *        章级件两头要对上新书：章轨重取、右栏重取、当前屏重挂一次。
 *  限制：只做「重认」，不碰书目登记（登记已由服务端改好，调用侧重取过切片了）；不接管整页重载那条路（切书与建书照旧重载）。 */
import type { SliceStore } from '@ui/runtime/store';

export interface BookRebaseDeps {
    /** 页面切片仓库（清掉整片缓存——缓存键不含书，换书后会串到上一本）。 */
    readonly store: SliceStore;
    /** 丢掉本机记的章号（换书后上一本的章号作废）。 */
    forgetChapter(): void;
    /** 按新书的章清单重认开屏落哪一章。 */
    resolveChapter(): Promise<void>;
    /** 重取章表读数与顶栏胶囊（左栏与底栏都吃这一份）。 */
    refreshReadings(): Promise<void>;
    /** 右栏重取（批注账按新书重算）。 */
    refreshRail(): Promise<void>;
    /** 当前屏重挂一次（屏里的取数与筛选全部重走 store，章级件对新书）。 */
    remount(): Promise<void>;
}

export interface BookRebase {
    /** 接到剩下的那一本（删掉当前书之后调）。 */
    run(): Promise<void>;
}

export function createBookRebase(deps: BookRebaseDeps): BookRebase {
    /** 顺序要紧：先清缓存再认章（认章本身要取章清单·取到的是新书的）·最后才重挂屏。 */
    async function run(): Promise<void> {
        deps.store.reset();
        deps.forgetChapter();
        await deps.resolveChapter();
        await deps.refreshReadings();
        await deps.refreshRail();
        await deps.remount();
    }

    return { run };
}
