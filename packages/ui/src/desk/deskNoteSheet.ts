/** 正文面的「本章正文待处理批注」浮窗（负责人 2026-11-29 定：新增一枚钮查看此正文的待处理批注，
 *  并在当前页面显示一个同类 UI 风格的弹窗，实现针对此正文快捷的待处理批注管理）。
 *  使用时机：`desk/deskPanel.ts` 挂载时建一份（懒建），正文面读数条上那枚「待批注 N」钮点开／再点收；
 *            行上的动作（翻状态／改正文／删／回方案／归会话／加会话引用）全走批注屏同一族钮与同一道写回。
 *  分工：这一件只管「这一章正文上挂着哪些未收口批注、怎么就地管」——取数走 `notes` 切片（按章），
 *        写回走 `common/noteWrites.ts`（带条目指纹 `rev`·409 走共用冲突条·删两下才落盘），
 *        行怎么画在 `common/noteRows.ts`（与批注屏共用一份·不另造一套行）；
 *        章级／全书的读数与重取归台面（写完回叫 `onChanged`，台面自己重取，胶囊与段行上的数跟着走）。
 *  限制：只列「落在正文段上且未收口」的批注（划在拍上／骨架候选上的不在这一窗里——那是另两屏的事）；
 *        范围两种：整章正文（胶囊与 P 键）或某一段（段行上那枚「看批注」）；
 *        开／收只由人决定：写回之后台面会重画整块列表（切片事件·`deskLive`），点它的那枚钮会被换掉甚至消失
 *        （那一段的批注全收口就没这枚钮了）——所以锚点带一份「重新找」的回叫，找不到就沿最后一次的位置接着摆，
 *        不在这里替人收窗（负责人 2026-11-29 报：两条批注验收一条、还剩一条待验收，窗不该自己关）；
 *        挂在 `document.body` 上（`position:fixed`·与 `.ar-qpop`／`.nsel-pop` 同一族做法），
 *        摆在钮下方、夹在视口里；`Esc`／点窗外／那枚钮再点一次都收；
 *        面板拆掉必须 `destroy()`（监听与节点都摘干净·§硬约束 7）。 */
import type { NoteRowView } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/runtime/dom';
import { placeAnchor } from '@ui/spatial/anchorPopover';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { expandReplies, renderNoteRow } from '@ui/common/noteRows';
import { createNoteWrites } from '@ui/common/noteWrites';
import { timeoutAfter } from '@ui/common/fetchFailure';

export interface NoteSheetDeps {
    ctx(): UiContext | null;
    /** 台面当前那一章（窗只列这一章的）。 */
    chapter(): string;
    /** 写完一笔回叫：台面重取读数（胶囊、段行上的待批数跟着走）。 */
    onChanged(): void;
}

export interface NoteSheet {
    /** 摆在钮下面并取数（`scope`＝整章或某一段·`resolve`＝重画后重新找那枚钮）。 */
    open(anchor: HTMLElement, scope?: NoteScope, resolve?: () => HTMLElement | null): void;
    close(): void;
    /** 那枚钮再点一次＝收；收着＝开（没给锚点时回到最后一次点开的那枚钮）。 */
    toggle(anchor?: HTMLElement, scope?: NoteScope, resolve?: () => HTMLElement | null): void;
    /** 窗开着才重取（写回之后与切片事件到了都走这一条）。 */
    refresh(): void;
    destroy(): void;
}

/** 落在正文段上的批注（旧基线里段落批注可以不带 `target`·只带 pid／段序数）。 */
function isProseNote(row: NoteRowView): boolean {
    const kind = row.target ?? 'para';
    return kind === 'para';
}

/** 锚点最后一次量到的位置（重画把钮换掉、甚至那一面切走后没得重找时，沿这里接着摆）。 */
interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** 这一窗看哪一圈：整章正文／某一段（段行上那枚「看批注」·带段稳定 id 与段序数）。 */
export type NoteScope = { kind: 'chapter' } | { kind: 'para'; pid: string; paraIndex?: number };
const chapterScope: NoteScope = { kind: 'chapter' };

