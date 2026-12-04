/** 书库菜单＝顶栏书胶囊点开的那一枚浮层（旧 `99b-layer.js:2620-2652` `bookPop()`／`closeBkPop()`·点浮层外收起在 `:3598`）。
 *  口径：定位＝`#bkbtn` 的 `getBoundingClientRect()`（`left=max(8,r.left)`·`top=r.bottom+6`·`#bkpop` 在 `legacy-2.css:95` 是 `position:fixed`）；
 *        再点胶囊收起；点非当前书那一行＝切书（旧 `switchBook()`·服务端把 `cur` 指过去＋句柄换目录·页面整页重载）。
 *        行内读数照旧那串 `N 章 · 频道·题材`（没 `genre` 就只给章数）·`chapters<=1` 标「新」·当前书标「在写」。
 *        行尾一枚 🗑＝删书（二次确认·整本目录归档不销毁）：行本身不是 `<button>` 而是 `div[role=button]`——
 *        按钮套按钮按不下去，而逐字节件的 `.bkrow` 规则（`legacy-2.css:99-106`）本身就带 `position:relative`，
 *        贴到 div 上一字不差地照旧生效；🗑 靠绝对定位挂在行尾，不占行内的排布（旧基线那一屏没有这一枚）。
 *        菜单的样式全在逐字节移植件 `legacy-2.css:95-112`＋`:271-291`；只有 `.bkdel` 是新规则，写在 `base.css`。 */
import type { BookRowView } from '@contracts';
import { el } from '@ui/runtime/dom';
import { placeAnchor } from '@ui/spatial/anchorPopover';
import { wireDismiss } from '@ui/spatial/dismiss';
import * as styles from './bookPop.css';

export interface BookPopDeps {
    /** 书目登记里的每一本（含扫盘现算的章数）。 */
    rows(): readonly BookRowView[];
    /** 当前书 id。 */
    cur(): string;
    /** 点非当前书那一行＝切书。 */
    switchTo(id: string): void;
    /** 末尾那一行「新建作品」。 */
    newBook(): void;
    /** 行尾那枚 🗑＝删掉这一本（服务端把登记摘掉＋整本目录归档·页面据此整页重载）。 */
    removeBook(id: string): void;
}

export interface BookPop {
    /** 点胶囊：开着就收起、关着就弹出来。 */
    toggle(anchor: HTMLElement): void;
    close(): void;
}

