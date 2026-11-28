/** 会话引用芯片的详情浮层（§4 O 的浮层本体 ＋ §4 O2 就地改批注正文）。
 *  口径照旧平台 `tools/web/99b-layer.js:236-300`（`qPop`／`qShow`／`qPlace`／`qHideSoon`）：悬停出、点序号固定
 *  （再点收）、优先压在芯片上方（芯片贴在输入框上沿，往下摆会盖住输入框与发送钮）、左右夹在视口里、
 *  离开延迟 140 ms 再收且指针已进到浮层就不收（防漏掉一次 mouseenter）。与旧口径一处不同（负责人 2026-11-26 定）：
 *  点别处不收「已固定」那张，只有再点序号才收。
 *  O2 新增（负责人 2026-11-29 定）：查到批注正文的那一条给「修改」钮——正文那一格换成输入框 ＋「保存」／「取消」，
 *  写回走 `POST /api/note/edit`（读与写都在 `shell/quoteNote.ts`·与批注屏 `notes/notesPanel.ts` 那道就地改同一把尺）。
 *  使用时机：`shell/quoteChip.ts` 管芯片与「看哪一条」「摆在哪一枚芯片旁」，这一份管浮层里演什么、怎么改、怎么收。
 *  限制：编辑态不因悬停移出／换条／芯片重画而收，`Esc` 只退回只读、不关浮层；那条引用被去掉或栏收起＝硬收，
 *        手上有没落的字要说一句（不谎称已保存）；正文不得清空在浮层里先讲（服务端同一口径）。
 *        样式：浮层壳与四段在逐字节件 `legacy-1.css:242-251`（一个字节不动），编辑态那几条在自家 `quoteChip.css`。 */
