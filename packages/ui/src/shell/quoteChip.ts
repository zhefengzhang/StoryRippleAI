/** 会话引用芯片（§4 O：从 `aiRail.ts` 拆出——那边管右栏骨架与状态，这一份管芯片怎么画、哪一条在看；
 *  拆法同 `railGroups.ts`／`railSettings.ts`）。芯片口径照旧平台 `tools/web/99b-layer.js:236-300`，一处改口
 *  （负责人 2026-11-29 定：不要鼠标悬浮就出批注信息）：**点序号才出详情**（再点同一条／点别处＝收起）、`×`＝去掉这一条引用。
 *  浮层本体（四段详情＋就地改批注正文·§4 O2）在 `shell/quotePop.ts`：这一份只决定「什么时候看哪一条」
 *  「摆在哪一枚芯片旁」「这条引用还在不在」，浮层里演什么、怎么收都由那一份说——两边的接缝是这里那三个回叫。
 *  样式零新增：芯片一族在 `legacy-1.css:226-231`（`.ar-q`／`.ar-q b`／`.ar-q button`）——代码之前挂的是
 *  `.arq`／`.arq-x`，出货 CSS 里一条都没有，所以引用上去是两团裸文本加一个没样式的裸叉（§4 O 的病根）。
 *  限制：新平台没有旧那套 `QUOTES` 数组，芯片上只有 `第18章·拍3.2`／`第18章#7` 这类标签串：带 `#` 的才是
 *  批注引用（能不能改正文，由 `quotePop.ts` 去批注切片里查了才知道·这里不猜）。 */