/** 🗑 的两层提示：第一层说这一笔会归档到哪（可撤销）·第二层说再点一下才落盘。 */
const delHint = '删除这本书（二次确认·整本目录归档 tmp/备份/删除/·可撤销）';
const delArmedHint = '再点一下才落盘（整本目录归档 tmp/备份/删除/·可撤销）';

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
    /** 删书的二次确认：记着哪一本已经被点过第一下（菜单一收就作废）。 */
    let armedDelete = '';

    /** 收掉「点外面」监听（打开时由 `wireDismiss` 登记，关闭时调它）。 */
    let offDismiss: (() => void) | null = null;

    function close(): void {
        if (pop === null) {
            return;
        }
        pop.remove();
        pop = null;
        offDismiss?.();
        offDismiss = null;
    }

    /** 这一本可不可删：项目根那一本（`dir` 是 `.`·主书）不在可删范围（服务端同一口径·这里只是不给钮）。
     *  只剩一本也给删：删完就是「没有书」（负责人 2026-11-26 报的正是「唯一那一行没有删除钮」）。 */
    function deletable(row: BookRowView): boolean {
        return row.dir !== '' && row.dir !== '.';
    }

    /** 把上一枚已经点过第一下的 🗑 还原（只认一本·不然屏上会同时摆着两个「确认删?」）。 */
    function disarmDelete(): void {
        if (pop === null) {
            armedDelete = '';
            return;
        }
        for (const node of pop.querySelectorAll<HTMLElement>(`.${styles.del}.armed`)) {
            node.classList.remove('armed');
            node.textContent = '🗑';
            node.title = delHint;
            node.closest<HTMLElement>(`.${styles.row}`)?.classList.remove('armed');
        }
        armedDelete = '';
    }

    function bookRow(row: BookRowView, removable: boolean): HTMLElement {
        const cur = row.id === deps.cur();
        const fresh = isFresh(row);
        const line = el('div', {
            class: `${styles.row}${cur ? ' on' : ''}${fresh ? ' fresh' : ''}${removable ? ' bkrow-del' : ''}`,
        });
        line.setAttribute('role', 'button');
        line.setAttribute('tabindex', '0');
        line.dataset.bk = row.id;
        const dot = el('i', { class: styles.dot });
        dot.setAttribute('aria-hidden', 'true');
        line.append(dot, el('b', { text: row.title === '' ? row.id : row.title }), el('span', { text: subText(row) }));
        if (cur) {
            line.append(el('em', { class: `${styles.flag} cur`, text: '在写' }));
        }
        if (fresh) {
            line.append(el('em', { class: `${styles.flag} new`, text: '新' }));
        }
        if (removable) {
            const del = el('button', { class: styles.del, text: '🗑' });
            del.setAttribute('type', 'button');
            del.dataset.bkdel = row.id;
            del.title = delHint;
            del.setAttribute('aria-label', `删除《${row.title === '' ? row.id : row.title}》`);
            line.append(del);
        }
        return line;
    }

    function newGoRow(): HTMLElement {
        const button = el('button', { class: styles.newGo });
        button.id = 'bk-newgo';
        button.setAttribute('type', 'button');
        const plus = el('i', { text: '＋' });
        plus.setAttribute('aria-hidden', 'true');
        const texts = el('span', { class: styles.newText });
        texts.append(el('b', { text: '新建作品' }), el('em', { text: '填作品信息 · 自带第1章' }));
        const arrow = el('span', { class: styles.newArrow, text: '→' });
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
        box.append(el('div', { class: styles.popHead, text: '书库' }));
        const rows = deps.rows();
        for (const row of rows) {
            box.append(bookRow(row, deletable(row)));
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
            // 🗑 先判：它在行里，先判 `[data-bk]` 就变成「顺手切到这本书」了。
            const del = target.closest<HTMLElement>('[data-bkdel]');
            if (del !== null) {
                const id = del.dataset.bkdel ?? '';
                if (armedDelete !== id) {
                    disarmDelete();
                    armedDelete = id;
                    del.textContent = '确认删?';
                    del.classList.add('armed');
                    del.closest<HTMLElement>(`.${styles.row}`)?.classList.add('armed');
                    del.title = delArmedHint;
                    return;
                }
                disarmDelete();
                close();
                deps.removeBook(id);
                return;
            }
            const row = target.closest<HTMLElement>('[data-bk]');
            if (row !== null && (row.dataset.bk ?? '') !== deps.cur()) {
                close();
                deps.switchTo(row.dataset.bk ?? '');
            }
        });
        // 行是 `div[role=button]`：键盘上的回车／空格要跟鼠标那一下同权（框在 🗑 上时让它自己走原生激活）。
        box.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') {
                return;
            }
            const line = event.target;
            if (!(line instanceof HTMLElement) || line.dataset.bk === undefined) {
                return;
            }
            event.preventDefault();
            const id = line.dataset.bk ?? '';
            if (id !== '' && id !== deps.cur()) {
                close();
                deps.switchTo(id);
            }
        });
        document.body.append(box);
        pop = box;
        // 摆在书钮下方；下边放不下就翻到上方，左右夹回视口（旧版只夹左边）。
        const rect = anchor.getBoundingClientRect();
        const placed = placeAnchor({
            anchor: rect,
            size: { width: box.offsetWidth, height: box.offsetHeight },
            viewport: { width: window.innerWidth, height: window.innerHeight },
            prefer: [
                { side: 'bottom', align: 'start' },
                { side: 'top', align: 'start' },
            ],
            gap: 6,
            edge: 8,
        });
        box.style.left = `${placed.left}px`;
        box.style.top = `${placed.top}px`;
        box.dataset.side = placed.side;
        // 旧 `:3598`：点浮层与胶囊以外的地方就收起（胶囊那一下由 `toggle` 自己判开合）。
        // 浮层里的按钮会重画换掉节点，所以这个判得走捕获阶段、并且拿 `closest` 判身份（见 `spatial/dismiss.ts`）。
        offDismiss = wireDismiss({
            isInside: (target) =>
                !(target instanceof Element) || target.closest('#bkpop') !== null || target.closest('#bkbtn') !== null,
            onDismiss: close,
        });
    }

    return { toggle, close };
}
