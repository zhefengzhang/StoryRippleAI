/** 划词批注浮框＝旧 `tools/web/80-selection-notes.js` 的就地框（`openNoteInput()` `:110-165`·
 *  定位与改选 `repositionNoteBox()`／`showQuote()` `:64-80`·全局监听 `initNoteSel()` `:29-50`）：
 *  选完字贴一张 `div.notebox` 在选区下方 8px（出屏翻到选区上方·夹在视口里），不在面板里插表单。
 *  使用时机：任何「划一段原文 → 就地写一条批注」的面板共用一份（阅读屏、正文屏、工作台剧情／骨架／正文三面）。
 *  分工：这一件只管框本身（五段结构·定位·监听·提交·收框）——「这一笔落在哪一拍／那一段」由调用侧的 `resolve()`
 *        认面，落盘与提示由调用侧的 `submit()` 做（各屏自己打 `POST /api/note`·带自己那屏的 `rev` 与重取）。
 *  限制：样式一律用逐字节移植件里现成的那套（`.notebox`／`.nb-tag`／`.nb-quote`／`.nb-bind`／`.nb-foot`／`.nb-keys`
 *        在 `styles/shell-legacy-2.css:45-52`·输入框 `.inl` 在 `:43`·钮 `.act`／`.act.pri` 与会话芯片
 *        `.nbind`／`.schip` 在 `shell-legacy-1.css`）——本件不新写一条样式；
 *        「＋加批注」那种要手选落点的场景照旧走 `common/noteCreateForm.ts` 那张重型表单·两种形态不混用；
 *        挂在 `document`／`window` 上的监听只在 `destroy()` 里注销（面板 `unmount()` 必须调·§十七 5）。 */
import type { NoteTarget } from '@contracts';
import { el } from '@ui/runtime/dom';
import * as nb from '@ui/common/noteBox.css';
import { bindRow, sessChip } from '@ui/common/sessBind.css';
import { placeAnchor } from '@ui/spatial/anchorPopover';

/** 选区矩形（`Range.getBoundingClientRect()`·整页缩放后的视觉坐标·定位时自己折回布局像素）。 */
export interface SelRect {
    left: number;
    top: number;
    bottom: number;
}

/** 开一张框的入参＝旧 `openNoteInput(rect)` 那一份（`where`＝段类给 `pid`·拍类给拍号）。 */
export interface SelNoteSpec {
    rect: SelRect;
    quote: string;
    prefix: string;
    suffix: string;
    target: NoteTarget;
    where: string;
    /** 落点里的字段名（骨架候选级这类·原样递回调用侧）。 */
    field?: string;
    placeholder?: string;
}

/** 调用侧认面的结果（旧 `selTarget()` 那一层）：只说落在哪、引文在哪个块里——
 *  引文文本·矩形与前后 30 字都由本件按当前选区现量现取（改选时不必再回调用侧拼一遍）。 */
export interface SelNoteHit {
    target: NoteTarget;
    where: string;
    /** 带这句原文的那个块·前后各 30 字按它的 `textContent` 取。 */
    block: HTMLElement;
    /** 落点里的字段名（骨架候选级：`angle`／`winBy`／`hook`／`risk`／`newTerms`）。 */
    field?: string;
    /** 输入框的提示语（旧版拍类与段类各一句）。 */
    placeholder?: string;
}

/** 交出去的那一笔（本件不落盘·回 `true` 才算写成）。 */
export interface SelNoteDraft {
    target: NoteTarget;
    where: string;
    quote: string;
    prefix: string;
    suffix: string;
    comment: string;
    /** 落点里的字段名（只有骨架候选级这一类给·调用侧按它组请求）。 */
    field?: string;
}

export interface SelectionNotePop {
    /** 就地开框（已经开着＝只换引文与位置·不重建）。 */
    open(spec: SelNoteSpec): void;
    /** 收框（不写批注·选区留着）。 */
    close(): void;
    isOpen(): boolean;
    /** 收框并注销挂在 `document`／`window` 上的监听。 */
    destroy(): void;
}

/** 框里那三样要回手改的节点（`null`＝没开框·一次只开一张·旧 `NOTEBOX` 同一份）。 */
interface PopParts {
    node: HTMLElement;
    quote: HTMLElement;
    area: HTMLTextAreaElement;
}

/** 引文前后各带多少字进批注件（旧 `openNoteInput` 里那两个 `slice(±30)`）。 */
const quoteSpan = 30;

