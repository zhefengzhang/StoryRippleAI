/** 新建作品卡片里的三小块＝「字段行」骨架（标签＋必填星号）、封面色板末尾那枚自定义取色、
 *  以及一排单选 chip（全书篇幅／叙事节奏／单章篇幅这一族）。
 *  使用时机：`common/newBookCard.ts`（那一件已到 400 行软上限·把可复用的行骨架拆到这里·`ci:arch` 的 warn 不涨）。
 *  限制：只画不判——选中态与校验都留在卡片那一侧（这几个函数只吃现成的值）。 */
import { el } from '@ui/runtime/dom';
import {
    chip as cssChip,
    chips as cssChips,
    field as cssField,
    required as cssRequired,
    swatch as cssSwatch,
    swatchCustom as cssSwatchCustom,
} from '@ui/common/newBookForm.css';

/** 旧 `:2704` 那一行的骨架：`<div class="nbk-f"><span>标 <b class="nbk-req">*</b></span>…<em>字数</em></div>`。 */
export function fieldRow(label: string, required: boolean): HTMLElement {
    const row = el('div', { class: cssField });
    const span = document.createElement('span');
    span.textContent = `${label} `;
    if (required) {
        span.append(el('b', { class: cssRequired, text: '*' }));
    }
    row.append(span);
    return row;
}

/** 旧 `:2759`：色板末尾那一枚自定义取色（`<label class="nbk-sw nbk-swc">`＋`<input type="color">`）。
 *  `cover < 0`＝已经选了自定义色（那一枚要描上边）。 */
export function customSwatchEl(cover: number, custom: string): HTMLElement {
    const label = el('label', { class: `${cssSwatch} ${cssSwatchCustom}${cover < 0 ? ' on' : ''}` });
    label.title = '自定义颜色：点开系统取色器';
    const input = document.createElement('input');
    input.type = 'color';
    input.id = 'nbk-color';
    input.value = custom;
    input.setAttribute('aria-label', '自定义封面颜色');
    const plus = el('i', { text: '＋' });
    plus.setAttribute('aria-hidden', 'true');
    label.append(input, plus);
    return label;
}

/** 一排单选 chip（样式吃分类那一族的 `.nbk-chips`／`.nbk-chip`）：选中就整串存（标签即口径）。
 *  `dataKey` 是 chip 上的 `data-` 后缀（如 `nblen`）·点击把选中的值交给调用侧。 */
export function singleChipRow(spec: {
    label: string;
    options: readonly string[];
    dataKey: string;
    current(): string;
    pick(value: string): void;
}): { row: HTMLElement; paint(): void } {
    const box = el('div', { class: cssChips });
    const row = fieldRow(spec.label, false);
    row.append(box);
    function paint(): void {
        box.replaceChildren(
            ...spec.options.map((name) => {
                const on = spec.current() === name;
                const b = el('button', { class: `${cssChip}${on ? ' on' : ''}`, text: name });
                b.setAttribute('type', 'button');
                b.dataset[spec.dataKey] = name;
                b.setAttribute('aria-pressed', String(on));
                return b;
            })
        );
    }
    box.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const hit = target.closest<HTMLElement>(`[data-${spec.dataKey}]`);
        if (hit === null) {
            return;
        }
        const value = hit.dataset[spec.dataKey] ?? '';
        if (value !== '' && value !== spec.current()) {
            spec.pick(value);
        }
    });
    paint();
    return { row, paint };
}
