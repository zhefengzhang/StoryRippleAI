/** 验收台账＝本章「哪些已判、哪些作废、哪些还待验收」一眼看完（第十二屏·派生·不存第二份）。
 *  使用时机：整章验收与清账时（§0.3 验收流程）·正文面与剧情面的判定在这里汇成一张表。
 *  限制：生效态不在这里重算——服务端由正文切片与剧情切片拼出（单一来源·§十七 3）；
 *        判定钮写回走同一条 `POST /api/review`（只页面同源·条目锁实体指纹·§8.3）；
 *        行上只呈读数与证据，通过与否由负责人翻（AI 不代判·§0.2）。 */
import type { CheckRowView, CheckSlice } from '@contracts';
import { createChapterPicker } from '@ui/common/chapterPicker';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { el, judgeButton, nextState, reviewStateCell, stateLabels } from '@ui/common/cells';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 筛选项＝台账的行按判定状态分（界面只呈中文·枚举名只在悬停里）。 */
type CheckFilter = 'all' | 'judged' | 'void' | 'pending' | 'archived';

const filterLabels: Record<CheckFilter, string> = {
    all: '全部',
    judged: '已判',
    void: '作废待复核',
    pending: '待验收',
    archived: '归档继承',
};

/** 汇总行里的来源用短词（长词在行上的悬停里·`cells.ts` 那份是唯一出处）。 */
const shortSourceLabels: Record<string, string> = {
    explicit: '显式判定',
    beatInherit: '拍上继承',
    legacyArchived: '设计件归档',
    noteDerived: '批注派生',
    none: '无判定',
};

function matchesFilter(row: CheckRowView, filter: CheckFilter): boolean {
    if (filter === 'all') {
        return true;
    }
    if (filter === 'judged') {
        return row.ownState !== null;
    }
    if (filter === 'void') {
        return row.stale;
    }
    if (filter === 'pending') {
        return row.effectiveState === 'pending';
    }
    return row.effectiveState === 'legacy';
}

function matchesWord(row: CheckRowView, word: string): boolean {
    if (word === '') {
        return true;
    }
    return `${row.label} ${row.at} ${row.excerpt}`.toLowerCase().includes(word.toLowerCase());
}

