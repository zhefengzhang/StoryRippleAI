/** 会话请求屏＝页面交给创作会话去落的件的台账（`可视化/数据/会话请求.json`）。
 *  口径：这一件的唯一写入方＝页面（旧 `viz_server.py:1406`·AI 会话不得代写）；写回＝整份替换＋队列指纹 409
 *        （多个标签页同时开平台时，后写的不能盖掉先写的——旧基线没有这一道，新平台补上）；
 *        「等的回件到没到」是服务端现算的派生态（不落盘），界面只呈「已到件／还没到／不判」。
 *  用法：条目上限 12（旧口径）；「清掉全部已到件」把回件已落地的请求从台账里收掉。
 *  限制：行与表单的画法和标签在 `sessReqRows.ts`（这一处只管取数、拼新队列、写回）。 */
import type { SessReqItem, SessReqRowView, SessReqSlice, SessReqState } from '@contracts';
import { el } from '@ui/common/cells';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { createSessReqForm, kindLabels, renderSessReqRow, stateLabels } from './sessReqRows';

type SqFilter = 'all' | 'waiting' | 'met' | 'trouble';

const filterLabels: Record<SqFilter, string> = {
    all: '全部',
    waiting: '还在等回件',
    met: '回件已到',
    trouble: '转人工与失败',
};

const filterOrder: readonly SqFilter[] = ['all', 'waiting', 'met', 'trouble'];

