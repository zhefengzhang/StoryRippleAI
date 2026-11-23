/** 伏笔屏＝伏笔账（md 表是本体）的行读与翻标记：一行一条，行尾三个动作悬停才出。
 *  DOM 照旧平台 `tools/web/50-library-foresh-md.js:108-140`：`#body` 里一个 `.scroll`，每行 `.lrow`
 *  （`data-fid`）＝左块 `.h`（编号 · 受控词 chip）＋`.q`（内容）＋`.c`（当前进度原样），右块 `.acts`
 *  （翻状态／改条目／删除·`.act`·删除是 `.act.dan`·opacity 由 `legacy-2.css` 的悬停规则管）。
 *  chip 的文案与配色判据照旧基线：旧基线把「埋设位置」列当状态列（`FORESH_RE` 四段通配），
 *  chip 里显示的就是埋设位置、颜色按该列里的 ☑／◇ 选；写回侧按列位取「当前进度」（`foreshadowTable`），
 *  两边不同源是旧基线读得歪、写不进去的根因，这里只把「读」照旧还原。
 *  口径：翻状态／改条目文本／删一行都只页面同源＋带那一行的指纹（409 走共用冲突提示条「已提醒过·仍要写入」）；
 *        服务端只改那一行、其余字节原样（写前备份），所以这里改一条不会把整份 md 重排。 */
import type { ForeshadowRowView, ForeshadowSlice, ForeshadowState } from '@contracts';
import { el } from '@ui/common/cells';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

const stateLabels: Record<ForeshadowState, string> = {
    open: '☐ 未回收',
    advancing: '◇ 推进',
    closed: '☑ 已回收',
    voided: '✗ 不作为伏笔',
};

/** 旧基线 `drawForesh` 的轮转序（三态·`✗` 不在轮转里·认不出的从 ☐ 起）。 */
const flipOrder: readonly ForeshadowState[] = ['open', 'advancing', 'closed'];

function flipNext(state: ForeshadowState): ForeshadowState {
    const index = flipOrder.indexOf(state);
    return flipOrder[(index + 1) % flipOrder.length] ?? 'open';
}

/** chip 配色＝旧基线对「埋设位置」列的判据（☑ 绿／◇ 黄／其余待办红）。 */
function chipClass(setup: string): string {
    if (setup.includes('☑')) {
        return 'chip ok';
    }
    if (setup.includes('◇')) {
        return 'chip p';
    }
    return 'chip todo';
}

/** 一次就地编辑的把手（旧 `makeEditor`＋`mountEditor`＋`flipSave` 的对应件）。 */
interface InlineEditor {
    /** 收框并还原原文（不提交）。 */
    quit(): void;
    /** 提交当前值（与原文一样＝只收框）。 */
    commit(): void;
}

/** 旧基线的行尾动作钮（`.act`·删除是 `.act dan`）：`onclick` 由调用侧赋值（旧 `flipSave` 换的就是它）。 */
function actButton(label: string, className: string): HTMLButtonElement {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = className;
    node.textContent = label;
    return node;
}

