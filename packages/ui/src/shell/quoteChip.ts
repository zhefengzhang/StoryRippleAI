/** 会话引用芯片（§4 O：从 `aiRail.ts` 拆出——那边管右栏骨架与状态，这一份管芯片怎么画、哪一条在看；
 *  拆法同 `railGroups.ts`／`railSettings.ts`）。芯片口径照旧平台 `tools/web/99b-layer.js:236-300`：
 *  悬停序号出详情、点序号＝固定（再点同一条＝收起）、`×`＝去掉这一条引用。
 *  浮层本体（四段详情＋就地改批注正文·§4 O2）在 `shell/quotePop.ts`：这一份只决定「什么时候看哪一条」
 *  「摆在哪一枚芯片旁」「这条引用还在不在」，浮层里演什么、怎么收都由那一份说——两边的接缝是这里那四个回叫。
 *  样式零新增：芯片一族在 `legacy-1.css:226-231`（`.ar-q`／`.ar-q b`／`.ar-q button`）——代码之前挂的是
 *  `.arq`／`.arq-x`，出货 CSS 里一条都没有，所以引用上去是两团裸文本加一个没样式的裸叉（§4 O 的病根）。
 *  限制：新平台没有旧那套 `QUOTES` 数组，芯片上只有 `第18章·拍3.2`／`第18章#7` 这类标签串：带 `#` 的才是
 *  批注引用（能不能改正文，由 `quotePop.ts` 去批注切片里查了才知道·这里不猜）。 */
import type { UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/common/cells';
import { createQuotePop } from '@ui/shell/quotePop';

export interface QuoteChipsDeps {
    /** 芯片容器＝`#ar-quotes`（排布在 `legacy-1.css:224`）。 */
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
    /** 固定着的那条标签（空串＝没固定·悬停换的只是没固定的那一张）。 */
    let pinned = '';

    const labelOf = (node: HTMLElement): string => node.dataset.qh ?? '';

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
        overChip: () => host.querySelector('b[data-qh]:hover') !== null,
        // 进编辑态＝顺手固定这一条：正在写的字不该被「鼠标移出浮层」或「悬停别条」换走。
        onEditStart(label: string): void {
            pinned = label;
            markOn(label);
            const chip = chipFor(label);
            if (chip !== null) pop.place(chip);
        },
        onHidden(): void {
            pinned = '';
            markOn('');
        },
        // 这条批注在浮层里被摘掉了：会话框里那条引用跟着摘（不摘就是发出去指到一条不存在的批注）。
        dropCitation(label: string): void {
            drop(label);
        },
    });

    /** 把浮层摆回它现在这一条的芯片旁（滚动／改窗口大小／栏开合都走这一条）。 */
    function reposition(): void {
        const label = pinned !== '' ? pinned : pop.visibleLabel();
        if (label === '' || pop.hidden()) return;
        const chip = chipFor(label);
        if (chip !== null) pop.place(chip);
        else pop.close();
    }

    /** 点序号＝固定这一条（再点同一条＝收起）。固定的那张不被悬停换走、也不因点别处而收。 */
    function pin(label: string): void {
        if (label === '') return;
        if (pop.editing() === label) return; // 正在改这一条：点序号不打断这一框（要收先「取消」或 Esc）
        if (pinned === label && !pop.hidden()) {
            pop.close();
            return;
        }
        pinned = label;
        markOn(label);
        const chip = chipFor(label);
        if (chip !== null) pop.place(chip);
        pop.show(label, true);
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
            const chip = el('span', 'ar-q');
            chip.title = label;
            const num = el('b', null, label);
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
                if (pinned !== '') markOn(pinned);
            } else {
                pop.close();
            }
        }
    }

    /* ---------- 事件（都挂在容器上·芯片节点换了也不用重新接） ---------- */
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
        pin(labelOf(num));
    };

    /** 进出整个芯片才算进出（在序号与 `×` 之间移动不闪）。 */
    function hoveredChip(event: MouseEvent): HTMLElement | null {
        const chip = hit(event.target, '.ar-q');
        if (chip === null) return null;
        return event.relatedTarget instanceof Node && chip.contains(event.relatedTarget) ? null : chip;
    }

    const onOver = (event: MouseEvent): void => {
        if (pinned !== '') return; // 已固定（含编辑态）：不被悬浮抢走
        const num = hoveredChip(event)?.querySelector<HTMLElement>('b[data-qh]') ?? null;
        if (num !== null) pop.show(labelOf(num), false);
    };

    const onOut = (event: MouseEvent): void => {
        if (pinned === '' && hoveredChip(event) !== null) pop.hideSoon();
    };

    const onKey = (event: KeyboardEvent): void => {
        const num = hit(event.target, 'b[data-qh]');
        if (num === null) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            pin(labelOf(num));
        } else if (event.key === 'Escape') {
            pop.close();
        }
    };

    // Tab 到序号上也给看详情（回车／空格才固定）。
    const onFocusIn = (event: FocusEvent): void => {
        const num = hit(event.target, 'b[data-qh]');
        if (num !== null && pinned === '') pop.show(labelOf(num), false);
    };

    const onFocusOut = (event: FocusEvent): void => {
        if (pinned === '' && hit(event.target, 'b[data-qh]') !== null) pop.hideSoon();
    };

    host.addEventListener('click', onClick);
    host.addEventListener('mouseover', onOver);
    host.addEventListener('mouseout', onOut);
    host.addEventListener('keydown', onKey);
    host.addEventListener('focusin', onFocusIn);
    host.addEventListener('focusout', onFocusOut);
    // 滚动／改窗口大小时把浮层跟着芯片挪；栏收起／展开也照样（芯片换了位置或整个不显示）。
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    const railWatch = new MutationObserver(reposition);
    railWatch.observe(document.body, { attributes: true, attributeFilter: ['data-rail'] });

    return {
        paint,
        destroy(): void {
            host.removeEventListener('click', onClick);
            host.removeEventListener('mouseover', onOver);
            host.removeEventListener('mouseout', onOut);
            host.removeEventListener('keydown', onKey);
            host.removeEventListener('focusin', onFocusIn);
            host.removeEventListener('focusout', onFocusOut);
            window.removeEventListener('scroll', reposition, true);
            window.removeEventListener('resize', reposition);
            railWatch.disconnect();
            pop.destroy();
        },
    };
}
