/** 会话引用芯片的详情浮层（§4 O 的浮层本体 ＋ §4 O2 就地改这条批注的正文、删这条批注）。
 *  口径照旧平台 `tools/web/99b-layer.js:236-300`（`qPop`／`qShow`／`qPlace`／`qHideSoon`）：悬停出、点序号固定（再点收）、
 *  优先压在芯片上方（往下摆会盖住输入框与发送钮）、左右夹视口、离开延迟 140 ms 再收且指针已进浮层就不收。
 *  与旧口径一处不同（负责人 2026-11-26 定）：点别处不收「已固定」那张，只有再点序号才收。
 *  O2（负责人 2026-11-29 定）：查到批注正文的那一条给「修改」（正文那一格换成输入框＋「保存」／「取消」·
 *  `POST /api/note/edit`）与「删除」（两下确认·`POST /api/note/delete`·删成顺手摘掉这条会话引用）。
 *  分工：这一份管浮层本体——显示什么、摆在哪一枚芯片旁、什么时候收；底下那一行的钮与输入框在 `quotePopRow.ts`，
 *  「读一条批注／写回／删除」在 `quoteNote.ts`（与批注屏 `notes/notesPanel.ts` 那两道同一把尺·判 2）。
 *  限制：编辑态不因悬停移出／换条／芯片重画而收；`Esc` 先退编辑态、再撤「确认删?」、最后才关浮层；那条引用被去掉或
 *        栏收起＝硬收，手上有没落的字要说一句（不谎称已保存）；正文不得清空在浮层里先讲（服务端同一口径）。
 *        样式：浮层壳与四段在逐字节件 `legacy-1.css:242-251`（不动一个字节），编辑态与确认态在自家 `quoteChip.css`。 */
