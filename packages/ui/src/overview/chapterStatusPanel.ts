/** 章况总览＝全书每一章一行读数（第十三屏·派生·点一行跳到那一章）。
 *  使用时机：跨章清账——哪几章还没判、哪几章有未收口批注、哪几章九步还欠着，一眼看完再进章。
 *  限制：这里不自己数——服务端由正文／剧情／流程三片的装配器现算（与逐章界面同一个来源·§十七 3）；
 *        状态件里的 `token` 只引用（汇总数字的唯一落点是状态件·§0.8），这里不重算也不补写。 */
import type { ChapterStatusRow, ChapterStatusSlice } from '@contracts';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { el } from '@ui/common/cells';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 只呈「有事情要做」的章：判定没判完、批注没收口、九步没清完，任一即算欠账。 */
function hasDebt(row: ChapterStatusRow): boolean {
    return row.pending > 0 || row.voidCount > 0 || row.openNotes > 0 || row.flowOpen > 0 || row.flowUnknown > 0;
}

function numberCell(value: number, tone: 'ok' | 'warn' | 'quiet' = 'quiet'): HTMLElement {
    if (value === 0) {
        // 欠账类列的 0＝清完（绿）；普通列的 0＝淡下去（不抢读）
        return tone === 'warn' ? el('td', 'cs-clear', '0') : el('td', 'cs-zero', '0');
    }
    if (tone === 'warn') {
        return el('td', 'cs-warn', String(value));
    }
    return el('td', 'cs-num', String(value));
}

function filesCell(row: ChapterStatusRow): HTMLElement {
    const marks: readonly (readonly [string, boolean])[] = [
        ['正文', row.files.body],
        ['剧情', row.files.design],
        ['批注', row.files.note],
        ['流程', row.files.flow],
        ['状态', row.files.state],
        ['验收', row.files.review],
    ];
    const node = el('td', 'cs-files');
    for (const [label, present] of marks) {
        node.append(el('span', present ? 'cs-file on' : 'cs-file off', present ? label : `无${label}`));
    }
    node.title = marks.map(([label, present]) => `${label}件${present ? '在位' : '不在位'}`).join('·');
    return node;
}

