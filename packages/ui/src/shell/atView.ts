/** `@` 面板的画笔（§4 M-b·只画不判）：面包屑、当前级那一列、底部键位提示。
 *  使用时机：`shell/atPicker.ts` 每次层级或选中变了就调 `renderAtPanel()`；键位与输入框改写不在这一件里。
 *  口径照旧平台 `tools/web/99b-layer.js:4030-4060`（`paintAtList`）：每项右侧一枚「引用」钮＝就引这一级，
 *        点主体＝往下钻；当前书的书名不占面包屑（`.at-cb` 那一格留空）。
 *  样式零新增：`.ar-sk-h`／`.at-crumb`／`.at-cb`／`.ar-sk-i.at-i`／`.at-pick`／`.ar-sk-f` 全在 `legacy-2.css:215-260`。 */

import { el } from '@ui/runtime/dom';
import { trailCrumb, type AtItem, type TrailStep } from '@ui/shell/atTree';
import { atCrumbItem, atPick, itemDesc, itemName, pickerItem, pickerNone } from '@ui/shell/railPicker.css';

export interface AtPanelView {
    /** 面包屑那一格 `.at-crumb`。 */
    crumb: HTMLElement;
    /** 列表那一格 `.ar-sk-l`。 */
    body: HTMLElement;
    /** 底部键位那一格 `.ar-sk-f`。 */
    foot: HTMLElement;
    /** 头上那枚 `<em>`（写书名或「当前书」）。 */
    level: HTMLElement;
}

export interface AtPanelState {
    trail: readonly TrailStep[];
    items: readonly AtItem[];
    sel: number;
    /** `@` 记号钉住了（光标已走进后面那句话）。 */
    held: boolean;
    /** 取数失败的原因（空串＝没有失败）：挂在头那枚 `em` 的 `title` 上。 */
    error: string;
    /** 这一级空着时说什么（由弹层那一侧按「还没取到／没有匹配／只列当前章」判）。 */
    empty: string;
    /** 面包屑点了第 n 级。 */
    onGoTo(to: number): void;
    /** 点主体：有下一级就往下钻。 */
    onEnter(item: AtItem): void;
    /** 点「引用」钮（或末级主体）：就引这一级。 */
    onTake(item: AtItem): void;
}

/** 按当前状态把三块内容重画一遍（`mousedown` 抢在 blur 之前：点选不该丢掉输入框里已经写好的字）。 */
export function renderAtPanel(view: AtPanelView, state: AtPanelState): void {
    view.crumb.replaceChildren();
    const rows = trailCrumb(state.trail);
    rows.forEach((row, index) => {
        if (index > 0) {
            view.crumb.append(el('i', { text: '›' }));
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = index === rows.length - 1 ? `${atCrumbItem} on` : atCrumbItem;
        button.textContent = row.label;
        button.title = `回到「${row.label}」这一级`;
        button.addEventListener('mousedown', (event) => {
            event.preventDefault();
            state.onGoTo(row.to);
        });
        view.crumb.append(button);
    });
    const first = state.trail[0];
    view.level.textContent = first === undefined ? '书' : first.bookCur ? '当前书' : first.bookTitle;
    view.level.title = state.error;
    view.body.replaceChildren();

    if (state.items.length === 0) {
        const none = el('div', { class: pickerNone });
        none.textContent = state.empty;
        view.body.append(none);
        view.foot.innerHTML = '<span>← 返回上一级 · Esc 关闭</span>';
        return;
    }

    state.items.forEach((item, index) => {
        const row = el('div', {
            class: index === state.sel ? `${pickerItem} at-i on` : `${pickerItem} at-i`,
        });
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', index === state.sel ? 'true' : 'false');
        row.append(el('span', { class: itemName, text: item.label }));
        row.append(el('span', { class: itemDesc, text: item.sub }));
        const pick = document.createElement('button');
        pick.type = 'button';
        pick.className = atPick;
        pick.textContent = '引用';
        pick.title = '就引用这一级（↵ 同）';
        pick.addEventListener('mousedown', (event) => {
            event.preventDefault();
            event.stopPropagation();
            state.onTake(item);
        });
        row.append(pick);
        row.addEventListener('mousedown', (event) => {
            // 点主体＝往下钻（旧口径）；末级没有下面可钻，就照「引用」办。
            if (event.target instanceof HTMLElement && event.target.closest(`.${atPick}`) !== null) {
                return;
            }
            event.preventDefault();
            if (item.hasChild) {
                state.onEnter(item);
                return;
            }
            state.onTake(item);
        });
        view.body.append(row);
    });
    view.foot.innerHTML =
        '<span>↑↓ 移动 · Tab 进入 · Enter 确认</span><span>Esc 关闭 · ← 返回</span>' +
        (state.held ? '<span>@ 钉在这一级 · 点条目就引用</span>' : '') +
        `<b>${state.items.length} 项</b>`;
    const on = view.body.querySelector('.at-i.on');
    if (on instanceof HTMLElement) {
        on.scrollIntoView({ block: 'nearest' });
    }
}