/** 两圈范是不是同一圈（窗开着再点同一枚＝收；点另一枚＝换到那一圈）。 */
function sameScope(a: NoteScope, b: NoteScope): boolean {
    if (a.kind !== b.kind) {
        return false;
    }
    return a.kind === 'chapter' || (b.kind === 'para' && a.pid === b.pid);
}

export function createNoteSheet(deps: NoteSheetDeps): NoteSheet {
    let anchor: HTMLElement | null = null;
    /** 最后一次点开用的锚点（胶囊右边那枚／读数条上那枚都能开同一扇窗·P 键没带锚点就回到它）。 */
    let lastAnchor: HTMLElement | null = null;
    /** 重画之后重新找锚点的回叫（台面整块重画会把那枚钮换掉·找不到就沿 `lastRect` 接着摆）。 */
    let resolveAnchor: (() => HTMLElement | null) | null = null;
    let lastRect: Rect | null = null;
    let scope: NoteScope = chapterScope;
    /** 点开这一窗时到底有没有货：有货、后来被收完了→窗自己收（别留一张空窗）；
     *  点开就是空的→留着那句空态让人看清（不让人觉得钮坏了）。 */
    let openedWithRows = false;
    let rows: NoteRowView[] = [];
    let opened = false;
    let token = 0;

    const node = el('div', { class: 'pn-sheet' });
    node.hidden = true;
    const head = el('div', { class: 'pn-sheet-h' });
    const title = el('b', { text: '本章正文的待处理批注' });
    const summary = el('span', { class: 'pn-sheet-c' });
    const off = el('button', { class: 'pn-sheet-x', text: '✕' });
    off.setAttribute('type', 'button');
    off.title = '收掉这一窗（Esc 同这一钮）·批注本身不动';
    off.setAttribute('aria-label', '收掉这一窗');
    head.append(title, summary, off);
    const body = el('div', { class: 'pn-sheet-b' });
    node.append(head, body);

    const chapterOf = (row: NoteRowView): string => row.chapter || deps.chapter();
    const noteLabel = (row: NoteRowView): string => `${chapterOf(row)}#${row.id}`;

    function paint(): void {
        body.replaceChildren();
        if (rows.length === 0) {
            body.append(
                el('div', {
                    class: 'pn-sheet-e',
                    text:
                        scope.kind === 'para'
                            ? '这一段没有待处理批注。'
                            : '这一章正文上没有待处理批注（划在拍上／骨架候选上的不在这一窗里）。',
                })
            );
        } else {
            for (const row of rows) {
                renderNoteRow(
                    body,
                    row,
                    {
                        onFlip: (target, status) => void writes.flip(target, status, false),
                        onEdit: (target, line) => startEdit(target, line),
                        onRemove: (target) => void writes.remove(target, false),
                        onBind: (target) => void writes.bind(target),
                        onReply: (target, by, text) => {
                            expandReplies(target);
                            void writes.reply(target, by, text);
                        },
                        onCite: (target) => {
                            deps.ctx()?.cite(noteLabel(target));
                            paint();
                        },
                        cited: (target) => deps.ctx()?.cited?.(noteLabel(target)) ?? false,
                    },
                    { showChapter: false }
                );
            }
        }
        summary.textContent = `${deps.chapter()} · 待处理 ${rows.length} 条`;
        openedWithRows = rows.length > 0;
        const atScope = scope;
        if (atScope.kind === 'chapter') {
            title.textContent = rows.length === 0 ? '本章正文没有待处理批注' : '本章正文的待处理批注';
        } else {
            // 段序数：圈上带着最稳（收完最后一条时窗里已经没行可查·不能拿「第?段」上屏）
            const at = atScope.paraIndex ?? rows.find((row) => row.pid === atScope.pid)?.paraId;
            title.textContent = `第${at === undefined ? '?' : at}段的正文批注`;
        }
    }

    const writes = createNoteWrites({
        // 台面挂载后才建这一窗（`ctx` 已在）·写回都走批注屏那一道（带条目指纹·409 走共用冲突条）。
        ctx: deps.ctx() as UiContext,
        chapterOf,
        reload: () => load(),
        onWriteError: (error, target, retry) =>
            handleWriteFailure(error, {
                notify: (message, level) => deps.ctx()?.notify(message, level),
                forceRetry: () => void retry(),
                reload: () => void load(),
                anchor: () => body.querySelector(`.note-row[data-nid="${target.id}"]`),
            }),
    });

    /** 就地改正文那一格（与批注屏 `notesPanel.startEdit` 同一套框与键位）。 */
    function startEdit(row: NoteRowView, line: HTMLElement): void {
        if (line.querySelector('.note-edit') !== null) {
            return;
        }
        const box = el('div', { class: 'note-edit' });
        const area = document.createElement('textarea');
        area.rows = 3;
        area.value = row.comment;
        const save = el('button', { class: 'act-btn', text: '保存正文' });
        save.setAttribute('type', 'button');
        const cancel = el('button', { class: 'act-btn act-clear', text: '取消' });
        cancel.setAttribute('type', 'button');
        cancel.addEventListener('click', () => box.remove());
        save.addEventListener('click', () => {
            void writes.edit(row, area.value, false).then((ok) => {
                if (ok) {
                    box.remove();
                }
            });
        });
        area.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                box.remove();
            } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                save.click();
            }
        });
        box.append(area, save, cancel);
        line.append(box);
        area.focus();
    }

    /** 取这一章的批注、只留「落在正文段上且未收口」的那几条。 */
    async function load(): Promise<void> {
        const ctx = deps.ctx();
        const chapter = deps.chapter();
        if (ctx === null || chapter === '') {
            rows = [];
            paint();
            return;
        }
        const mine = ++token;
        const wasOpen = opened && openedWithRows;
        const atScopeNow = scope;
        const atScopeForTitle = (): string => {
            if (atScopeNow.kind !== 'para') {
                return '';
            }
            return String(atScopeNow.paraIndex ?? rows.find((row) => row.pid === atScopeNow.pid)?.paraId ?? '');
        };
        summary.textContent = '取批注中…';
        try {
            const slice = await Promise.race([
                ctx.store.loadAs('notes', { chapter, force: true }),
                timeoutAfter(8000, '取本章批注超时'),
            ]);
            if (mine !== token) {
                return; // 期间又开了一次：这一份丢掉，不往窗上乱盖
            }
            rows = slice.rows.filter(
                (row) => row.open && isProseNote(row) && (scope.kind === 'chapter' || row.pid === scope.pid)
            );
            paint();
            deps.onChanged();
            if (rows.length === 0 && wasOpen) {
                // 最后一条被就地收口（或删掉）了：这一窗没东西可看了，自己收·只在这一刻说一声
                const at = atScopeForTitle();
                close();
                ctx.notify(
                    at === ''
                        ? '本章正文的待处理批注都收口了（这一窗收了）'
                        : `第${at}段的待处理批注都收口了（这一窗收了）`,
                    'info'
                );
            }
            return;
        } catch (error) {
            if (mine !== token) {
                return;
            }
            const message = error instanceof Error ? error.message : String(error);
            rows = [];
            body.replaceChildren(el('div', { class: 'pn-sheet-e', text: `取不到本章批注：${message}` }));
            summary.textContent = '';
            deps.ctx()?.notify(message, 'error');
        }
    }

    /** 摆在钮下方（往下摆不挡读数条·左右夹视口）。锚点被重画换掉就重新找一份·找不到就沿最后一次的位置。 */
    function place(): void {
        if (anchor !== null && !anchor.isConnected) {
            anchor = null;
        }
        if (anchor === null && resolveAnchor !== null) {
            const again = resolveAnchor();
            if (again !== null && again.isConnected) {
                anchor = again;
                lastAnchor = again;
            }
        }
        let rect: Rect | null = null;
        if (anchor !== null) {
            rect = anchor.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) {
                rect = lastRect; // 栏收起／那一面被切走：那一格没尺寸了·沿最后一次量到的位置接着摆
            } else {
                lastRect = { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
            }
        } else {
            rect = lastRect;
        }
        if (rect === null) {
            close(); // 连位置都拿不到（面板拆了）才收
            return;
        }
        const placed = placeAnchor({
            anchor: { left: rect.x, top: rect.y, width: rect.width, height: rect.height },
            size: { width: node.offsetWidth, height: node.offsetHeight },
            viewport: { width: window.innerWidth, height: window.innerHeight },
            // 旧版的默认对齐是「右对齐锚点右缘」（`rect.x + rect.width - w`），用 `align: 'end'` 表达。
            prefer: [
                { side: 'bottom', align: 'end' },
                { side: 'top', align: 'end' },
            ],
            gap: 6,
            edge: 8,
        });
        node.style.left = `${placed.left}px`;
        node.style.top = `${placed.top}px`;
    }

    /** 点外面收窗。判「在不在窗里」用 `composedPath()` 不用 `contains(target)`：窗里的「添加到会话」会在自己的
     *  click 处理器里同步重画换掉行节点（`onCite → paint()`），冒泡到 document 时 `target` 已离开 DOM，
     *  `node.contains()` 判成「窗外面」——点一下加一条引用就把整扇窗收掉。事件路径带着换掉之前的窗本身，按路径判不受重画影响
     *  （与会话引用浮层「点删除没反应」同一条根·见 `shell/quoteChip.ts` 的 `onDocClick`）。 */
    const onDocClick = (event: MouseEvent): void => {
        if (!opened) {
            return;
        }
        if (event.composedPath().some((n) => n === node)) {
            return;
        }
        if (anchor !== null && event.target instanceof Element && anchor.contains(event.target)) {
            return; // 那枚钮自己管开／收
        }
        close();
    };
    const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape' && opened) {
            event.preventDefault();
            event.stopPropagation();
            close();
        }
    };
    const onReflow = (): void => {
        if (opened) {
            place();
        }
    };

    function open(at: HTMLElement, atScope: NoteScope = chapterScope, resolve?: () => HTMLElement | null): void {
        anchor = at;
        lastAnchor = at;
        resolveAnchor = resolve ?? null;
        const r = at.getBoundingClientRect();
        lastRect = { x: r.x, y: r.y, width: r.width, height: r.height };
        scope = atScope;
        node.dataset.scope = atScope.kind === 'chapter' ? 'chapter' : `para:${atScope.pid}`;
        if (!node.isConnected) {
            document.body.append(node);
        }
        opened = true;
        node.hidden = false;
        document.addEventListener('click', onDocClick);
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('scroll', onReflow, true);
        window.addEventListener('resize', onReflow);
        void load().then(() => place());
        place();
    }

    function close(): void {
        opened = false;
        token += 1;
        node.hidden = true;
        document.removeEventListener('click', onDocClick);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('scroll', onReflow, true);
        window.removeEventListener('resize', onReflow);
        resolveAnchor = null;
    }

    off.addEventListener('click', () => close());

    return {
        open,
        close,
        toggle(at?: HTMLElement, atScope?: NoteScope, resolve?: () => HTMLElement | null): void {
            const want = atScope ?? chapterScope;
            if (opened && sameScope(scope, want)) {
                close();
                return;
            }
            const target =
                at ?? (lastAnchor !== null && lastAnchor.isConnected ? lastAnchor : (resolveAnchor?.() ?? null));
            if (target !== null) {
                open(target, want, resolve ?? resolveAnchor ?? undefined);
            }
        },
        refresh(): void {
            if (opened) {
                void load().then(() => place());
            }
        },
        destroy(): void {
            close();
            node.remove();
        },
    };
}
