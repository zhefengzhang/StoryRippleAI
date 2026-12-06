/** 已引用 skill 的那枚芯片（§4 M-b）：输入框上方一行，`.ar-skchip`（`legacy-2.css:203-210` 现成样式：
 *  外框 `.skc`、`i` 是那枚 ◆、`b` 是简名、`em` 是目录名、`✕` 是取消引用）。
 *  使用时机：`shell/aiRail.ts` 在 `skillPicker.ref()` 变了之后调 `paintSkillChip()`。
 *  口径照旧平台 `tools/web/99b-layer.js:3782-3791`（`paintSkillChip`）：没有引用＝整块 `.off` 收掉。
 *  限制：这里只管画——引用怎么来（`/` 面板选中）、怎么走（发出去之后）都在弹层与右栏那一件里。 */

import { el } from '@ui/runtime/dom';
import { chipDrop, chipRow, refChip } from '@ui/shell/railPicker.css';

export interface SkillChipDeps {
    /** 芯片容器＝`.ar-skchip`（挂在 `.ar-inwrap` 里的输入框上方）。 */
    host: HTMLElement;
    /** 点那枚 ✕：取消引用。 */
    onDrop(): void;
}

export interface SkillChip {
    /** 按当前引用重画（`null`＝没有引用，整块收掉）。 */
    paint(ref: { id: string; name: string; alias: string } | null): void;
    destroy(): void;
}

export function createSkillChip(deps: SkillChipDeps): SkillChip {
    const { host } = deps;
    host.id = 'ar-skchip';
    host.classList.add(chipRow, 'off');
    host.setAttribute('aria-label', '已引用的 skill');

    function paint(ref: { id: string; name: string; alias: string } | null): void {
        host.replaceChildren();
        host.classList.toggle('off', ref === null);
        if (ref === null) {
            return;
        }
        const chip = el('span', { class: refChip });
        chip.title = `已引用 skill《${ref.alias}》· 说一句要做什么`;
        chip.append(el('i', { text: '◆' }));
        chip.append(el('b', { text: ref.alias }));
        chip.append(el('em', { text: ref.name }));
        const drop = document.createElement('button');
        drop.type = 'button';
        drop.className = chipDrop;
        drop.textContent = '✕';
        drop.title = '取消这条 skill 引用';
        drop.setAttribute('aria-label', '取消引用');
        drop.addEventListener('click', () => {
            deps.onDrop();
        });
        chip.append(drop);
        host.append(chip);
    }

    paint(null);

    return {
        paint,
        destroy(): void {
            host.replaceChildren();
            host.classList.add('off');
        },
    };
}