export function createChapterStatusPanel(): PanelModule {
    let slice: ChapterStatusSlice | null = null;
    let onlyDebt: boolean = false;
    let word: string = '';
    let unsubscribe: (() => void) | null = null;

    return {
        id: 'chapterstatus',
        title: '章况',
        slices: [],
        keymap: [
            { keys: 'Enter（行焦点）', action: '跳到这一章的正文面' },
            { keys: 'F', action: '焦点到过滤框' },
        ],

        mount(host: HTMLElement, ctx: UiContext): void {
            const wrap = el('div', 'panel-chapterstatus');
            const bar = el('div', 'panel-bar');
            const debtChip = el('button', 'filter-chip', '只看有欠账的章');
            debtChip.setAttribute('type', 'button');
            debtChip.title = '欠账＝还有待验收或作废的判定、未收口批注，或九步没清完';
            const search = document.createElement('input');
            search.type = 'search';
            search.className = 'cs-search';
            search.placeholder = '按章筛（第18／18）';
            const failure = createFetchFailure('取不到章况', () => void refresh());
            const summary = el('span', 'panel-summary', '取章况中…');
            bar.append(el('span', 'bar-label', '全书'), debtChip, search, failure.node, summary);

            const body = el('div', 'cs-body');
            wrap.append(bar, body);
            host.append(wrap);

            debtChip.addEventListener('click', () => {
                onlyDebt = !onlyDebt;
                debtChip.className = onlyDebt ? 'filter-chip active' : 'filter-chip';
                paint();
            });
            search.addEventListener('input', () => {
                word = search.value;
                paint();
            });

            function matches(row: ChapterStatusRow): boolean {
                if (onlyDebt && !hasDebt(row)) {
                    return false;
                }
                if (word === '') {
                    return true;
                }
                const flat = word.trim();
                return row.chapter === flat || row.chapter === `第${flat.replace(/^第|章$/g, '')}章`;
            }

            function renderRow(row: ChapterStatusRow): HTMLElement {
                const tr = el('tr');
                tr.tabIndex = 0;
                tr.dataset.chapter = row.chapter;
                tr.append(
                    el('th', 'cs-chapter', row.chapter),
                    el('td', 'cs-num', `${row.paras} 段`),
                    el('td', 'cs-num', `${row.chars}`),
                    el('td', 'cs-num', `${row.beats} 拍`),
                    numberCell(row.judged),
                    numberCell(row.pending, 'warn'),
                    numberCell(row.voidCount, 'warn'),
                    numberCell(row.archived),
                    numberCell(row.openNotes, 'warn'),
                    numberCell(row.closedNotes),
                    numberCell(row.flowOpen, 'warn'),
                    numberCell(row.flowUnknown, 'warn'),
                    el(
                        'td',
                        'cs-state',
                        row.tokenBeats === null
                            ? row.stateUpdatedAt === ''
                                ? '状态件未登记汇总'
                                : `状态件更新 ${row.stateUpdatedAt}`
                            : `令牌 ${row.tokenBeats} 拍·已交付 ${row.tokenDelivered ?? '?'}${
                                  row.tokenUpdatedAt === '' ? '' : `·${row.tokenUpdatedAt}`
                              }`
                    ),
                    filesCell(row)
                );
                tr.title = '回车跳到这一章的正文面';
                tr.addEventListener('keydown', (event) => {
                    if (event.code === 'Enter') {
                        event.preventDefault();
                        jump(row.chapter);
                    }
                });
                tr.addEventListener('click', () => jump(row.chapter));
                return tr;
            }

            function jump(chapter: string): void {
                window.location.href = `/prose?chapter=${encodeURIComponent(chapter)}`;
            }

            function paint(): void {
                if (slice === null) {
                    body.replaceChildren(el('div', 'panel-empty', '还没有取到章况'));
                    return;
                }
                const shown = slice.rows.filter(matches);
                const table = el('table', 'grid table-chapterstatus');
                const head = el('tr');
                for (const label of [
                    '章',
                    '正文',
                    '字数',
                    '剧情',
                    '已判',
                    '待验收',
                    '作废',
                    '归档',
                    '未收口批注',
                    '已收口批注',
                    '九步待处理',
                    '九步待验收',
                    '状态件汇总',
                    '六件在位',
                ]) {
                    head.append(el('th', null, label));
                }
                const thead = el('thead');
                thead.append(head);
                table.append(thead);

                const tbody = el('tbody');
                for (const row of shown) {
                    tbody.append(renderRow(row));
                }
                table.append(tbody);

                const total = el('tr', 'cs-totals');
                total.append(
                    el('th', null, `合计 ${slice.totals.chapters} 章`),
                    el('td', null, `${slice.totals.paras} 段`),
                    el('td', null, `${slice.totals.chars}`),
                    el('td', null, `${slice.totals.beats} 拍`),
                    el('td', null, `${slice.totals.judged}`),
                    el('td', null, `${slice.totals.pending}`),
                    el('td', null, `${slice.totals.voidCount}`),
                    el('td', null, ''),
                    el('td', null, `${slice.totals.openNotes}`),
                    el('td', null, ''),
                    el('td', null, `${slice.totals.flowOpen}`),
                    el('td', null, ''),
                    el('td', null, ''),
                    el('td', null, '')
                );
                const tfoot = el('tfoot');
                tfoot.append(total);
                table.append(tfoot);

                body.replaceChildren(table);
                const t = slice.totals;
                summary.replaceChildren(
                    ...[
                        `章 ${t.chapters}`,
                        `段 ${t.paras}`,
                        `字数 ${t.chars}`,
                        `拍 ${t.beats}`,
                        `已判 ${t.judged}`,
                        `待验收 ${t.pending}`,
                        `判定作废 ${t.voidCount}`,
                        `未收口批注 ${t.openNotes}`,
                        `九步欠账 ${t.flowOpen}`,
                        `屏上 ${shown.length} 章`,
                        `章况指纹 ${slice.rev}`,
                    ].map((part) => el('span', 'cs-stat', part))
                );
            }

            async function refresh(): Promise<void> {
                failure.clear();
                // 取数期间给一块可见的等待提示（否则首屏看上去是空白页·读数要扫全书六件·比单章面慢）
                body.replaceChildren(el('div', 'panel-empty', '取章况中…（每一章的读数都是现算的·不存第二份）'));
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('chapterstatus', { force: true }),
                        timeoutAfter(12000, '取章况超时'),
                    ]);
                    paint();
                } catch (error) {
                    failure.show(error instanceof Error ? error.message : String(error));
                    summary.textContent = '取章况失败';
                }
            }

            const focusSearch = (): void => search.focus();
            wrap.addEventListener('keydown', (event) => {
                if (event.code === 'KeyF' && !event.ctrlKey && !event.metaKey) {
                    event.preventDefault();
                    focusSearch();
                }
            });

            // 订阅 `chapters` 是刻意的：`chapterstatus` 是派生片（没有任何数据件映射到它·`slicesOfDataFileByKind` 里不出现），
            // 而任何按章数据件的写回都会刷 `chapters`——拿它做失效信号就是这一屏的正确刷新路径（B-05）。
            unsubscribe = ctx.store.subscribe('chapters', () => void refresh());

            void refresh();
        },

        unmount(): void {
            if (unsubscribe !== null) {
                unsubscribe();
                unsubscribe = null;
            }
        },
    };
}
