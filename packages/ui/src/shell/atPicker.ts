/** `@` 内容引用面板（§4 M-b 的右半边·弹层那一层）：输入框里敲「行首或空白后的 `@路径`」，沿
 *  书 → 章 → 批 → 拍 → 剧情／正文 → 段 逐级下钻，选中就把「`@完整路径 `（带尾空格）」写回输入框——
 *  文本是唯一真源，不留隐藏状态（手写、改字、删字都不打架）。
 *  使用时机：右栏会话框 `#ar-in` 的 `input` 与 `keydown` 都先过这一件；它和 `skillPicker.ts` 抢同一个输入框，
 *            两套面板同时只开一个（`sync()` 里先叫对方让位）。
 *  分工：层级与列表在 `atTree.ts`·取数在 `atSource.ts`·画在 `atView.ts`·这一件只管键位与输入框改写。
 *  样式零新增：`.ar-sk`／`.ar-sk-i`／`.at-crumb`／`.at-cb`／`.at-i`／`.at-pick` 全在 `legacy-2.css:215-260`。
 *  键位（旧 `99b-layer.js:1055-1080` 同口径）：`↑↓` 移动 · `Tab` 只往下钻 · `↵` 引用这一级 · `←`／退格 退一级 ·
 *  `Esc` 取消并把输入框还原到开面板前 · 面板开着时 `Ctrl+Enter` 仍发送（这一条不许被抢）。 */
import { el } from '@ui/runtime/dom';
import type { UiContext } from '@ui/common/panelSlot';
import { createAtSource } from '@ui/shell/atSource';
import { group, levelItems, splitSeg, trailPath, walk, type AtItem, type TrailStep } from '@ui/shell/atTree';
import { renderAtPanel } from '@ui/shell/atView';
import { atBox, atCrumb, pickerBox, pickerFoot, pickerHead, pickerList } from '@ui/shell/railPicker.css';

export interface AtPickerDeps {
    /** 面板挂哪儿＝`.ar-inwrap`（`.ar-sk` 靠这一格 `bottom:100%` 定位）。 */
    host: HTMLElement;
    /** 要盯的那个输入框（`#ar-in`）。 */
    input: HTMLTextAreaElement;
    ctx: UiContext;
    /** 已经开着 `/` 面板时不许抢。 */
    skillOpen(): boolean;
    /** 这一下要开面板：叫 `/` 面板让位。 */
    closeSkill(): void;
    /** 面板开／关（`.ar-chat` 空态引导让位用）。 */
    onDim(open: boolean): void;
}

export interface AtPicker {
    open(): boolean;
    /** 输入框任何改动之后调。 */
    sync(): void;
    /** 输入框 `keydown`：面板吃着这一下就回 true（调用侧不再往下走）。 */
    onKey(event: KeyboardEvent): boolean;
    destroy(): void;
}

/** 记号在框里的那一段（`@` 的下标＋它后面的路径；`held`＝光标已经走进后面那句话）。 */
interface Mark {
    start: number;
    seg: string;
    held: boolean;
}

