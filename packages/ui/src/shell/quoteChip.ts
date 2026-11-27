/** 会话引用芯片＋序号详情浮层（§4 O：从 `aiRail.ts` 拆出——那边管右栏骨架与状态，这一份管芯片怎么画、详情怎么出；
 *  拆法同 `railGroups.ts`／`railSettings.ts`）。口径照旧平台 `tools/web/99b-layer.js:236-300`（`qPop`／`qShow`／`qPlace`／
 *  `qHideSoon`／`qPin`）：悬停序号出详情、点序号＝固定（再点收起）、浮层优先压在芯片上方（往下摆会盖住输入框和发送键）、
 *  左右夹在视口里、离开延迟 140ms 再收且指针已进到浮层就不收（防漏掉一次 mouseenter）。与旧口径一处不同（负责人
 *  2026-11-26 定的）：点别处不收「已固定」那一张，只有再点序号才收。
 *  样式零新增：芯片一族在 `legacy-1.css:226-231`（`.ar-q`／`.ar-q b`／`.ar-q button`）、浮层一族在 `:242-251`
 *  （`.ar-qpop`／`.aq-*`），全是现成的、只是之前没人用——代码挂的是 `.arq`／`.arq-x`，出货 CSS 里一条都没有，
 *  所以引用上去是两团裸文本加一个没样式的裸叉。
 *  限制：新平台没有旧那套 `QUOTES` 数组，芯片上只有 `第18章·拍3.2`／`第18章#7` 这类标签串：带 `#` 的按章号＋序号去
 *  `notes` 切片查引文／批注正文／状态；带 `·拍` 的是位置引用、没有批注正文；查不到就只显示标签串本身，不猜、不报错。 */
import type { NoteRowView } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/common/cells';
import { beatOfLabel, chapterOfLabel, noteIdOfLabel } from '@ui/shell/aiRailAsk';

/** 浮层里要说的那几段（查不到就只带标签串本身）。 */
interface QuoteDetail {
    /** 芯片上那个标签串（`第18章#7` 这类）。 */
    label: string;
    /** 批注序号（空串＝这一条不是批注·是位置引用）。 */
    id: string;
    chapter: string;
    where: string;
    quote: string;
    comment: string;
    status: string;
    /** 这一条算哪种：查到批注／位置引用／没查到。 */
    kind: 'note' | 'pos' | 'none';
}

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
    /** 按 `quotes()` 重画芯片。重画会换掉芯片节点：固定着的那条若还在就跟着挪过去，不在了就收掉浮层。 */
    paint(): void;
    destroy(): void;
}

/** 芯片与浮层之间有个小缝：离开芯片延迟这么久再收，缝里移动不算离开。 */
const hideDelayMs = 140;
const edgePx = 8; // 浮层夹在视口里留的边距
const gapPx = 6; // 浮层与芯片之间的缝

/** 正文那一格空着时说什么（三种情况三种说法·不替负责人编内容）。 */
function emptyWord(kind: QuoteDetail['kind']): string {
    if (kind === 'pos') return '（这一条是位置引用·没有批注正文）';
    if (kind === 'none') return '（没查到这一条·只给标签串）';
    return '（这条批注没有正文）';
}

