/** 新建作品卡片里的两小块＝「字段行」骨架（标签＋必填星号）与封面色板末尾那枚自定义取色。
 *  使用时机：`common/newBookCard.ts`（那一件已到 400 行软上限·把可复用的行骨架拆到这里·`ci:arch` 的 warn 不涨）。
 *  限制：只画不判——选中态与校验都留在卡片那一侧（这两个函数只吃现成的值）。 */
import { el } from '@ui/common/cells';

/** 旧 `:2704` 那一行的骨架：`<div class="nbk-f"><span>标 <b class="nbk-req">*</b></span>…<em>字数</em></div>`。 */
export function fieldRow(label: string, required: boolean): HTMLElement {
    const row = el('div', 'nbk-f');
    const span = document.createElement('span');
    span.textContent = `${label} `;
    if (required) {
        span.append(el('b', 'nbk-req', '*'));
    }
    row.append(span);
    return row;
}

/** 旧 `:2759`：色板末尾那一枚自定义取色（`<label class="nbk-sw nbk-swc">`＋`<input type="color">`）。
 *  `cover < 0`＝已经选了自定义色（那一枚要描上边）。 */
export function customSwatchEl(cover: number, custom: string): HTMLElement {
    const label = el('label', `nbk-sw nbk-swc${cover < 0 ? ' on' : ''}`);
    label.title = '自定义颜色：点开系统取色器';
    const input = document.createElement('input');
    input.type = 'color';
    input.id = 'nbk-color';
    input.value = custom;
    input.setAttribute('aria-label', '自定义封面颜色');
    const plus = el('i', null, '＋');
    plus.setAttribute('aria-hidden', 'true');
    label.append(input, plus);
    return label;
}