import type { UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/runtime/dom';
import { wireDismiss } from '@ui/spatial/dismiss';
import { createQuotePop } from '@ui/shell/quotePop';
import { chip as chipClass } from '@ui/shell/quoteChip.css';

export interface QuoteChipsDeps {
    /** 芯片容器＝`#ar-quotes`（排布在自家 `quoteChip.css.ts` 的 `quoteBox`）。 */
    host: HTMLElement;
    ctx: UiContext;
    /** 这一屏攒着的引用标签：数组由调用方持有，这里读写同一份、不另存。 */
    quotes(): string[];
    /** 去掉一条之后回叫（调用方据此同步「交给 AI」那一行的状态）。 */
    onChange(): void;
}

export interface QuoteChips {
    /** 按 `quotes()` 重画芯片。重画会换掉芯片节点：浮层还开着就跟着挪过去，那条引用没了就收掉浮层。 */
    paint(): void;
    destroy(): void;
}

export function createQuoteChips(deps: QuoteChipsDeps): QuoteChips {
    const { host, ctx } = deps;
    /** 详情层开着的那条标签（空串＝没开·现在只有点序号才开）。 */
    let shown = '';

    const labelOf = (node: HTMLElement): string => node.dataset.qh ?? '';

    /** 芯片上只摆批注序号（负责人 2026-11-29 定：章号不上胶囊）：`第3章#7` → `#7`；
     *  位置引用（`第3章·拍1.2`）没有序号可摆，就照标签串走（`legacy-1.css:223` 那句「默认只露批注序号」本来就是这一意）。
     *  章与拍在详情层头行里说（`quotePop.ts` 的 `headRow()`），全标签串另存在 `data-qh` 上·认章认序号都按它。 */
    const shortOf = (label: string): string => {
        const at = label.lastIndexOf('#');
        return at < 0 ? label : label.slice(at);
    };

    /** 序号那一枚 `<b data-qh>`（旧口径里的 `.ar-qn`·现在由 `.ar-q b` 命中样式）。 */
    function chipFor(label: string): HTMLElement | null {
        for (const node of Array.from(host.querySelectorAll<HTMLElement>('b[data-qh]'))) {
            if (labelOf(node) === label) return node;
        }
        return null;
    }

    function markOn(label: string): void {
        host.querySelectorAll<HTMLElement>('b[data-qh]').forEach((node) => {
            node.classList.toggle('on', labelOf(node) === label);
        });
    }

    const pop = createQuotePop({
        ctx,
        hasChip: (label: string) => chipFor(label) !== null,
        // 进编辑态：这一条本来就已经开着——同步高亮与摆位，不让人正在写的字被「点别处」换走。
        onEditStart(label: string): void {
            shown = label;
            markOn(label);
            const chip = chipFor(label);
            if (chip !== null) pop.place(chip);
        },
        onHidden(): void {
            shown = '';
            markOn('');
        },
        // 这条批注在浮层里被摘掉了：会话框里那条引用跟着摘（不摘就是发出去指到一条不存在的批注）。
        dropCitation(label: string): void {
            drop(label);
        },
    });

    /** 把浮层摆回它现在这一条的芯片旁（滚动／改窗口大小／栏开合都走这一条）。 */
    function reposition(): void {
        const label = pop.visibleLabel();
        if (label === '' || pop.hidden()) return;
        const chip = chipFor(label);
        if (chip !== null) pop.place(chip);
        else pop.close();
    }

    /** 点序号＝开／收这一条的详情层（点另一枚＝切过去；点别处也收，见 `onDocClick`）。 */
    function toggle(label: string): void {
        if (label === '') return;
        const editing = pop.editing();
        if (editing === label) return; // 正在改这一条：点序号不打断这一框（要收先「取消」或 Esc）
        if (editing !== '') return; // 正在改别条：不切走（切走了框里没落的字照样在·高亮却串了家）
        if (shown === label && !pop.hidden()) {
            pop.close();
            return;
        }
        if (!pop.hidden()) pop.close(); // 换一条：先收上一张（`close()` 会把 `shown` 与高亮一起归零）
        shown = label;
        markOn(label);
        const chip = chipFor(label);
        if (chip !== null) pop.place(chip);
        pop.show(label);
    }

    function drop(label: string): void {
        const list = deps.quotes();
        const at = list.indexOf(label);
        if (at >= 0) list.splice(at, 1);
        paint(); // 芯片没了：这一条的浮层跟着收（编辑中的会先说一句「没保存」）
        deps.onChange();
    }

    function paint(): void {
        host.replaceChildren();
        for (const label of deps.quotes()) {
            const chip = el('span', { class: chipClass });
            const num = el('b', { text: shortOf(label) });
            num.dataset.qh = label;
            num.setAttribute('role', 'button');
            num.tabIndex = 0;
            num.setAttribute('aria-label', `查看 ${label} 的内容`);
            chip.append(num);
            const off = document.createElement('button');
            off.type = 'button';
            off.dataset.qx = label;
            off.textContent = '×';
            off.title = '不带走这一条引用';
            off.setAttribute('aria-label', '从会话引用里去掉');
            chip.append(off);
            host.append(chip);
        }
        // 重画换掉了芯片节点：浮层还开着就把它挪到新节点上，那条引用不在了就收（编辑中的先问一句）。
        if (!pop.hidden()) {
            const label = pop.visibleLabel();
            const chip = label === '' ? null : chipFor(label);
            if (chip !== null) {
                pop.place(chip);
                if (shown !== '') markOn(shown);
            } else {
                pop.close();
            }
        }
    }

    /* ---------- 事件（芯片上的都挂在容器上·芯片节点换了也不用重新接；「点别处」那一下挂在 document 上） ---------- */
    function hit(target: EventTarget | null, selector: string): HTMLElement | null {
        return target instanceof Element ? target.closest<HTMLElement>(selector) : null;
    }

    const onClick = (event: MouseEvent): void => {
        const off = hit(event.target, '[data-qx]');
        if (off !== null) {
            drop(off.dataset.qx ?? '');
            return;
        }
        const num = hit(event.target, 'b[data-qh]');
        if (num === null) return;
        event.preventDefault();
        toggle(labelOf(num));
    };

    const onKey = (event: KeyboardEvent): void => {
        const num = hit(event.target, 'b[data-qh]');
        if (num === null) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggle(labelOf(num));
        } else if (event.key === 'Escape') {
            pop.close();
        }
    };

    /** 点别处收起：详情层不再因鼠标移出而收，点一下别的地方就是它的出口。编辑态不收（与旧口径那一处不同同一条·框里没落的字不该被一下点击掉）。
     *  判「在不在浮层里」用 `composedPath()` 不用 `target.closest()`：浮层里的钮（「删除」第一下）会在自己的 click 处理器里
     *  同步重画换掉节点，事件冒泡到 document 时 `target` 已经离开 DOM，`closest()` 一路认到空——作者报的「点删除没反应」
     *  就是这一笔：第一下刚把钮换成「确认删?」，同一下的 document 监听又把整层收掉（看着＝没反应）。事件路径里带着换掉之前的
     *  浮层本身，按路径判不受重画影响。 */
    const offDismiss = wireDismiss({
        isInsideEvent: (event) => {
            if (pop.hidden() || pop.editing() !== '') {
                return true; // 没开着或正在改：这一下不算「点别处」
            }
            const path = event.composedPath();
            if (path.some((node) => node instanceof Element && node.id === 'ar-qpop')) {
                return true; // 浮层里的钮／框不算「点别处」（重画换掉也算）
            }
            // 芯片上的那一下由 `onClick` 管（换条／收起）
            return event.target instanceof Element && host.contains(event.target);
        },
        onDismiss: () => {
            pop.close();
        },
        // 这一层不抢 Esc（右栏与面板有自己的 Esc 语义，旧实现也没抢）。
        escape: false,
    });

    host.addEventListener('click', onClick);
    host.addEventListener('keydown', onKey);
    // 滚动／改窗口大小时把浮层跟着芯片挪；栏收起／展开也照样（芯片换了位置或整个不显示）。
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    const railWatch = new MutationObserver(reposition);
    railWatch.observe(document.body, { attributes: true, attributeFilter: ['data-rail'] });

    return {
        paint,
        destroy(): void {
            host.removeEventListener('click', onClick);
            host.removeEventListener('keydown', onKey);
            offDismiss();
            window.removeEventListener('scroll', reposition, true);
            window.removeEventListener('resize', reposition);
            railWatch.disconnect();
            pop.destroy();
        },
    };
}