export function createSessReqPanel(): PanelModule {
    let slice: SessReqSlice | null = null;
    let wantFilter: SqFilter = 'all';
    let word = '';
    let pendingDropId = '';

    const panel: PanelModule = {
        id: 'sessreq',
        title: '会话请求',
        slices: ['sessreq'],
        writes: ['POST /api/sessreq'],
        keymap: [
            { keys: 'N', action: '加一条请求（焦点到表单）' },
            { keys: 'M', action: '焦点那一行转人工' },
            { keys: 'X', action: '清掉焦点那一行（两下才落盘）' },
            { keys: 'F', action: '焦点到过滤框' },
        ],

        mount(host: HTMLElement, ctx: UiContext): void {
            const wrap = el('div', 'panel-sessreq');
            const bar = el('div', 'panel-bar');
            const filterBox = el('div', 'filter-group');
            const search = document.createElement('input');
            search.type = 'search';
            search.className = 'sq-search';
            search.placeholder = '按词筛（对象、等什么、备注都算）';
            const addBtn = el('button', 'act-btn', '＋加一条');
            addBtn.setAttribute('type', 'button');
            const sweepBtn = el('button', 'act-btn', '清掉全部已到件');
            sweepBtn.setAttribute('type', 'button');
            const failure = createFetchFailure('取不到会话请求队列', () => void refresh());
            const summary = el('span', 'panel-summary', '加载中…');
            bar.append(el('span', 'bar-label', '会话请求'), filterBox, search, addBtn, sweepBtn, failure.node, summary);

            const form = createSessReqForm((draft) => {
                if (draft.name === '') {
                    ctx.notify('要写对象（哪一章／哪个条目／哪条资产）', 'warn');
                    form.focusName();
                    return;
                }
                form.node.hidden = true;
                void addRow(draft.kind, draft.name, draft.title, draft.expect, draft.expectId);
            });
            form.node.hidden = true;
            const body = el('div', 'sq-body');
            wrap.append(bar, form.node, body);
            host.append(wrap);

            function chip(label: string, on: boolean, onPick: () => void): void {
                const button = el('button', on ? 'filter-chip active' : 'filter-chip', label);
                button.setAttribute('type', 'button');
                button.addEventListener('click', () => {
                    onPick();
                    paint();
                });
                filterBox.append(button);
            }

            function matches(row: SessReqRowView): boolean {
                if (wantFilter === 'waiting' && row.expectState !== 'waiting') {
                    return false;
                }
                if (wantFilter === 'met' && row.expectState !== 'met') {
                    return false;
                }
                if (wantFilter === 'trouble' && row.state !== 'manual' && row.state !== 'failed') {
                    return false;
                }
                if (word === '') {
                    return true;
                }
                return `${row.title} ${row.name} ${row.expect} ${row.note} ${row.who}`.includes(word);
            }

            /** 现队列拷一份改好再整份写回（这一件的唯一写法·旧口径同形）。 */
            async function addRow(
                kind: SessReqItem['kind'],
                name: string,
                title: string,
                expect: string,
                expectId: string
            ): Promise<void> {
                const rows = slice === null ? [] : slice.rows;
                if (rows.length >= 12) {
                    ctx.notify('队列已到 12 条上限（旧口径）·先清几条再加', 'warn');
                    return;
                }
                const at = Math.floor(Date.now() / 1000); // 投递时刻＝秒（旧口径·两个页面共读这一件）
                const fresh: SessReqItem = {
                    id: `r${at}`,
                    kind,
                    name,
                    title: title === '' ? name : title,
                    at,
                    state: 'sent',
                    base: null,
                    expect,
                    expectId,
                    sid: '',
                    note: '',
                    ask: '',
                    reason: '',
                    who: '',
                };
                await post(
                    [...rows.map((row) => ({ ...row })), fresh],
                    false,
                    `已记一条「${kindLabels[kind]} ${name}」`
                );
            }

            async function setState(row: SessReqRowView, state: SessReqState): Promise<void> {
                const rows = (slice?.rows ?? []).map((one) => (one.id === row.id ? { ...one, state } : { ...one }));
                await post(rows, false, `${row.title || row.name} 已标「${stateLabels[state]}」`);
            }

            async function dropRow(row: SessReqRowView): Promise<void> {
                const rows = (slice?.rows ?? []).filter((one) => one.id !== row.id).map((one) => ({ ...one }));
                await post(rows, false, `已清掉「${row.title || row.name}」这一条`);
            }

            async function sweepMet(): Promise<void> {
                const rows = (slice?.rows ?? []).filter((one) => one.expectState !== 'met').map((one) => ({ ...one }));
                const gone = (slice?.rows.length ?? 0) - rows.length;
                if (gone === 0) {
                    ctx.notify('没有「回件已到」的请求可清');
                    return;
                }
                await post(rows, false, `已收掉 ${gone} 条回件到地的请求`);
            }

            async function post(items: SessReqItem[], force: boolean, done: string): Promise<void> {
                try {
                    const result = await requestApi('POST /api/sessreq', {
                        items,
                        rev: slice?.rev ?? '',
                        force,
                    });
                    const head = done === '' ? '队列已写回' : done;
                    const tail = result.unchanged
                        ? '（内容与现值一样·没重写）'
                        : `·写回前已备份 ${result.backupRel ?? '无'}`;
                    const dropped = result.dropped > 0 ? `·丢掉不合口径的 ${result.dropped} 条` : '';
                    ctx.notify(`${head}${tail}${dropped}`);
                    await refresh();
                } catch (error) {
                    handleWriteFailure(error, {
                        notify: (...args: Parameters<UiContext['notify']>) => ctx.notify(...args),
                        forceRetry: () => void post(items, true, done),
                        reload: () => void refresh(),
                        anchor: () => body,
                    });
                }
            }

            function paint(): void {
                filterBox.replaceChildren();
                for (const key of filterOrder) {
                    chip(filterLabels[key], wantFilter === key, () => (wantFilter = key));
                }
                if (slice === null) {
                    summary.textContent = '取队列中…';
                    body.replaceChildren(el('div', 'panel-empty', '取会话请求队列中…'));
                    return;
                }
                const shown = slice.rows.filter(matches);
                const c = slice.counts;
                const parts = [
                    `共 ${c.total} 条`,
                    `还在等 ${c.waiting}`,
                    `回件已到 ${c.met}`,
                    `转人工 ${c.manual}`,
                    `失败 ${c.failed}`,
                    `超时 ${c.timeout}`,
                    `屏上 ${shown.length}`,
                    slice.updatedAt === '' ? '件没记更新时刻' : `件更新 ${slice.updatedAt}`,
                    `队列指纹 ${slice.rev}`,
                ];
                summary.replaceChildren(...parts.map((part) => el('span', 'sq-stat', part)));
                sweepBtn.toggleAttribute('disabled', c.met === 0);
                if (shown.length === 0) {
                    body.replaceChildren(
                        el(
                            'div',
                            'panel-empty',
                            slice.rows.length === 0
                                ? '没有交给会话去落的请求。页面把要会话落的件（建章骨架／拆拍／正文段／世界观口径／资产候选）记在这一件里——落件前重启电脑、清缓存都不丢；这一件只由页面写，AI 会话不得代写。'
                                : '这个筛选下没有条目。'
                        )
                    );
                    return;
                }
                body.replaceChildren(
                    ...shown.map((row) =>
                        renderSessReqRow(row, {
                            pendingDropId,
                            onManual: (one) => void setState(one, 'manual'),
                            onFailed: (one) => void setState(one, 'failed'),
                            onDrop: (one) => {
                                if (pendingDropId !== one.id) {
                                    pendingDropId = one.id;
                                    paint();
                                    return;
                                }
                                pendingDropId = '';
                                void dropRow(one);
                            },
                        })
                    )
                );
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('sessreq', { force: true }),
                        timeoutAfter(8000, '取队列超时'),
                    ]);
                    failure.clear();
                    paint();
                } catch (error) {
                    failure.show(error instanceof Error ? error.message : String(error));
                }
            }

            addBtn.addEventListener('click', () => {
                form.node.hidden = !form.node.hidden;
                if (!form.node.hidden) {
                    form.focusName();
                }
            });
            sweepBtn.addEventListener('click', () => void sweepMet());
            search.addEventListener('input', () => {
                word = search.value.trim();
                paint();
            });

            const onKey = (event: KeyboardEvent): void => {
                if (event.target !== document.body) {
                    return;
                }
                if (event.key === 'f' || event.key === 'F') {
                    event.preventDefault();
                    search.focus();
                    return;
                }
                if (event.key === 'n' || event.key === 'N') {
                    event.preventDefault();
                    addBtn.click();
                    return;
                }
                const focused = document.activeElement;
                const id = focused instanceof HTMLElement ? (focused.dataset.sq ?? '') : '';
                const row = id === '' ? undefined : slice?.rows.find((one) => one.id === id);
                if (row === undefined) {
                    return;
                }
                if (event.key === 'm' || event.key === 'M') {
                    event.preventDefault();
                    void setState(row, 'manual');
                    return;
                }
                if (event.key === 'x' || event.key === 'X') {
                    event.preventDefault();
                    if (pendingDropId !== row.id) {
                        pendingDropId = row.id;
                        paint();
                        return;
                    }
                    pendingDropId = '';
                    void dropRow(row);
                }
            };
            document.addEventListener('keydown', onKey);

            paint();
            void refresh();
            const unsubscribe = ctx.store.subscribe('sessreq', () => {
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
