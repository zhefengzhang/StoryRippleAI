/** 批注屏栏头那三枚折叠选择（范围／状态／落点）＝按钮上只显当前那一项，点开竖着一列选项，选完自己收起。
 *  使用时机：`notes/notesPanel.ts` 的栏头（原来是三排 `.filter-chip`，把整屏的屏头撑成三行）。
 *  口径：同时只开一枚（换一枚时先收旧的那枚）；点浮层外／Esc 收；选项按 `options()` 现取，筛完不用重建控件，
 *        调 `paint()` 把按钮上的字刷新即可。
 *  限制：浮层挂 `document.body`（`position:fixed`·不被滚动容器裁掉），只在打开时才建节点；样式在
 *        `styles/notesScreen.css` 的 `.nsel`／`.nsel-pop` 两条里。 */
import { el } from '@ui/runtime/dom';
import * as css from '@ui/notes/notes.css';
import { placeAnchor } from '@ui/spatial/anchorPopover';
import { wireDismiss } from '@ui/spatial/dismiss';

export interface MenuOption {
    value: string;
    label: string;
}

export interface FilterMenuDeps {
    /** 这一枚管什么（按钮左半边与浮层顶上那一行都是它）。 */
    head: string;
    options(): readonly MenuOption[];
    current(): string;
    /** 选中一项之后（面板据此重取或重画）。 */
    pick(value: string): void;
}

export interface FilterMenu {
    readonly node: HTMLButtonElement;
    /** 按 `current()` 重写按钮上的值。 */
    paint(): void;
    destroy(): void;
}

/** 现在开着的那一枚（全局只留一枚·开新的先收旧的）。 */
let opened: (() => void) | null = null;

export function createFilterMenu(deps: FilterMenuDeps): FilterMenu {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = css.nsel;
    node.setAttribute('aria-haspopup', 'listbox');
    node.setAttribute('aria-expanded', 'false');
    const value = el('b', { class: css.nselValue });
    node.append(
        el('span', { class: css.nselKey, text: deps.head }),
        value,
        el('i', { class: css.nselCaret, text: '▾' })
    );
    let pop: HTMLElement | null = null;

    function close(): void {
        if (pop !== null) {
            pop.remove();
            pop = null;
        }
        node.classList.remove('on');
        node.setAttribute('aria-expanded', 'false');
        if (opened === close) {
            opened = null;
        }
        offDismiss?.();
        offDismiss = null;
    }

    /** 收掉「点外面收 / Esc 收」的登记（打开时由 `wireDismiss` 给）。 */
    let offDismiss: (() => void) | null = null;

    function open(): void {
        if (opened !== null) {
            opened();
        }
        const box = el('div', { class: css.pop });
        box.append(el('div', { class: css.popHead, text: deps.head }));
        const list = el('div', { class: css.popList });
        for (const option of deps.options()) {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = option.value === deps.current() ? `${css.popOption} on` : css.popOption;
            item.setAttribute('aria-current', option.value === deps.current() ? 'true' : 'false');
            item.textContent = option.label;
            item.addEventListener('click', () => {
                close();
                deps.pick(option.value);
            });
            list.append(item);
        }
        box.append(list);
        document.body.append(box);
        // 摆在按钮下方；下边放不下就翻到上方，左右夹回视口（旧版只夹左边，窄窗口里右半边会跑出屏幕）。
        const rect = node.getBoundingClientRect();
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
        pop = box;
        opened = close;
        node.classList.add('on');
        node.setAttribute('aria-expanded', 'true');
        offDismiss = wireDismiss({
            isInside: (target) => pop === null || pop.contains(target) || node.contains(target),
            onDismiss: () => {
                close();
                node.focus();
            },
        });
    }

    node.addEventListener('click', (event) => {
        event.stopPropagation();
        if (pop === null) {
            open();
        } else {
            close();
        }
    });

    return {
        node,
        paint(): void {
            value.textContent = deps.options().find((row) => row.value === deps.current())?.label ?? '';
        },
        destroy(): void {
            close();
        },
    };
}
