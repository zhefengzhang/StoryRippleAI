/** 伏笔屏＝伏笔账（md 表是本体）的行读与翻标记：一行一块，四态标记直接点或按 Space 轮转。
 *  口径：翻状态／改条目文本／删一行都只页面同源＋带那一行的指纹（409 走共用冲突提示条「已提醒过·仍要写入」）；
 *        服务端只改那一行、其余字节原样（写前备份），所以这里改一条不会把整份 md 重排。 */
import type { ForeshadowRowView, ForeshadowSlice, ForeshadowState } from '@contracts';
import { el } from '@ui/common/cells';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

const stateLabels: Record<ForeshadowState, string> = {
    open: '☐ 未回收',
    advancing: '◇ 推进',
    closed: '☑ 已回收',
    voided: '✗ 不作为伏笔',
};

const stateOrder: readonly ForeshadowState[] = ['open', 'advancing', 'closed', 'voided'];

function stateChipClass(state: ForeshadowState): string {
    if (state === 'closed') {
        return 'fo-chip chip-closed';
    }
    if (state === 'advancing') {
        return 'fo-chip chip-advancing';
    }
    if (state === 'voided') {
        return 'fo-chip chip-voided';
    }
    return 'fo-chip chip-open';
}

function nextState(state: ForeshadowState): ForeshadowState {
    const index = stateOrder.indexOf(state);
    return stateOrder[(index + 1) % stateOrder.length] ?? 'open';
}

