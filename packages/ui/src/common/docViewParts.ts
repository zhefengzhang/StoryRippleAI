/** `docView.ts` 的零件：建节点小工具、可见档的四档色／名、右侧那两枚改删钮、自由文本段与「加一条」行。
 *  使用时机：`renderFactDoc`／`renderChapterDoc` 组装内容时调这里。
 *  限制：只建节点与写内联样式（值一律 `var(--x)`），不碰数据、不持状态；类名沿用 `.md` 那一套（零新增 CSS）。 */
import type { FactVisibility } from '@contracts';

/** 一行的可见档 → 色条（written 不上色；其余三档取 `tokens.css` 的令牌）。 */
const visibilityColors: readonly (readonly [FactVisibility, string])[] = [
    ['written', ''],
    ['author-only', 'var(--amber)'],
    ['to-reveal', 'var(--accent)'],
    ['undecided', 'var(--info)'],
];

const visibilityLabels: readonly (readonly [FactVisibility, string])[] = [
    ['written', '正文'],
    ['author-only', '作者侧'],
    ['to-reveal', '待揭示'],
    ['undecided', '未定'],
];

export function colorOf(visibility: FactVisibility): string {
    return visibilityColors.find(([name]) => name === visibility)?.[1] ?? '';
}

export function labelOf(visibility: FactVisibility): string {
    return visibilityLabels.find(([name]) => name === visibility)?.[1] ?? visibility;
}

/** 容器：`host` 已经是 `.md` 时不动它（调用方已经建好那一层），否则补上（同一套排版）。 */
export function ensureMd(host: HTMLElement): void {
    if (!host.classList.contains('md')) {
        host.classList.add('md');
    }
}

export function el(tag: string, className: string, text?: string): HTMLElement {
    const node = document.createElement(tag);
    if (className !== '') {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

/** 一条右侧的「改／删」两枚小钮（复用 `.act` 那一套现成样式）。`withDelete=false` 时只出「改」
 *  （自由文本那三段的「清空」在编辑面里给，不在行头上放一枚长得一样的「删」）。 */
export function appendItemOps(
    head: HTMLElement,
    index: number,
    handler: (index: number, op: 'edit' | 'delete') => void,
    withDelete = true
): void {
    const ops = el('span', 'ops');
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'act';
    edit.title = '改这一条';
    edit.textContent = '改';
    edit.addEventListener('click', (event) => {
        event.stopPropagation();
        handler(index, 'edit');
    });
    ops.append(edit);
    if (withDelete) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'act dan';
        del.title = '删这一条';
        del.textContent = '删';
        del.addEventListener('click', (event) => {
            event.stopPropagation();
            handler(index, 'delete');
        });
        ops.append(del);
    }
    head.append(ops);
}

/** 末尾那一行「加一条」（一行小字钮·样式走 `.act`）。 */
export function appendAddRow(host: HTMLElement, label: string, onClick: () => void): void {
    const row = el('p', '');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'act';
    button.textContent = label;
    button.addEventListener('click', onClick);
    row.append(button);
    host.append(row);
}