export function createAtPicker(deps: AtPickerDeps): AtPicker {
    const { host, input, ctx } = deps;
    const box = el('div', { class: `${pickerBox} ${atBox} off` });
    box.id = 'ar-at';
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-label', '引用书籍内容');
    const head = el('div', { class: pickerHead });
    const crumb = el('span', { class: atCrumb });
    crumb.id = 'ar-at-crumb';
    const level = el('em');
    level.id = 'ar-at-lv';
    head.append(crumb, level);
    const body = el('div', { class: pickerList });
    body.id = 'ar-at-l';
    const foot = el('div', { class: pickerFoot });
    foot.id = 'ar-at-f';
    box.append(head, body, foot);
    host.append(box);

    let isOpen = false;
    let query = '';
    let sel = 0;
    let items: AtItem[] = [];
    let trail: TrailStep[] = [];
    let mark: Mark = { start: 0, seg: '', held: false };
    /** 开面板之前那句话（`Esc` 取消要还原到这一版·不含刚敲的 `@词`）。 */
    let base: { value: string; pos: number } | null = null;
    let destroyed = false;
    const source = createAtSource({
        ctx,
        alive: () => !destroyed,
        warn: (message) => {
            ctx.notify(message, 'warn');
        },
    });

    /** 记号在框里的结束位置：替换只替记号本身，后面写好的话留着（旧 `atCut`）。 */
    function markEnd(): number {
        return mark.start + 1 + mark.seg.length;
    }

    function fit(): void {
        if (!isOpen) {
            return;
        }
        const room = input.getBoundingClientRect().top - 14;
        const chrome = box.offsetHeight - body.offsetHeight;
        const height = Math.max(92, Math.min(244, Math.round(room - chrome)));
        if (Math.abs((Number.parseFloat(body.style.maxHeight) || 0) - height) > 1) {
            body.style.maxHeight = `${height}px`;
        }
    }

    /** 这一级空着时说什么：还没取到／没有匹配／只列当前章／真的空，四种说法分开。 */
    function emptyWord(): string {
        if (source.books() === null) {
            return '取书目录…';
        }
        if (source.data() === null) {
            return '取这一本的目录…';
        }
        if (query !== '') {
            return `这一级没有匹配「${query}」的项`;
        }
        if (trail.length >= 2 && source.data()?.chapter !== (trail[1]?.chapter ?? '')) {
            return '这一级只列当前章（换到那一章再来钻批／拍）';
        }
        return '这一级是空的';
    }

    function paint(): void {
        box.classList.toggle('off', !isOpen);
        if (!isOpen) {
            body.replaceChildren();
            return;
        }
        renderAtPanel(
            { crumb, body, foot, level },
            {
                trail,
                items,
                sel,
                held: mark.held,
                error: source.error(),
                empty: emptyWord(),
                onGoTo: goTo,
                onEnter: enter,
                onTake: take,
            }
        );
        fit();
    }

    function repaint(): void {
        items = levelItems(trail, source.books() ?? [], source.data());
        if (query !== '') {
            const q = query.toLowerCase();
            items = items.filter((item) => `${item.label} ${item.sub}`.toLowerCase().includes(q));
        }
        sel = Math.min(sel, Math.max(0, items.length - 1));
        paint();
    }

    /** 按路径重算层级（缺哪本／哪一章的读数就在这里要下一笔）。 */
    function settle(): void {
        const split = splitSeg(mark.seg);
        query = split.q;
        const result = walk(split.parts, source.books() ?? [], source.data());
        trail = result.steps;
        repaint();
        const again = (): void => {
            if (isOpen) {
                settle();
            }
        };
        if (result.needBook !== '') {
            source.ensureData(result.needBook, ctx.chapter.current(), again);
            return;
        }
        if (result.needChapter !== '') {
            source.ensureData(trail[0]?.bookId ?? '', result.needChapter, again);
        }
    }

    /** 光标前最后那个 `@` 之后的片段（旧 `atAt`）；`held`＝记号还在、光标已经走进后面那句话（旧 `atHeld`）。 */
    function atAt(): Mark | null {
        const value = input.value;
        const pos = input.selectionStart ?? value.length;
        const head = value.slice(0, pos);
        const direct = /(^|[\s（(【「])(@[^\s@]*)$/.exec(head);
        if (direct !== null) {
            return { start: direct.index + group(direct, 1).length, seg: group(direct, 2).slice(1), held: false };
        }
        if (!isOpen) {
            return null;
        }
        const behind = /(^|[\s（(【「])@([^\s@]*)/.exec(head);
        if (behind === null) {
            return null;
        }
        const end = behind.index + group(behind, 1).length + 1 + group(behind, 2).length;
        if (end >= pos) {
            return null;
        }
        return { start: behind.index + group(behind, 1).length, seg: group(behind, 2), held: true };
    }

    /** 只替记号那一小段（`@` 与路径），后面的话留在原位。 */
    function writeSegment(next: string): void {
        const value = input.value;
        const pos = input.selectionStart ?? value.length;
        const cut = Math.max(pos, markEnd());
        input.value = value.slice(0, mark.start) + `@${next}` + value.slice(cut);
        const caret = mark.start + 1 + next.length;
        mark.seg = next;
        input.setSelectionRange(caret, caret);
        input.focus();
    }

    /** 退一级＝按文本把路径削掉最后一段（`←`／退格／面包屑都走这里）。 */
    function trimSeg(): void {
        const seg = mark.seg.replace(/\/+$/, '');
        if (seg === '') {
            close(true);
            return;
        }
        const cut = seg.lastIndexOf('/');
        writeSegment(cut >= 0 ? seg.slice(0, cut + 1) : '');
        settle();
    }

    /** 回到第 n 级（0＝书级）：面包屑点哪一格回哪一格。 */
    function goTo(n: number): void {
        const pre = trailPath(trail, n);
        writeSegment(pre === '' ? '' : `${pre}/`);
        settle();
    }

    /** 往下钻：把「@词」换成「@路径前缀/」（旧 `enterAt`；当前书的书名不进路径）。 */
    function enter(item: AtItem): void {
        if (!item.hasChild) {
            take(item);
            return;
        }
        if (item.kind === 'book') {
            const hit = (source.books() ?? []).find((row) => row.id === item.key);
            writeSegment(hit !== undefined && hit.cur ? '' : `${item.path}/`);
        } else {
            writeSegment(`${item.path}/`);
        }
        settle();
    }

    /** 引用：把正在敲的「@词」换成「@完整路径 」（带尾空格），面板收起（旧 `takeAt`）。 */
    function take(item: AtItem): void {
        writeSegment(`${item.path} `);
        base = null;
        close(false);
        ctx.notify(`已引用 ${item.path}`, 'info');
    }

    function close(restore: boolean): void {
        if (!isOpen) {
            return;
        }
        if (restore) {
            // Esc／点外面＝取消：输入框退回打开面板之前（旧 `closeAtPop(true)`）。
            if (base !== null && !mark.held) {
                input.value = base.value;
                input.setSelectionRange(base.pos, base.pos);
            } else {
                // 钉着记号写正文的途中取消：只摘掉那个 @记号，后面写的话留着。
                const value = input.value;
                input.value = value.slice(0, mark.start) + value.slice(markEnd());
                input.setSelectionRange(mark.start, mark.start);
            }
        }
        isOpen = false;
        query = '';
        base = null;
        items = [];
        sel = 0;
        trail = [];
        mark = { start: 0, seg: '', held: false };
        box.classList.add('off');
        body.replaceChildren();
        deps.onDim(false);
    }

    function move(step: number): void {
        if (items.length === 0) {
            return;
        }
        sel = (sel + step + items.length) % items.length;
        paint();
    }

    function sync(): void {
        if (deps.skillOpen()) {
            close(false);
            return;
        }
        const hit = atAt();
        if (hit === null) {
            close(false);
            return;
        }
        if (!isOpen) {
            isOpen = true;
            sel = 0;
            const value = input.value;
            const pos = input.selectionStart ?? value.length;
            base = { value: value.slice(0, hit.start) + value.slice(pos), pos: hit.start };
            deps.closeSkill();
            deps.onDim(true);
        }
        mark = hit;
        if (source.books() === null) {
            repaint();
            source.ensureBooks(() => {
                if (isOpen) {
                    settle();
                }
            });
            return;
        }
        settle();
    }

    return {
        open(): boolean {
            return isOpen;
        },
        sync,
        onKey(event: KeyboardEvent): boolean {
            if (!isOpen) {
                return false;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                move(event.key === 'ArrowDown' ? 1 : -1);
                return true;
            }
            if (event.key === 'Enter') {
                if (event.ctrlKey || event.metaKey || event.altKey) {
                    // 面板开着时 Ctrl+Enter 仍然发送（这一条不许被抢）。
                    return false;
                }
                if (mark.held) {
                    // 钉住态＝光标已经走进后面那句话：↵ 是「把这句发出去」，由调用侧接手。
                    close(false);
                    return false;
                }
                event.preventDefault();
                if (items.length === 0) {
                    close(false);
                    return true;
                }
                const item = items[sel];
                if (item !== undefined) {
                    take(item);
                }
                return true;
            }
            if (event.key === 'Tab') {
                if (event.ctrlKey || event.metaKey || event.altKey) {
                    return false;
                }
                event.preventDefault();
                const item = items[sel];
                if (item !== undefined && item.hasChild) {
                    enter(item);
                }
                // Tab 只钻入、不落定（旧口径：末级只提示「↵ 确认」）。
                return true;
            }
            if (event.key === 'ArrowLeft' && query === '') {
                event.preventDefault();
                trimSeg();
                return true;
            }
            if (event.key === 'Backspace' && !event.ctrlKey && !event.metaKey && !event.altKey && query === '') {
                event.preventDefault();
                trimSeg();
                return true;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                close(true);
                return true;
            }
            return false;
        },
        destroy(): void {
            destroyed = true;
            close(false);
            box.remove();
        },
    };
}