/** 按块里的原文取引文上下文（引文对不上块＝两个空串·旧口径同样不给假上下文）。 */
export function quoteAround(blockText: string, quote: string): { prefix: string; suffix: string } {
    const at = blockText.indexOf(quote);
    if (at < 0) {
        return { prefix: '', suffix: '' };
    }
    return {
        prefix: blockText.slice(Math.max(0, at - quoteSpan), at),
        suffix: blockText.slice(at + quote.length, at + quote.length + quoteSpan),
    };
}

/** 落点的一句说法（悬停与提示共用·与批注屏 `targetLabel` 同一口径·那边是屏私有的不跨面板引）。 */
function whereLabel(target: NoteTarget, where: string): string {
    if (target === 'beat') {
        return `拍 ${where}`;
    }
    if (target === 'scene') {
        return `批 ${where}`;
    }
    if (target === 'skel') {
        return `骨架候选 ${where}`;
    }
    if (target === 'chapter') {
        return '整章';
    }
    return where;
}

/** 认面认不出＝回 null（框随之收起）。 */
export interface SelectionNoteDeps {
    /** 把当前选区翻成落点（旧 `selTarget()`·只管「落在哪一拍／那一段」）。 */
    resolve(sel: Selection): SelNoteHit | null;
    /** 提交这一笔（回 `true`＝写成了：收框并清选区·回 `false`＝框留着·提示由调用侧说）。 */
    submit(draft: SelNoteDraft): Promise<boolean>;
}