import type { UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/common/cells';
import { deleteQuoteNote, emptyWord, noteDetailOf, writeNoteComment, type QuoteNoteDetail } from '@ui/shell/quoteNote';
import { createQuotePopRow } from '@ui/shell/quotePopRow';

export interface QuotePopDeps {
    ctx: UiContext;
    /** 这一条的芯片还在不在（引用摘掉之后，浮层不该继续摆在空气上）。 */
    hasChip(label: string): boolean;
    /** 指针还停在某一枚芯片上吗（芯片与浮层之间有个小缝·别为这道缝收浮层）。 */
    overChip(): boolean;
    /** 进编辑态＝调用侧固定这一条并摆回它自己的芯片旁；浮层收掉＝调用侧退回高亮。 */
    onEditStart(label: string): void;
    onHidden(): void;
    /** 这条批注被删掉了＝调用侧把会话框里那条引用摘掉（不摘就是发出去指到一条不存在的批注）。 */
    dropCitation(label: string): void;
}

export interface QuotePop {
    /** 查这一条的详情并显示（`pinNow`＝这一条是点固定的）。 */
    show(label: string, pinNow: boolean): void;
    /** 把浮层摆到这一枚芯片旁。 */
    place(chip: HTMLElement): void;
    /** 收浮层（编辑态不让收），回「收没收成」。 */
    hide(): boolean;
    /** 硬收：连编辑态一起收（那条引用被去掉、栏收起、右栏卸载）。 */
    close(): void;
    /** 延迟收（指针离开芯片或浮层）。编辑态不收。 */
    hideSoon(): void;
    hidden(): boolean;
    /** 正在改的那一条标签（空串＝没在改）。 */
    editing(): string;
    /** 浮层现在显示的那一条标签（空串＝没显示）。 */
    visibleLabel(): string;
    destroy(): void;
}

/** 芯片与浮层之间有个小缝：离开芯片延迟这么久再收，缝里移动不算离开。 */
const hideDelayMs = 140;
const edgePx = 8; // 浮层夹在视口里留的边距
const gapPx = 6; // 浮层与芯片之间的缝

export function createQuotePop(deps: QuotePopDeps): QuotePop {
    const { ctx } = deps;
    /** 浮层只有一份，挂在 `document.body` 上（`position:fixed`·不属于右栏）。 */
    let node: HTMLElement | null = null;
    let shown = '';
    /** 显示出来的这一条是不是「点序号固定」来的（决定提示行那句说法）。 */
    let pinnedShown = false;
    /** 屏上现在这一份详情（编辑框初值、写回与删除要带的章号／指纹都从它取）。 */
    let detail: QuoteNoteDetail | null = null;
    /** 浮层摆在哪一枚芯片旁（重画与改了宽度之后按它重新摆）。 */
    let anchor: HTMLElement | null = null;
    /** 详情异步查：期间又换条或已收起，这一份就丢掉，不往浮层上乱盖。 */
    let token = 0;
    let hideTimer = 0;
    /** 正在改的那一条标签（空串＝没在改）。 */
    let editing = '';
    /** 写回／删除在路上：同一笔不重复发（重发＝写两遍）。 */
    let busy = false;
    /** 「删除」第一下只把钮换成「确认删?」（与其余屏那两下同一口径·换一条／Esc 就撤）。 */
    let armedDelete = false;
    /** 浮层里就地要说的一句（正文清空／写回失败·不只让屏底状态条一闪而过）。 */
    let message = '';

    const row = createQuotePopRow({
        onEdit: () => {
            const got = detail;
            if (got !== null) startEdit(got);
        },
        onSave: () => void save(false),
        onQuit: () => quitEdit(),
        onDelete: () => askDelete(),
    });

    /** 框里现在写的字（没开编辑框＝null）。 */
    function drafted(): string | null {
        const box = row.currentArea();
        return box === null ? null : box.value;
    }

    function ensure(): HTMLElement {
        if (node !== null && node.isConnected) return node;
        const fresh = el('div', 'ar-qpop');
        fresh.id = 'ar-qpop';
        fresh.hidden = true;
        fresh.addEventListener('mouseenter', () => window.clearTimeout(hideTimer));
        fresh.addEventListener('mouseleave', () => {
            if (!pinnedShown) hideSoon(); // 固定着的那张（含正在改的这一条）不因鼠标移出而收
        });
        // 浮层内按 Esc：退回只读 → 撤「确认删?」 → 收这一张，一级一级退（不靠焦点落在哪枚芯片上）。
        fresh.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (editing !== '') quitEdit();
            else if (armedDelete) {
                armedDelete = false;
                paint();
            } else close();
        });
        document.body.append(fresh);
        node = fresh;
        return fresh;
    }

    /** 现取这一条并落浮层：`force`＝重取这一片（写成／删过必须来一次），`keepEdit`＝按盘上现值重开编辑框。 */
    async function loadInto(label: string, pinNow: boolean, force: boolean, keepEdit: boolean): Promise<void> {
        const mine = ++token;
        const got = await noteDetailOf(label, ctx, force);
        if (mine !== token || shown !== label || (editing !== '' && editing !== label)) return;
        if (!deps.hasChip(label)) {
            close();
            return;
        }
        detail = got;
        if (keepEdit && got.kind === 'note') editing = label;
        else if (editing === label) editing = '';
        if (pinNow) pinnedShown = true;
        paint();
    }

    function headRow(got: QuoteNoteDetail): HTMLElement {
        const head = el('div', 'aq-h');
        head.append(el('b', null, got.id === '' ? got.label : `#${got.id}`));
        // 位置引用（`第1章·拍1.1`）的标签串本身已经带着章与拍，再说一遍就是两串同义文字挤一行。
        const where = [got.chapter, got.where].filter((part) => part !== '').join(' · ');
        if (where !== '' && got.id !== '') head.append(el('span', null, where));
        if (got.status !== '') head.append(el('em', null, got.status));
        return head;
    }

    /** 四段照旧口径：`.aq-h`／`.aq-q`（引文）／`.aq-c`（批注正文·编辑态换成输入框）／底下那一行动作与提示。 */
    function paint(): void {
        const got = detail;
        if (got === null) return;
        const host = ensure();
        host.replaceChildren();
        host.classList.toggle('edit', editing !== '');
        host.append(headRow(got));
        if (got.quote !== '') host.append(el('div', 'aq-q', got.quote));
        host.append(
            editing === ''
                ? el('div', 'aq-c', got.comment === '' ? emptyWord(got.kind) : got.comment)
                : row.area(got.comment)
        );
        host.append(row.row({ kind: got.kind, editing: editing !== '', armedDelete, pinned: pinnedShown }));
        if (message !== '') host.append(el('div', 'aq-msg', message));
        host.hidden = false;
        position();
        // 重画换掉了钮与框这个节点：焦点要么还在浮层里、要么已经落到页底（那就是重画把它弄丢了）——
        // 这两种都给接回去，不让人刚按的那一下因为节点换了而接不上 Esc／Tab。
        const inside =
            node !== null && (node.contains(document.activeElement) || document.activeElement === document.body);
        const box = row.currentArea();
        if (editing !== '' && box !== null) {
            box.focus();
            box.setSelectionRange(box.value.length, box.value.length);
        } else if (armedDelete && inside) {
            node?.querySelector<HTMLButtonElement>('.aq-acts .act-armed')?.focus();
        }
    }

    function startEdit(got: QuoteNoteDetail): void {
        editing = got.label;
        pinnedShown = true; // 顺手固定：保存完浮层缩回去也不该被「移出」收掉（调用侧同步芯片高亮）
        armedDelete = false;
        message = '';
        deps.onEditStart(got.label); // 正在写的字不该被悬停换走
        paint();
    }

    /** 退回只读（框里没保存的字丢掉·不谎称已保存）。 */
    function quitEdit(): void {
        const wrote = drafted();
        const typed = wrote !== null && detail !== null && wrote.trim() !== detail.comment.trim();
        editing = '';
        armedDelete = false;
        message = typed ? '框里改的字没保存（已退回看原正文）' : '';
        paint();
    }

    /** 写这一笔正文（`force`＝409 之后「已提醒过·仍要写入」）。 */
    async function save(force: boolean): Promise<void> {
        const got = detail;
        const box = row.currentArea();
        if (got === null || box === null || got.kind !== 'note' || busy) return;
        const text = box.value.trim();
        if (text === '') {
            message = '批注正文不得清空——要移除走删除（这条还是原样）';
            paint();
            return;
        }
        if (!force && text === got.comment.trim()) {
            message = '';
            quitEdit(); // 一个字没改＝不发请求（旧平台同一口径）
            return;
        }
        busy = true;
        message = '';
        const btn = node?.querySelector<HTMLButtonElement>('.aq-acts .act-pri') ?? null;
        if (btn !== null) {
            btn.disabled = true;
            btn.textContent = '保存中…';
        }
        await writeNoteComment({
            ctx,
            detail: got,
            text,
            force,
            onDone: () => loadInto(got.label, false, true, false),
            onReload: () => void loadInto(got.label, false, true, true),
            onFail: (line) => {
                message = line;
                paint();
            },
            anchor: () => ensure(),
        });
        busy = false;
    }

    /** 删这一条：第一下只把钮换成「确认删?」＋提示改口，第二下才发请求（与批注屏／删书那两下同一口径）。 */
    function askDelete(): void {
        const got = detail;
        if (got === null || got.kind !== 'note' || busy) return;
        if (!armedDelete) {
            armedDelete = true;
            message = '';
            paint();
            return;
        }
        busy = true;
        armedDelete = false;
        void deleteQuoteNote({
            ctx,
            detail: got,
            force: false,
            // 删成＝这条引用也没意义了：摘掉芯片（芯片一没，浮层跟着收·不谎称还看着这一条）。
            onDone: () => deps.dropCitation(got.label),
            onReload: () => void loadInto(got.label, false, true, false),
            onFail: (line) => {
                message = line;
                paint();
            },
            anchor: () => ensure(),
        }).finally(() => {
            busy = false;
        });
    }

    function position(): void {
        if (node === null || node.hidden) return;
        const chip = anchor;
        if (chip === null || !chip.isConnected) {
            close();
            return;
        }
        const rect = chip.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
            close(); // 栏收起（`body[data-rail="off"] #airail>*{display:none}`）：浮层别挂在空位上
            return;
        }
        const w = node.offsetWidth;
        const h = node.offsetHeight;
        const left = Math.max(edgePx, Math.min(window.innerWidth - w - edgePx, rect.left - 2));
        // 优先压在芯片上方：芯片就贴在输入框上沿，往下摆会盖住输入框和发送键
        let top = rect.top - h - gapPx;
        if (top < edgePx) top = rect.bottom + gapPx;
        top = Math.max(edgePx, Math.min(top, window.innerHeight - h - edgePx));
        node.style.left = `${left}px`;
        node.style.top = `${top}px`;
    }

    function hide(): boolean {
        if (editing !== '') return false; // 编辑态：正在写的字不能被悬停换走
        close();
        return true;
    }

    function close(): void {
        const wrote = drafted();
        const typed = editing !== '' && wrote !== null && detail !== null && wrote.trim() !== detail.comment.trim();
        token += 1;
        editing = '';
        detail = null;
        shown = '';
        pinnedShown = false;
        armedDelete = false;
        message = '';
        busy = false;
        window.clearTimeout(hideTimer);
        hideTimer = 0;
        if (node !== null) node.hidden = true;
        deps.onHidden();
        if (typed) ctx.notify('这一条批注框里改的字没保存（浮层收掉了）', 'warn');
    }

    function hideSoon(): void {
        if (editing !== '') return;
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => {
            // 芯片与浮层之间有个小缝：指针已进到浮层（或还在芯片上）就别收，防漏掉一次 mouseenter
            if (node !== null && node.matches(':hover')) return;
            if (deps.overChip()) return;
            hide();
        }, hideDelayMs);
    }

    function show(label: string, pinNow: boolean): void {
        if (label === '' || !deps.hasChip(label) || editing !== '') return; // 正在改一条：悬停别条不打断这一框
        shown = label;
        pinnedShown = pinNow;
        message = '';
        armedDelete = false;
        window.clearTimeout(hideTimer);
        hideTimer = 0;
        void loadInto(label, pinNow, false, false);
    }

    return {
        show,
        place(chip: HTMLElement): void {
            anchor = chip;
            position();
        },
        hide,
        close,
        hideSoon,
        hidden(): boolean {
            return node === null || node.hidden;
        },
        editing(): string {
            return editing;
        },
        visibleLabel(): string {
            return shown;
        },
        destroy(): void {
            token += 1;
            window.clearTimeout(hideTimer);
            hideTimer = 0;
            editing = '';
            shown = '';
            anchor = null;
            armedDelete = false;
            if (node !== null) {
                node.remove();
                node = null;
            }
        },
    };
}