export function createQuoteChips(deps: QuoteChipsDeps): QuoteChips {
    const { host, ctx } = deps;
    let pop: HTMLElement | null = null;
    /** 固定着的那条标签（空串＝没固定·悬停换的只是没固定的那一张）。 */
    let pinned = '';
    /** 浮层现在显示的那条。 */
    let shown = '';
    let hideTimer = 0;
    /** 详情要异步查：期间又悬停／点了别条或已收起，这一份就丢掉，不往浮层上乱盖。 */
    let token = 0;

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

    /** 浮层只有一份，挂在 `document.body` 上（`position:fixed`·不属于右栏）。 */
    function popNode(): HTMLElement {
        if (pop !== null && pop.isConnected) return pop;
        const node = el('div', 'ar-qpop');
        node.id = 'ar-qpop';
        node.hidden = true;
        node.addEventListener('mouseenter', () => window.clearTimeout(hideTimer));
        node.addEventListener('mouseleave', () => {
            if (pinned === '') hideSoon();
        });
        document.body.append(node);
        pop = node;
        return node;
    }

    /** 这一条挂在哪儿（说法与 `notes/noteRows.ts` 的 `targetLabel()` 一致·那边是批注面板私有的）。 */
    function whereOf(row: NoteRowView): string {
        const kind = row.target ?? 'para';
        if (kind === 'beat') return `拍 ${row.beatId ?? '?'}`;
        if (kind === 'scene') return `批 ${row.sceneId ?? '?'}`;
        if (kind === 'chapter') return '整章';
        if (kind === 'asset') {
            const name = (row.path ?? '').split('/').pop() ?? '';
            return `资产 ${name === '' ? '?' : name}`;
        }
        return row.pid !== undefined ? `段 ${row.pid}` : `第${row.paraId ?? '?'}段`;
    }

    /** 从标签串认这条是什么，再按需去批注切片里查正文（取不到／没查到＝只给标签串·不弹错误）。 */
    async function detailOf(label: string): Promise<QuoteDetail> {
        const chapter = chapterOfLabel(label) || ctx.chapter.current();
        const id = noteIdOfLabel(label);
        const beat = beatOfLabel(label);
        const bare = (kind: QuoteDetail['kind'], where: string): QuoteDetail => ({
            label,
            id,
            chapter,
            where,
            quote: '',
            comment: '',
            status: '',
            kind,
        });
        if (id === '') return bare('pos', beat === '' ? '' : `拍 ${beat}`);
        if (chapter === '') return bare('none', '');
        try {
            const row = (await ctx.store.loadAs('notes', { chapter })).rows.find((item) => String(item.id) === id);
            if (row === undefined) return bare('none', '');
            return {
                label,
                id,
                chapter,
                where: whereOf(row),
                quote: row.quote,
                comment: row.comment,
                status: row.status.trim(),
                kind: 'note',
            };
        } catch {
            return bare('none', '');
        }
    }

    /** 四段照旧口径：`.aq-h`（`#序号`＋章号／位置＋状态胶囊）／`.aq-q`（引文）／`.aq-c`（批注正文）／`.aq-t`（提示行）。 */
    function render(detail: QuoteDetail, isPinned: boolean): void {
        const node = popNode();
        const head = el('div', 'aq-h');
        head.append(el('b', null, detail.id === '' ? detail.label : `#${detail.id}`));
        const where = [detail.chapter, detail.where].filter((part) => part !== '').join(' · ');
        if (where !== '') head.append(el('span', null, where));
        if (detail.status !== '') head.append(el('em', null, detail.status));
        node.replaceChildren(head);
        if (detail.quote !== '') node.append(el('div', 'aq-q', detail.quote));
        node.append(el('div', 'aq-c', detail.comment === '' ? emptyWord(detail.kind) : detail.comment));
        node.append(el('div', 'aq-t', isPinned ? '已固定 · 再点序号收起' : '点序号可固定'));
        node.hidden = false;
        markOn(detail.label);
        place();
    }

    function place(): void {
        if (pop === null || pop.hidden) return;
        const chip = chipFor(pinned === '' ? shown : pinned);
        if (chip === null) {
            hide();
            return;
        }
        const rect = chip.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
            hide(); // 栏收起（`body[data-rail="off"] #airail>*{display:none}`）：浮层别挂在空位上
            return;
        }
        const w = pop.offsetWidth;
        const h = pop.offsetHeight;
        const left = Math.max(edgePx, Math.min(window.innerWidth - w - edgePx, rect.left - 2));
        // 优先压在芯片上方：芯片就贴在输入框上沿，往下摆会盖住输入框和发送键
        let top = rect.top - h - gapPx;
        if (top < edgePx) top = rect.bottom + gapPx;
        top = Math.max(edgePx, Math.min(top, window.innerHeight - h - edgePx));
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
    }

    function hide(): void {
        pinned = '';
        shown = '';
        token += 1;
        window.clearTimeout(hideTimer);
        hideTimer = 0;
        if (pop !== null) pop.hidden = true;
        markOn('');
    }

    function hideSoon(): void {
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => {
            // 芯片与浮层之间有个小缝：指针若已进到浮层（或还在序号上）就别收，防漏掉一次 mouseenter
            if (pop !== null && pop.matches(':hover')) return;
            if (host.querySelector('b[data-qh]:hover') !== null) return;
            hide();
        }, hideDelayMs);
    }

    /** 出详情（`pinNow`＝这一条是点固定的）。查完才落浮层：查期间换了一条／芯片被重画换掉就不出。 */
    function show(label: string, pinNow: boolean): void {
        if (label === '' || chipFor(label) === null) return;
        const mine = ++token;
        shown = label;
        window.clearTimeout(hideTimer);
        void detailOf(label).then((detail) => {
            if (mine !== token || chipFor(detail.label) === null) return;
            render(detail, pinNow || pinned === detail.label);
        });
    }

    /** 点序号＝固定这一条（再点同一条＝收起）。固定的那张不被悬停换走、也不因点别处而收。 */
    function pin(label: string): void {
        if (label === '') return;
        if (pinned === label && pop !== null && !pop.hidden) {
            hide();
            return;
        }
        pinned = label;
        show(label, true);
    }

    function drop(label: string): void {
        const list = deps.quotes();
        const at = list.indexOf(label);
        if (at >= 0) list.splice(at, 1);
        if (shown === label || pinned === label) hide();
        paint();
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
        // 重画换掉了芯片节点：固定着的那条若还在就跟着挪过去，不在了就收掉浮层
        if (pop !== null && !pop.hidden) {
            if (pinned !== '' && chipFor(pinned) !== null) place();
            else hide();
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
        if (pinned !== '') return; // 已固定：不被悬浮抢走
        const num = hoveredChip(event)?.querySelector<HTMLElement>('b[data-qh]') ?? null;
        if (num !== null) show(labelOf(num), false);
    };

    const onOut = (event: MouseEvent): void => {
        if (pinned === '' && hoveredChip(event) !== null) hideSoon();
    };

    const onKey = (event: KeyboardEvent): void => {
        const num = hit(event.target, 'b[data-qh]');
        if (num === null) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            pin(labelOf(num));
        } else if (event.key === 'Escape') {
            hide();
        }
    };

    // Tab 到序号上也给看详情（回车／空格才固定）。
    const onFocusIn = (event: FocusEvent): void => {
        const num = hit(event.target, 'b[data-qh]');
        if (num !== null && pinned === '') show(labelOf(num), false);
    };

    const onFocusOut = (event: FocusEvent): void => {
        if (pinned === '' && hit(event.target, 'b[data-qh]') !== null) hideSoon();
    };

    const onReflow = (): void => place();

    host.addEventListener('click', onClick);
    host.addEventListener('mouseover', onOver);
    host.addEventListener('mouseout', onOut);
    host.addEventListener('keydown', onKey);
    host.addEventListener('focusin', onFocusIn);
    host.addEventListener('focusout', onFocusOut);
    // 滚动／改窗口大小时把浮层跟着芯片挪；栏收起／展开也照样（芯片换了位置或整个不显示）。
    window.addEventListener('scroll', onReflow, true);
    window.addEventListener('resize', onReflow);
    const railWatch = new MutationObserver(onReflow);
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
            window.removeEventListener('scroll', onReflow, true);
            window.removeEventListener('resize', onReflow);
            railWatch.disconnect();
            hide();
            if (pop !== null) {
                pop.remove();
                pop = null;
            }
        },
    };
}