import type { UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/common/cells';
import { writeNoteComment, noteDetailOf, type QuoteNoteDetail } from '@ui/shell/quoteNote';

export interface QuotePopDeps {
    ctx: UiContext;
    /** 这一条的芯片还在不在（重画／去掉引用之后，浮层不该继续摆在空气上）。 */
    hasChip(label: string): boolean;
    /** 指针是不是还停在某一枚芯片上（芯片与浮层之间有个小缝，别为这一道缝收浮层）。 */
    overChip(): boolean;
    /** 进编辑态：调用侧据此把这一条固定，再把浮层摆回它自己的芯片旁。 */
    onEditStart(label: string): void;
    /** 浮层收掉了：调用侧据此退回芯片的高亮与固定状态。 */
    onHidden(): void;
}

export interface QuotePop {
    /** 查这一条的详情并显示（`pinNow`＝这一条是点固定的）。查期间换了一条或芯片被换掉就不出。 */
    show(label: string, pinNow: boolean): void;
    /** 把浮层摆到这一枚芯片旁。 */
    place(chip: HTMLElement): void;
    /** 收浮层；编辑态不让收（正在写的字不能被悬停换走），回「收没收成」。 */
    hide(): boolean;
    /** 硬收：连编辑态一起收（那条引用被去掉、栏收起、右栏卸载）。手上有没落的字就说一句。 */
    close(): void;
    /** 延迟收（指针离开芯片或浮层）。编辑态不收。 */
    hideSoon(): void;
    /** 浮层现在是不是收着的。 */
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
/** 编辑框的行数上下限：浮层不是整屏，太高会把芯片挤出视口。 */
const editRowsMin = 4;
const editRowsMax = 10;

/** 正文那一格空着时说什么（三种情况三种说法·不替负责人编内容）。 */
function emptyWord(kind: QuoteNoteDetail['kind']): string {
    if (kind === 'pos') return '（这一条是位置引用·没有批注正文）';
    if (kind === 'none') return '（没查到这一条·只给标签串）';
    return '（这条批注没有正文）';
}

/** 这一条为什么没有「修改」钮（只说事实·不让人猜）。 */
function noEditWord(kind: QuoteNoteDetail['kind']): string {
    if (kind === 'pos') return '这一条是位置引用·没有可改的批注正文';
    return '没查到这一条批注·改不了（引用还挂在会话框里）';
}

export function createQuotePop(deps: QuotePopDeps): QuotePop {
    const { ctx } = deps;
    /** 浮层只有一份，挂在 `document.body` 上（`position:fixed`·不属于右栏）。 */
    let node: HTMLElement | null = null;
    /** 浮层现在显示的那一条。 */
    let shown = '';
    /** 显示出来的这一条是不是「点序号固定」来的（决定提示行那句说法）。 */
    let pinnedShown = false;
    /** 屏上现在这一份详情（编辑框初值、写回的章号与指纹都从它取）。 */
    let detail: QuoteNoteDetail | null = null;
    /** 浮层现在摆在哪一枚芯片旁（重画与改了宽度之后要按它重新摆）。 */
    let anchor: HTMLElement | null = null;
    /** 详情要异步查：期间又悬停／点了别条或已收起，这一份就丢掉，不往浮层上乱盖。 */
    let token = 0;
    let hideTimer = 0;
    /** 正在改的那一条标签（空串＝没在改）。 */
    let editing = '';
    let area: HTMLTextAreaElement | null = null;
    /** 写回在路上了：两道钮都按下不重复发（重发＝同一笔写两遍）。 */
    let saving = false;
    /** 浮层里就地要说的一句话（正文清空／写回失败·不只让屏底状态条一闪而过）。 */
    let message = '';

    function ensure(): HTMLElement {
        if (node !== null && node.isConnected) return node;
        const fresh = el('div', 'ar-qpop');
        fresh.id = 'ar-qpop';
        fresh.hidden = true;
        fresh.addEventListener('mouseenter', () => window.clearTimeout(hideTimer));
        fresh.addEventListener('mouseleave', () => {
            if (!pinnedShown) hideSoon(); // 固定着的那张（含正在改的这一条）不因鼠标移出而收
        });
        // 浮层内按 Esc：在改的那一条退回只读，没在改就收掉这一张（不靠焦点落在哪枚芯片上）。
        fresh.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (editing !== '') quitEdit();
            else close();
        });
        document.body.append(fresh);
        node = fresh;
        return fresh;
    }

    /** 按标签串现取一条（`force`＝重取这一片）。查期间被换走／芯片没了就不落浮层。 */
    async function fetchShow(label: string, force: boolean): Promise<void> {
        const mine = ++token;
        const got = await noteDetailOf(label, ctx, force);
        if (mine !== token || shown !== label || editing !== '') return;
        if (!deps.hasChip(label)) {
            close();
            return;
        }
        detail = got;
        paint();
    }

    /** 写回之后／冲突条上「先重取」走这一条：按盘上现值重画（`keepEdit`＝重开编辑框·框里换成现值）。 */
    async function refetch(label: string, keepEdit: boolean): Promise<void> {
        if (label === '') return;
        const mine = ++token;
        const got = await noteDetailOf(label, ctx, true);
        if (mine !== token || shown !== label) return;
        detail = got;
        if (keepEdit && got.kind === 'note') editing = label;
        else if (editing === label) editing = '';
        area = null;
        paint();
    }

    function headRow(got: QuoteNoteDetail): HTMLElement {
        const head = el('div', 'aq-h');
        head.append(el('b', null, got.id === '' ? got.label : `#${got.id}`));
        const where = [got.chapter, got.where].filter((part) => part !== '').join(' · ');
        if (where !== '') head.append(el('span', null, where));
        if (got.status !== '') head.append(el('em', null, got.status));
        return head;
    }

    function button(label: string, cls: string, title: string, onClick: () => void): HTMLButtonElement {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = cls;
        btn.textContent = label;
        btn.title = title;
        btn.addEventListener('click', onClick);
        return btn;
    }

    /** 编辑态的输入框：初值每次从当前详情重取，不复用上一框的残留（§8「状态不泄漏」同一条）。 */
    function editArea(got: QuoteNoteDetail): HTMLTextAreaElement {
        if (area !== null && area.isConnected) return area;
        const box = document.createElement('textarea');
        box.className = 'inl aq-e';
        box.value = got.comment;
        box.rows = Math.max(editRowsMin, Math.min(editRowsMax, got.comment.split('\n').length + 1));
        box.title = '就地改这条批注的正文：Ctrl+Enter 保存、Esc 退回·写回前自动备份（正文不得清空·要移除走删除）';
        box.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                quitEdit();
                return;
            }
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                void save(false);
            }
        });
        area = box;
        return box;
    }

    /** 底下那一行：只读态＝「修改」＋固定提示；编辑态＝「保存」／「取消」＋键位说法。 */
    function footRow(got: QuoteNoteDetail): HTMLElement {
        const acts = el('div', 'aq-acts');
        if (editing !== '') {
            acts.append(
                button('保存', 'act-btn act-pri', '写回这条批注的正文（写前自动备份·正文不得清空）', () => {
                    void save(false);
                }),
                button('取消', 'act-btn act-clear', '丢掉框里没保存的字，退回看正文', () => quitEdit())
            );
            acts.append(el('span', 'aq-t', 'Ctrl+Enter 保存 · Esc 退回'));
            return acts;
        }
        if (got.kind === 'note') {
            acts.append(
                button('修改', 'act-btn', '就地改这条批注的正文（只由负责人改·写回前自动备份）', () => startEdit(got))
            );
            acts.append(el('span', 'aq-t', pinnedShown ? '已固定 · 再点序号收起' : '点序号可固定'));
        } else {
            acts.append(el('span', 'aq-t', noEditWord(got.kind)));
        }
        return acts;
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
            editing === '' ? el('div', 'aq-c', got.comment === '' ? emptyWord(got.kind) : got.comment) : editArea(got)
        );
        host.append(footRow(got));
        if (message !== '') host.append(el('div', 'aq-msg', message));
        host.hidden = false;
        position();
        const box = area;
        if (editing !== '' && box !== null) {
            box.focus();
            box.setSelectionRange(box.value.length, box.value.length);
        }
    }

    function startEdit(got: QuoteNoteDetail): void {
        editing = got.label;
        pinnedShown = true; // 顺手固定（调用侧同步芯片高亮）：保存完浮层缩回去也不该被「移出」收掉
        message = '';
        deps.onEditStart(got.label); // 顺手固定这一条：正在写的字不该被悬停换走
        paint();
    }

    /** 退回只读（框里没保存的字丢掉·不谎称已保存）。 */
    function quitEdit(): void {
        const typed = area !== null && detail !== null && area.value.trim() !== detail.comment.trim();
        editing = '';
        area = null;
        message = typed ? '框里改的字没保存（已退回看原正文）' : '';
        paint();
    }

    /** 写这一笔正文（`force`＝409 之后「已提醒过·仍要写入」）。 */
    async function save(force: boolean): Promise<void> {
        const got = detail;
        const box = area;
        if (got === null || box === null || got.kind !== 'note' || saving) return;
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
        saving = true;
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
            onDone: () => refetch(got.label, false),
            onReload: () => void refetch(got.label, true),
            onFail: (line) => {
                message = line;
                paint();
            },
            anchor: () => ensure(),
        });
        saving = false;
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
        const typed = editing !== '' && area !== null && detail !== null && area.value.trim() !== detail.comment.trim();
        token += 1;
        editing = '';
        area = null;
        detail = null;
        shown = '';
        pinnedShown = false;
        message = '';
        saving = false;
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
            // 芯片与浮层之间有个小缝：指针若已进到浮层（或还在芯片上）就别收，防漏掉一次 mouseenter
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
        window.clearTimeout(hideTimer);
        hideTimer = 0;
        void fetchShow(label, false);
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
            area = null;
            detail = null;
            shown = '';
            anchor = null;
            if (node !== null) {
                node.remove();
                node = null;
            }
        },
    };
}