export function createSelectionNotePop(deps: SelectionNoteDeps): SelectionNotePop {
    let parts: PopParts | null = null;
    let spec: SelNoteSpec | null = null;
    /** 开框那一刻的选区（改选与滚动都按它重新量·旧 `PENDSEL`＋`repositionNoteBox` 同一做法）。 */
    let live: Range | null = null;
    let timer = 0;
    let busy = false;
    let destroyed = false;

    /** 定位：贴选区下方 8px，放不下翻到选区上方，最后夹在视口里（旧 `repositionNoteBox()`）。
     *  坐标直接就是布局像素：页面缩放交给浏览器（Ctrl±）后不再有 `zoom` 折算层。
     *  翻与夹交给 `spatial/anchorPopover.ts`：批注框宽度固定，但选区可能在屏幕最右或最下。 */
    function place(rect: SelRect): void {
        if (parts === null) {
            return;
        }
        const placed = placeAnchor({
            anchor: { left: rect.left, top: rect.top, width: 0, height: rect.bottom - rect.top },
            size: { width: parts.node.offsetWidth, height: parts.node.offsetHeight },
            viewport: { width: window.innerWidth, height: window.innerHeight },
            prefer: [
                { side: 'bottom', align: 'start' },
                { side: 'top', align: 'start' },
            ],
            gap: 8,
            edge: 10,
        });
        parts.node.style.left = `${placed.left}px`;
        parts.node.style.top = `${placed.top}px`;
    }

    /** 量一次当前选区的矩形（选区被 DOM 重画拆掉＝回 null·按上一次的位置摆）。 */
    function measure(): SelRect | null {
        if (live === null || live.startContainer.parentElement === null) {
            return null;
        }
        const hit = live.getBoundingClientRect();
        if (hit.width === 0 && hit.height === 0) {
            return null;
        }
        return { left: hit.left, top: hit.top, bottom: hit.bottom };
    }

    /** 建框（五段＝`引文`标签／引文原文／绑定会话那行／文本框／动作排·旧 `NOTEBOX.innerHTML` 同一份）。 */
    function build(): PopParts {
        const node = el('div', { class: nb.box });
        const quote = el('div', { class: nb.quote });
        const bind = el('div', { class: nb.bind });
        const bindChip = el('span', { class: bindRow });
        bindChip.title =
            '这一条先落在「未绑定」分区·要交给某个会话：提交后在批注面点「归到绑定会话」（绑定本身在「会话」那一屏做）';
        bindChip.append(
            el('span', { class: 'lab', text: '会话分区' }),
            el('span', { class: `${sessChip} none`, text: '未绑定' })
        );
        bind.append(bindChip);
        const area = document.createElement('textarea');
        area.className = 'inl';
        area.rows = 3;
        const foot = el('div', { class: nb.foot });
        foot.append(el('span', { class: nb.keys, text: 'Ctrl+Enter 提交 · Esc 取消' }));
        const ok = document.createElement('button');
        ok.type = 'button';
        ok.className = 'act pri';
        ok.textContent = '提交批注';
        ok.addEventListener('click', () => {
            void commit();
        });
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.className = 'act';
        cancel.textContent = '取消';
        cancel.title = '关掉这个框（不写批注）';
        cancel.addEventListener('click', () => {
            close();
        });
        foot.append(ok, cancel);
        node.append(el('div', { class: nb.tag, text: '引文' }), quote, bind, area, foot);
        area.addEventListener('keydown', (event: Event) => {
            const key = event as KeyboardEvent;
            if (key.key === 'Escape') {
                key.preventDefault();
                key.stopPropagation();
                close();
                return;
            }
            if (key.key === 'Enter' && (key.ctrlKey || key.metaKey)) {
                key.preventDefault();
                void commit();
            }
        });
        document.body.append(node);
        return { node, quote, area };
    }

    function open(specNext: SelNoteSpec): void {
        if (destroyed) {
            return;
        }
        spec = specNext;
        const fresh = parts === null;
        const p = (parts ??= build());
        if (fresh) {
            p.area.focus();
        }
        p.area.placeholder = specNext.placeholder ?? '写批注…';
        p.area.title = `落点：${whereLabel(specNext.target, specNext.where)}`;
        p.quote.textContent = specNext.quote;
        const sel = window.getSelection();
        live = sel !== null && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
        place(specNext.rect);
    }

    function close(): void {
        if (parts === null) {
            return;
        }
        parts.node.remove();
        parts = null;
        spec = null;
        live = null;
    }

    /** 提交这一笔：写成才收框并清选区（没成＝框留着·让人接着写）。 */
    async function commit(): Promise<void> {
        if (parts === null || spec === null || busy) {
            return;
        }
        const comment = parts.area.value.trim();
        if (comment === '') {
            parts.area.focus();
            return;
        }
        busy = true;
        const written = await deps.submit({
            target: spec.target,
            where: spec.where,
            quote: spec.quote,
            prefix: spec.prefix,
            suffix: spec.suffix,
            comment,
            ...(spec.field === undefined ? {} : { field: spec.field }),
        });
        busy = false;
        if (written) {
            close();
            window.getSelection()?.removeAllRanges();
        }
    }

    /** 当前选区能不能起框（旧 `initNoteSel()` 那一条：框里选字不算·输入控件里选字不算·引文要有内容）。 */
    function hitFromSelection(): SelNoteSpec | null {
        const sel = window.getSelection();
        if (sel === null || sel.rangeCount === 0 || sel.isCollapsed) {
            return null;
        }
        const quote = sel.toString().trim();
        if (quote === '') {
            return null;
        }
        const host = sel.anchorNode?.parentElement ?? null;
        if (host === null) {
            return null;
        }
        if (parts !== null && parts.node.contains(host)) {
            return null;
        }
        if (host.closest('textarea, input, select, button, [contenteditable="true"]') !== null) {
            return null;
        }
        const hit = deps.resolve(sel);
        if (hit === null) {
            return null;
        }
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
            return null;
        }
        const context = quoteAround(hit.block.textContent ?? '', quote);
        return {
            rect: { left: rect.left, top: rect.top, bottom: rect.bottom },
            quote,
            prefix: context.prefix,
            suffix: context.suffix,
            target: hit.target,
            where: hit.where,
            ...(hit.field === undefined ? {} : { field: hit.field }),
            ...(hit.placeholder === undefined ? {} : { placeholder: hit.placeholder }),
        };
    }

    /** 松开鼠标才开框：拖字途中不出框不闪（旧 `initNoteSel()` 那 80 ms 延迟同一口径）。 */
    function onMouseUp(event: MouseEvent): void {
        if (destroyed) {
            return;
        }
        if (parts !== null && event.target instanceof Node && parts.node.contains(event.target)) {
            return;
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            const next = hitFromSelection();
            if (next === null) {
                // 点框外＝收框（与就地改同一口径）：点一下会把选区收成空·这里跟着收
                close();
                return;
            }
            open(next);
        }, 80);
    }

    /** 滚动与窗口改宽：框跟着选区走（`capture` 收屏内任何容器的滚动·`.rd-scroll`／`#d-list` 都是内层滚）。 */
    function onReposition(): void {
        if (parts === null || spec === null) {
            return;
        }
        place(measure() ?? spec.rect);
    }

    function onKeyDown(event: KeyboardEvent): void {
        if (parts !== null && event.key === 'Escape') {
            close();
        }
    }

    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('scroll', onReposition, true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);

    return {
        open,
        close,
        isOpen(): boolean {
            return parts !== null;
        },
        destroy(): void {
            destroyed = true;
            window.clearTimeout(timer);
            close();
            document.removeEventListener('mouseup', onMouseUp);
            document.removeEventListener('scroll', onReposition, true);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('resize', onReposition);
        },
    };
}
