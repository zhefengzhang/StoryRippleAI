/** 书库菜单＝顶栏书胶囊点开的那一枚浮层（旧 `99b-layer.js:2620-2652` `bookPop()`／`closeBkPop()`·点浮层外收起在 `:3598`）。
 *  口径：定位＝`#bkbtn` 的 `getBoundingClientRect()`（`left=max(8,r.left)`·`top=r.bottom+6`·`#bkpop` 在 `legacy-2.css:95` 是 `position:fixed`）；
 *        再点胶囊收起；点非当前书那一行＝切书（旧 `switchBook()`·服务端把 `cur` 指过去＋句柄换目录·页面整页重载）。
 *        行内读数照旧那串 `N 章 · 频道·题材`（没 `genre` 就只给章数）·`chapters<=1` 标「新」·当前书标「在写」。
 *        样式全在逐字节移植件 `legacy-2.css:95-112`＋`:271-291`，这里只贴类名、不写新规则。 */
import type { BookRowView } from '@contracts';
import { el } from '@ui/common/cells';

export interface BookPopDeps {
    /** 书目登记里的每一本（含扫盘现算的章数）。 */
    rows(): readonly BookRowView[];
    /** 当前书 id。 */
    cur(): string;
    /** 点非当前书那一行＝切书。 */
    switchTo(id: string): void;
    /** 末尾那一行「新建作品」。 */
    newBook(): void;
}

export interface BookPop {
    /** 点胶囊：开着就收起、关着就弹出来。 */
    toggle(anchor: HTMLElement): void;
    close(): void;
}

/** 旧 `:2632` 的 `fresh`：章数不超过 1 本就算「新书」（自带第 1 章的那一本）。 */
function isFresh(row: BookRowView): boolean {
    return (row.chapters ?? 0) <= 1;
}

/** 旧 `:2633` 的 `sub`＝`N 章`＋有题材时再带 `· 频道·题材`。 */
function subText(row: BookRowView): string {
    const meta = row.meta ?? {};
    const genre = typeof meta['genre'] === 'string' ? meta['genre'] : '';
    const channel = typeof meta['channel'] === 'string' ? meta['channel'] : '';
    const count = `${row.chapters ?? 0} 章`;
    return genre === '' ? count : `${count} · ${channel}·${genre}`;
}

export function createBookPop(deps: BookPopDeps): BookPop {
    let pop: HTMLElement | null = null;

    function onOutside(event: MouseEvent): void {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        // 旧 `:3598`：点浮层与胶囊以外的地方就收起（胶囊那一下由 `toggle` 自己判开合）。
        if (target.closest('#bkpop') !== null || target.closest('#bkbtn') !== null) {
            return;
        }
        close();
    }

    function close(): void {
        if (pop === null) {
            return;
        }
        pop.remove();
        pop = null;
        document.removeEventListener('click', onOutside, true);
    }

    function bookRow(row: BookRowView): HTMLElement {
        const cur = row.id === deps.cur();
        const fresh = isFresh(row);
        const button = el('button', `bkrow${cur ? ' on' : ''}${fresh ? ' fresh' : ''}`);
        button.setAttribute('type', 'button');
        button.dataset.bk = row.id;
        const dot = el('i', 'bkdot');
        dot.setAttribute('aria-hidden', 'true');
        button.append(dot, el('b', null, row.title === '' ? row.id : row.title), el('span', null, subText(row)));
        if (cur) {
            button.append(el('em', 'bkflag cur', '在写'));
        }
        if (fresh) {
            button.append(el('em', 'bkflag new', '新'));
        }
        return button;
    }

    function newGoRow(): HTMLElement {
        const button = el('button', 'bknewgo');
        button.id = 'bk-newgo';
        button.setAttribute('type', 'button');
        const plus = el('i', null, '＋');
        plus.setAttribute('aria-hidden', 'true');
        const texts = el('span', 'bknewtx');
        texts.append(el('b', null, '新建作品'), el('em', null, '填作品信息 · 自带第1章'));
        const arrow = el('span', 'bknewar', '→');
        arrow.setAttribute('aria-hidden', 'true');
        button.append(plus, texts, arrow);
        return button;
    }

    function toggle(anchor: HTMLElement): void {
        if (pop !== null) {
            close();
            return;
        }
        close();
        const box = el('div', null);
        box.id = 'bkpop';
        box.append(el('div', 'bkpop-h', '书库'));
        for (const row of deps.rows()) {
            box.append(bookRow(row));
        }
        box.append(newGoRow());
        box.addEventListener('click', (event: MouseEvent) => {
            const target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            if (target.closest('#bk-newgo') !== null) {
                close();
                deps.newBook();
                return;
            }
            const row = target.closest<HTMLElement>('[data-bk]');
            if (row !== null && (row.dataset.bk ?? '') !== deps.cur()) {
                close();
                deps.switchTo(row.dataset.bk ?? '');
            }
        });
        document.body.append(box);
        pop = box;
        const rect = anchor.getBoundingClientRect();
        box.style.left = `${Math.max(8, Math.round(rect.left))}px`;
        box.style.top = `${Math.round(rect.bottom + 6)}px`;
        document.addEventListener('click', onOutside, true);
    }

    return { toggle, close };
}