export function createForeshadowPanel(): PanelModule {
    let slice: ForeshadowSlice | null = null;
    let wantState: ForeshadowState | '' = '';
    let word = '';

    const panel: PanelModule = {
        // 面板 id 照旧平台窗口 id（`tools/web/00-core.js:22-28`＝`foresh`）·深链 `?w=foresh` 与旧版一致；切片名不改。
        id: 'foresh',
        title: '伏笔',
        slices: ['foreshadow'],
        writes: ['POST /api/foreshadow'],
        keymap: [
            { keys: 'F', action: '焦点到过滤框' },
            { keys: 'Space', action: '轮转焦点那一行的标记（☐→◇→☑→✗）' },
            { keys: 'E', action: '改焦点那一行的条目文本' },
            { keys: 'D', action: '删焦点那一行（两下才落盘）' },
        ],

        mount(host: HTMLElement, ctx: UiContext): void {
            const wrap = el('div', 'panel-foreshadow');
            const bar = el('div', 'panel-bar');
            const stateBox = el('div', 'filter-group');
            const search = document.createElement('input');
            search.type = 'search';
            search.className = 'fo-search';
            search.placeholder = '按词筛（内容、埋设位置、进度、指向都算）';
            const summary = el('span', 'panel-summary', '加载中…');
            const failure = createFetchFailure('取不到伏笔账', () => void refresh());
            bar.append(el('span', 'bar-label', '伏笔账'), stateBox, search, failure.node, summary);

            const body = el('div', 'fo-body');
            wrap.append(bar, body);
            host.append(wrap);

            function chip(label: string, on: boolean, onPick: () => void, group: HTMLElement): void {
                const button = el('button', on ? 'filter-chip active' : 'filter-chip', label);
                button.setAttribute('type', 'button');
                button.addEventListener('click', () => {
                    onPick();
                    paint();
                });
                group.append(button);
            }

            function paintChips(): void {
                stateBox.replaceChildren();
                chip('全部状态', wantState === '', () => (wantState = ''), stateBox);
                for (const state of stateOrder) {
                    chip(stateLabels[state], wantState === state, () => (wantState = state), stateBox);
                }
            }

            function matches(row: ForeshadowRowView): boolean {
                if (wantState !== '' && row.state !== wantState) {
                    return false;
                }
                if (word === '') {
                    return true;
                }
                return `${row.id} ${row.content} ${row.setup} ${row.progress} ${row.payoff}`.includes(word);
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
                            ? stateLabels[input.state]
                            : input.op === 'text'
                              ? '条目文本已改'
                              : '这一行已从伏笔账里删掉';
                    ctx.notify(`${row.id} ${what}·写回前已备份 ${result.backupRel === '' ? '无' : result.backupRel}`);
                    await refresh();
                } catch (error) {
                    handleWriteFailure(error, {
                        notify: (...args: Parameters<UiContext['notify']>) => ctx.notify(...args),
                        forceRetry: () => void submit(row, input, true),
                        reload: () => void refresh(),
                        anchor: () => body,
                    });
                }
            }

            function renderRow(row: ForeshadowRowView): HTMLElement {
                const card = el('div', 'fo-row');
                card.tabIndex = 0;
                card.dataset.fo = row.id;
                const head = el('div', 'fo-head');
                head.append(el('span', 'fo-id', row.id), el('span', stateChipClass(row.state), stateLabels[row.state]));
                if (row.setup !== '') {
                    head.append(el('span', 'fo-setup', `埋设 ${row.setup}`));
                }
                const acts = el('div', 'fo-acts');
                for (const state of stateOrder) {
                    const button = el(
                        'button',
                        row.state === state ? 'act-btn act-on' : 'act-btn',
                        stateLabels[state].slice(0, 1)
                    );
                    button.setAttribute('type', 'button');
                    button.title = `把这一条标成「${stateLabels[state]}」（只改「当前进度」行首的标记字符·说明文字不动）`;
                    button.addEventListener('click', () => void submit(row, { op: 'status', state }, false));
                    acts.append(button);
                }
                head.append(acts);
                card.append(head, el('div', 'fo-content', row.content));
                if (row.progress !== '') {
                    card.append(el('div', 'fo-progress', row.progress));
                }
                if (row.payoff !== '' && row.payoff !== '—') {
                    card.append(el('div', 'fo-payoff', `回收指向 ${row.payoff}`));
                }
                attachRowKeys(card, row);
                return card;
            }

            function editContent(row: ForeshadowRowView, card: HTMLElement): void {
                if (card.querySelector('.fo-edit') !== null) {
                    return;
                }
                const box = el('div', 'fo-edit');
                const area = document.createElement('textarea');
                area.className = 'fo-edit-area';
                area.value = row.content;
                const send = el('button', 'act-btn act-pri', '写回这一条的文本');
                send.setAttribute('type', 'button');
                const cancel = el('button', 'act-btn', '取消');
                cancel.setAttribute('type', 'button');
                send.addEventListener('click', () => {
                    box.remove();
                    void submit(row, { op: 'text', text: area.value }, false);
                });
                cancel.addEventListener('click', () => box.remove());
                box.append(area, send, cancel);
                card.append(box);
                area.focus();
            }

            function removeRow(row: ForeshadowRowView, card: HTMLElement): void {
                const armed = card.querySelector('.fo-armed');
                if (armed === null) {
                    const note = el('div', 'fo-armed', '再点一次 D 就从伏笔账里删掉这一行（写回前会先备份整份 md）');
                    card.append(note);
                    return;
                }
                armed.remove();
                void submit(row, { op: 'delete' }, false);
            }

            function attachRowKeys(card: HTMLElement, row: ForeshadowRowView): void {
                card.addEventListener('keydown', (event) => {
                    if (event.key === ' ') {
                        event.preventDefault();
                        void submit(row, { op: 'status', state: nextState(row.state) }, false);
                        return;
                    }
                    if (event.key === 'e' || event.key === 'E') {
                        event.preventDefault();
                        editContent(row, card);
                        return;
                    }
                    if (event.key === 'd' || event.key === 'D') {
                        event.preventDefault();
                        removeRow(row, card);
                    }
                });
            }

            function paint(): void {
                paintChips();
                if (slice === null) {
                    body.replaceChildren();
                    return;
                }
                // 屏头读数（旧 `headFor()` 的 foresh 一项＝「条 N」）。
                const statBox = ctx.statHost();
                if (statBox !== null) {
                    const pill = document.createElement('span');
                    pill.className = 'pill';
                    pill.append(document.createTextNode('条 '));
                    const num = document.createElement('b');
                    num.id = 'fcnt';
                    num.textContent = String(slice.rows.length);
                    pill.append(num);
                    statBox.replaceChildren(pill);
                }
                const shown = slice.rows.filter(matches);
                body.replaceChildren();
                for (const row of shown) {
                    body.append(renderRow(row));
                }
                if (shown.length === 0) {
                    body.append(el('div', 'panel-empty', '没有符合这一组条件的伏笔行。'));
                }
                summary.textContent = `${slice.file} · 行 ${slice.rows.length} · ☐ ${slice.open} · ◇ ${slice.advancing} · ☑ ${slice.closed} · ✗ ${slice.voided}${
                    shown.length === slice.rows.length ? '' : ` · 屏上 ${shown.length}`
                }${slice.skippedLines === 0 ? '' : ` · 列数不对跳过 ${slice.skippedLines} 行`} · 指纹 ${slice.rev}`;
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('foreshadow', { force: true }),
                        timeoutAfter(8000, '取伏笔账超时'),
                    ]);
                    failure.clear();
                    paint();
                } catch (error) {
                    failure.show(error instanceof Error ? error.message : String(error));
                }
            }

            search.addEventListener('input', () => {
                word = search.value.trim();
                paint();
            });

            const onKey = (event: KeyboardEvent): void => {
                if ((event.key === 'f' || event.key === 'F') && event.target === document.body) {
                    event.preventDefault();
                    search.focus();
                }
            };
            document.addEventListener('keydown', onKey);

            paint();
            void refresh();
            const unsubscribe = ctx.store.subscribe('foreshadow', () => {
                void refresh();
            });
            panel.unmount = () => {
                unsubscribe();
                document.removeEventListener('keydown', onKey);
            };
        },
    };

    return panel;
}