export function createCheckPanel(): PanelModule {
    let slice: CheckSlice | null = null;
    let filter: CheckFilter = 'all';
    let word: string = '';
    let chapter: string = '';
    let unsubscribe: (() => void) | null = null;

    return {
        id: 'check',
        title: '验收台账',
        slices: [],
        writes: ['POST /api/review'],
        keymap: [
            { keys: 'Space（行焦点）', action: '翻这一处的判定：验收→驳回→撤销' },
            { keys: 'F', action: '焦点到过滤框' },
        ],

        mount(host: HTMLElement, ctx: UiContext): void {
            const wrap = el('div', 'panel-check');
            const bar = el('div', 'panel-bar');
            const picker = createChapterPicker(ctx.store, 'body', ctx.chapter);
            const filterBox = el('div', 'filter-group');
            const search = document.createElement('input');
            search.type = 'search';
            search.className = 'ck-search';
            search.placeholder = '按词筛（编号·批·正文节选）';
            const failure = createFetchFailure('取不到验收台账', () => void refresh());
            const summary = el('span', 'panel-summary', '取台账中…');
            bar.append(
                el('span', 'bar-label', '章'),
                picker.node,
                el('span', 'bar-label', '台账'),
                filterBox,
                search,
                failure.node,
                summary
            );

            const body = el('div', 'ck-body');
            wrap.append(bar, body);
            host.append(wrap);

            for (const key of Object.keys(filterLabels) as CheckFilter[]) {
                const button = el('button', filter === key ? 'filter-chip active' : 'filter-chip', filterLabels[key]);
                button.setAttribute('type', 'button');
                button.addEventListener('click', () => {
                    filter = key;
                    paint();
                });
                filterBox.append(button);
            }
            search.addEventListener('input', () => {
                word = search.value;
                paint();
            });

            /** 判定写回走同一条 `POST /api/review`（只页面同源·服务端锁实体指纹）。 */
            function submitRow(row: CheckRowView, state: 'ok' | 'no' | '', force: boolean): Promise<boolean> {
                return requestApi('POST /api/review', {
                    chapter,
                    kind: row.kind,
                    ident: row.ident,
                    state,
                    // 判 2：锁＝台账行上带的实体现值指纹（与正文／剧情两面同一把尺）。
                    rev: row.entityHash,
                    ...(force ? { force: true } : {}),
                }).then(() => {
                    ctx.notify(`${row.label} → ${state === '' ? '撤销（交回继承链）' : stateLabels[state]}`);
                    return refresh().then(() => true);
                });
            }

            function submit(row: CheckRowView, state: 'ok' | 'no' | ''): void {
                void submitRow(row, state, false).catch((error: unknown) => {
                    handleWriteFailure(error, {
                        notify: (message, level) => ctx.notify(message, level),
                        forceRetry: () =>
                            void submitRow(row, state, true).catch((again: unknown) => {
                                ctx.notify(again instanceof Error ? again.message : String(again), 'error');
                            }),
                        reload: () => void refresh(),
                        anchor: () => document.querySelector(`.ck-row[data-ident="${row.ident}"]`),
                    });
                });
            }

            /** 一行一块：定位＋生效态＋判定钮＋节选＋判定时刻。 */
            function renderRow(row: CheckRowView): HTMLElement {
                const node = el('div', `ck-row ck-${row.kind}${row.stale ? ' ck-void' : ''}`);
                node.tabIndex = 0;
                node.dataset.ident = row.ident;
                const head = el('div', 'ck-head');
                head.append(el('span', `ck-kind ck-kind-${row.kind}`, row.kind === 'para' ? '段' : '拍'));
                head.append(el('span', 'ck-label', row.label));
                if (row.at !== '') {
                    head.append(el('span', 'ck-at', row.kind === 'para' ? `锚拍 ${row.at}` : `批 ${row.at}`));
                }
                head.append(
                    reviewStateCell({
                        reviewState: row.effectiveState,
                        reviewSource: row.source,
                        reviewStale: row.stale,
                        reviewVoidState: row.voidState,
                        hash: row.entityHash,
                        lockedHash: row.lockedHash,
                    })
                );
                head.append(
                    judgeButton(
                        row.ownState,
                        row.kind === 'para' ? '这一段' : '这一拍',
                        `台账里的 ${row.ident}`,
                        (state) => submit(row, state)
                    )
                );
                node.append(head);
                node.append(el('div', 'ck-excerpt', row.excerpt));
                // 没有显式判定时不摆「无判定时刻」那一行（状态 chip 已经说了从哪来·重复一行只会把台账拖长）
                if (row.updatedAt !== '') {
                    node.append(
                        el(
                            'div',
                            'ck-meta',
                            `判定时刻 ${row.updatedAt} · 判定锁 ${row.lockedHash ?? ''} · 当前实体指纹 ${row.entityHash}`
                        )
                    );
                }
                node.addEventListener('keydown', (event) => {
                    if (event.code === 'Space') {
                        event.preventDefault();
                        submit(row, nextState(row.ownState));
                    }
                });
                return node;
            }

            function paint(): void {
                if (slice === null) {
                    body.replaceChildren(
                        el('div', 'panel-empty', '这一章还没有验收台账（要有正文件或剧情件才拼得出）')
                    );
                    return;
                }
                const shown = slice.rows.filter((row) => matchesFilter(row, filter) && matchesWord(row, word));
                body.replaceChildren();
                for (const kind of ['para', 'beat'] as const) {
                    const rows = shown.filter((row) => row.kind === kind);
                    body.append(el('h3', 'ck-section', `${kind === 'para' ? '正文段' : '剧情拍'} · ${rows.length} 处`));
                    if (rows.length === 0) {
                        body.append(el('div', 'ck-none', '这一类里没有符合当前筛选的条目'));
                        continue;
                    }
                    for (const row of rows) {
                        body.append(renderRow(row));
                    }
                }
                const c = slice.counts;
                const parts = [
                    slice.chapter,
                    `段 ${c.paras}（已判 ${c.judgedParas}·待验收 ${c.pendingParas}·归档 ${c.archivedParas}）`,
                    `拍 ${c.beats}（已判 ${c.judgedBeats}·待验收 ${c.pendingBeats}·归档 ${c.archivedBeats}）`,
                    `判定作废 ${c.voidCount}`,
                    ...slice.sourceCounts.map((row) => `${shortSourceLabels[row.source] ?? row.source} ${row.count}`),
                    `屏上 ${shown.length} 处`,
                    `台账指纹 ${slice.rev}`,
                ];
                // 每个读数一个 span：窄屏下换行落在读数之间，不把「设计件归档 25」这类词拆到两行
                summary.replaceChildren(...parts.map((part) => el('span', 'ck-stat', part)));
            }

            async function refresh(): Promise<void> {
                if (chapter === '') {
                    return;
                }
                failure.clear();
                summary.textContent = `${chapter} · 取台账中…`;
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('check', { chapter, force: true }),
                        timeoutAfter(8000, '取验收台账超时'),
                    ]);
                    paint();
                } catch (error) {
                    failure.show(error instanceof Error ? error.message : String(error));
                    summary.textContent = `${chapter} · 取台账失败`;
                }
            }

            picker.onChange((next) => {
                chapter = next;
                void refresh();
            });

            unsubscribe = ctx.store.subscribe('check', () => void refresh());

            void (async () => {
                chapter = await picker.load((reason) => {
                    summary.textContent = reason;
                });
                await refresh();
            })();
        },

        unmount(): void {
            if (unsubscribe !== null) {
                unsubscribe();
                unsubscribe = null;
            }
        },
    };
}