export function createForeshadowPanel(): PanelModule {
    let slice: ForeshadowSlice | null = null;
    /** 屏上开着的框（一行只一个·换行重画时先收掉）。 */
    let openEditor: InlineEditor | null = null;

    const panel: PanelModule = {
        // 面板 id 照旧平台窗口 id（`tools/web/00-core.js:22-28`＝`foresh`）·深链 `?w=foresh` 与旧版一致；切片名不改。
        id: 'foresh',
        title: '伏笔',
        slices: ['foreshadow'],
        writes: ['POST /api/foreshadow'],
        keymap: [
            { keys: 'Space', action: '轮转焦点那一行的标记（☐→◇→☑→☐）' },
            { keys: 'E', action: '改焦点那一行的条目文本（Enter 保存·Esc 取消）' },
            { keys: 'D', action: '删焦点那一行（两下才落盘）' },
        ],

        mount(host: HTMLElement, ctx: UiContext): void {
            const scroll = el('div', 'scroll');
            host.append(scroll);

            /** 旧基线 `catch` 那一支：整屏换成 `.empty` 一行报错（没有工具条可挂）。 */
            function showFailure(message: string): void {
                scroll.replaceChildren(el('div', 'empty', message));
            }

            async function submit(
                row: ForeshadowRowView,
                input: { op: 'status'; state: ForeshadowState } | { op: 'text'; text: string } | { op: 'delete' },
                force: boolean
            ): Promise<void> {
                try {
                    const result = await requestApi('POST /api/foreshadow', {
                        id: row.id,
                        ...input,
                        rev: row.h,
                        force,
                    });
                    const what =
                        input.op === 'status'
                            ? `→ ${stateLabels[input.state]}（写回伏笔账 md）`
                            : input.op === 'text'
                              ? '条目已写回（改前已备份）'
                              : '已从伏笔账里删掉（改前已备份·事件已登记）';
                    ctx.notify(`${row.id} ${what}${result.backupRel === '' ? '' : `·备份 ${result.backupRel}`}`);
                    await refresh();
                } catch (error) {
                    handleWriteFailure(error, {
                        notify: (...args: Parameters<UiContext['notify']>) => ctx.notify(...args),
                        forceRetry: () => void submit(row, input, true),
                        reload: () => void refresh(),
                        anchor: () => scroll,
                    });
                }
            }

            /** 把 `.q` 换成多行输入框（旧 `inlineEdit(host, f.text, true, …)`）；开框那个钮进「保存」。 */
            function startEdit(row: ForeshadowRowView, card: HTMLElement, button: HTMLButtonElement): void {
                if (openEditor !== null) {
                    openEditor.quit();
                }
                const original = card.querySelector<HTMLElement>('.q');
                if (original === null) {
                    return;
                }
                const oldValue = row.content;
                const area = document.createElement('textarea');
                area.className = 'inl';
                area.value = oldValue;
                area.rows = Math.max(6, Math.min(14, (oldValue.split('\n').length + 1) * 2));
                area.title = '就地改：Ctrl+Enter 保存、Esc 取消·点框外丢弃改动不保存（写回前自动备份）';

                const label = button.textContent ?? '';
                const tip = button.title;
                const open = button.onclick;
                button.textContent = '保存';
                button.title = '保存这一行（写前自动备份）';
                button.classList.add('pri');
                button.dataset.edkeep = '1';

                const restore = (): void => {
                    if (openEditor === null) {
                        return;
                    }
                    openEditor = null;
                    document.removeEventListener('mousedown', onDown, true);
                    button.textContent = label;
                    button.title = tip;
                    button.classList.remove('pri');
                    delete button.dataset.edkeep;
                    button.onclick = open;
                    if (area.isConnected) {
                        original.textContent = oldValue;
                        area.replaceWith(original);
                    }
                };
                const commit = (): void => {
                    const value = area.value;
                    restore();
                    if (value.trim() === oldValue.trim()) {
                        return;
                    }
                    if (value.trim() === '') {
                        ctx.notify('条目文本不得清空', 'warn');
                        return;
                    }
                    void submit(row, { op: 'text', text: value }, false);
                };
                /** 点框外＝丢弃改动并还原原文（旧 `mountEditor` 的 mousedown 捕获·点「保存」钮不算框外）。 */
                const onDown = (event: MouseEvent): void => {
                    const target = event.target;
                    if (!(target instanceof Node)) {
                        return;
                    }
                    if (area.contains(target)) {
                        return;
                    }
                    if (target instanceof Element && target.closest('[data-edkeep]') !== null) {
                        return;
                    }
                    restore();
                };
                area.addEventListener('keydown', (event: KeyboardEvent) => {
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        event.stopPropagation();
                        restore();
                        return;
                    }
                    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                        event.preventDefault();
                        commit();
                    }
                });
                button.onclick = commit;
                openEditor = { quit: restore, commit };
                original.replaceWith(area);
                area.focus();
                try {
                    area.setSelectionRange(0, area.value.length);
                } catch {
                    // 某些输入类型不支持选区·不影响这一屏。
                }
                area.scrollTop = 0;
                document.addEventListener('mousedown', onDown, true);
            }

            /** 删除＝旧基线的同钮二次确认：第一下把钮变成「确认删?」，第二下才落盘。 */
            function armDelete(button: HTMLButtonElement, row: ForeshadowRowView): void {
                if (button.dataset.c2 !== '1') {
                    button.dataset.c2 = '1';
                    button.textContent = '确认删?';
                    ctx.notify('删除要二次确认：写前备份·事件已登记·可撤销', 'warn');
                    return;
                }
                void submit(row, { op: 'delete' }, false);
            }

            function renderRow(row: ForeshadowRowView): HTMLElement {
                const card = el('div', 'lrow');
                card.dataset.fid = row.id;
                card.tabIndex = 0;
                const block = el('div', null);
                const head = el('div', 'h');
                head.append(document.createTextNode(`${row.id} · `));
                head.append(el('span', chipClass(row.setup), row.setup));
                block.append(head, el('div', 'q', row.content), el('div', 'c', row.progress));
                const acts = el('div', 'acts');
                const flipBtn = actButton('翻状态', 'act');
                flipBtn.title = '按 ☐→◇→☑→☐ 轮转这一行的标记（只改「当前进度」行首的标记字符·说明文字不动）';
                flipBtn.onclick = () => void submit(row, { op: 'status', state: flipNext(row.state) }, false);
                const editBtn = actButton('改条目', 'act');
                editBtn.title = '就地改这一条的内容（Enter／Ctrl+Enter 保存·Esc 取消）';
                // 旧 `flipSave` 换的是 `onclick`：这一行的开框与保存共用一个把手，赋值才换得掉。
                editBtn.onclick = () => startEdit(row, card, editBtn);
                const delBtn = actButton('删除', 'act dan');
                delBtn.title = '删掉这一行（二次确认·写前备份）';
                delBtn.onclick = () => armDelete(delBtn, row);
                acts.append(flipBtn, editBtn, delBtn);
                card.append(block, acts);
                attachRowKeys(card, row, editBtn, delBtn);
                return card;
            }

            function attachRowKeys(
                card: HTMLElement,
                row: ForeshadowRowView,
                editBtn: HTMLButtonElement,
                delBtn: HTMLButtonElement
            ): void {
                card.addEventListener('keydown', (event: KeyboardEvent) => {
                    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) {
                        return;
                    }
                    if (event.key === ' ') {
                        event.preventDefault();
                        void submit(row, { op: 'status', state: flipNext(row.state) }, false);
                        return;
                    }
                    if (event.key === 'e' || event.key === 'E') {
                        event.preventDefault();
                        startEdit(row, card, editBtn);
                        return;
                    }
                    if (event.key === 'd' || event.key === 'D') {
                        event.preventDefault();
                        armDelete(delBtn, row);
                    }
                });
            }

            function paint(): void {
                if (slice === null) {
                    return;
                }
                // 屏头读数＝旧 `00-core.js:208` 的「条 N」（id 照旧·面板自己填值）。
                const statBox = ctx.statHost();
                if (statBox !== null) {
                    const pill = el('span', 'pill');
                    pill.append(document.createTextNode('条 '));
                    const num = document.createElement('b');
                    num.id = 'fcnt';
                    num.textContent = String(slice.rows.length);
                    pill.append(num);
                    statBox.replaceChildren(pill);
                }
                if (openEditor !== null) {
                    openEditor.quit();
                }
                scroll.replaceChildren();
                if (slice.rows.length === 0) {
                    scroll.append(el('div', 'empty', '伏笔账里没有行（件在位但表里没有 `| F-N |` 这样的行）'));
                    return;
                }
                for (const row of slice.rows) {
                    scroll.append(renderRow(row));
                }
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('foreshadow', { force: true }),
                        timeoutAfter(8000, '取伏笔账超时'),
                    ]);
                    paint();
                } catch (error) {
                    slice = null;
                    showFailure(error instanceof Error ? error.message : String(error));
                    ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                }
            }

            const onKey = (event: KeyboardEvent): void => {
                if (event.key !== 'Escape' || openEditor === null) {
                    return;
                }
                openEditor.quit();
            };
            document.addEventListener('keydown', onKey);

            const unsubscribe = ctx.store.subscribe('foreshadow', () => {
                void refresh();
            });
            void refresh();
            panel.unmount = () => {
                if (openEditor !== null) {
                    openEditor.quit();
                }
                unsubscribe();
                document.removeEventListener('keydown', onKey);
            };
        },
    };

    return panel;
}
