/** 正文面板＝按章读正文切片，逐段呈「指纹／验收态／拍锚」（M2 里第一块真数据：契约→服务端→页面整条链的可见证据）。
 *  使用时机：导航选到「正文」时挂载；章名清单由 `GET /api/chapters` 由登记与盘上文件对平生成（章号不写死）。
 *  限制：只呈读数不作结论——验收判定与「这章算不算好」归负责人（§0.2）；本期不写回（写回口归 P3）；
 *        章级切片的缓存键带章名归 P3，这里按契约直接取数、只订阅 `prose` 失效后重取。 */
import type { ChapterListSlice, ProseRowView, ProseSlice } from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

function el(tag: string, className?: string | null, text?: string | null): HTMLElement {
    const node = document.createElement(tag);
    if (typeof className === 'string') {
        node.className = className;
    }
    if (typeof text === 'string') {
        node.textContent = text;
    }
    return node;
}

/** 一行的「指纹」列：现算与件里 `h` 是否同一把尺（漂移＝数据件自带的指纹过时）。 */
function hashCell(row: ProseRowView): HTMLElement {
    if (row.storedHash === null) {
        const node = el('span', 'cell-note', '无 h · ' + row.hash);
        node.title = `件里没有写 h，指纹现算：${row.hash}`;
        return node;
    }
    if (row.hashDrift) {
        const node = el('span', 'cell-warn', `漂移 ${row.storedHash}`);
        node.title = `件里 h=${row.storedHash}，现算=${row.hash}——内容已改而指纹未重算`;
        return node;
    }
    const node = el('span', 'cell-ok', `同 ${row.hash}`);
    node.title = `现算与件里 h 一致：${row.hash}`;
    return node;
}

const stateLabels: Record<string, string> = {
    pending: '待验收',
    ok: '通过',
    rejected: '退回',
    processing: '处理中',
    legacy: '归档继承',
};

const sourceLabels: Record<string, string> = {
    explicit: '页面上的显式判定',
    beatInherit: '所属拍的判定继承',
    legacyArchived: '设计件归档（旧口径已验收）',
    noteDerived: '未收口批注派生',
    none: '无判定',
};

/** 一行的「验收」列：中文生效态＋来源与指纹悬停可见（来源写可见·§11.3·不把枚举名当界面文案）。 */
function reviewCell(row: ProseRowView): HTMLElement {
    const label = stateLabels[row.reviewState] ?? row.reviewState;
    let cls = 'cell-note';
    let text = label;
    if (row.reviewVoidState !== null) {
        cls = 'cell-warn';
        text = `已作废（原判 ${stateLabels[row.reviewVoidState] ?? row.reviewVoidState}）`;
    } else if (row.reviewStale) {
        cls = 'cell-warn';
        text = `${label}·待复核`;
    } else if (row.reviewState === 'ok') {
        cls = 'cell-ok';
    } else if (row.reviewState === 'rejected') {
        cls = 'cell-warn';
    }
    const node = el('span', cls, text);
    const parts = [`来源：${sourceLabels[row.reviewSource] ?? row.reviewSource}`, `现算指纹：${row.hash}`];
    if (row.reviewLockedHash !== null) {
        parts.push(`判定锁定的指纹：${row.reviewLockedHash}`);
    }
    node.title = parts.join('·');
    return node;
}

/** 段上那一枚判定钮＝按「这一段自己的显式判定」轮转（无→通过→退回→撤销·与旧基线同一序）。
 *  继承来的生效态不在这里改：撤销后交回继承链。 */
function nextJudgement(row: ProseRowView): 'ok' | 'no' | '' {
    if (row.ownState === null) {
        return 'ok';
    }
    return row.ownState === 'ok' ? 'no' : '';
}

function actionCell(row: ProseRowView, onJudge: (row: ProseRowView) => void): HTMLElement {
    const next = nextJudgement(row);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = next === 'ok' ? 'act-btn' : next === 'no' ? 'act-btn act-reject' : 'act-btn act-clear';
    button.textContent = row.ownState === null ? '✓ 验收' : row.ownState === 'ok' ? '✗ 驳回' : '↺ 撤销';
    const own = row.ownState === null ? '无显式判定' : row.ownState === 'ok' ? '已判通过' : '已判退回';
    const nextLabel = next === 'ok' ? '通过' : next === 'no' ? '退回' : '撤销（交回继承链）';
    button.title = `这一段：${own}·现在生效＝${stateLabels[row.reviewState] ?? row.reviewState}（${
        sourceLabels[row.reviewSource] ?? row.reviewSource
    }）·点一下改为${nextLabel}；焦点在行上时 Space 同这一钮`;
    button.addEventListener('click', () => {
        onJudge(row);
    });
    return button;
}

/** 一行的「批注」列：这一段身上的批注计数（未收口派生「处理中」·全收口派生「已收口批注→通过」）。 */
function noteCell(row: ProseRowView): HTMLElement {
    if (row.openNoteCount > 0) {
        const node = el('span', 'cell-warn', `${row.openNoteCount} 未收口`);
        node.title = `这一段身上的批注：未收口 ${row.openNoteCount}·已收口 ${row.closedNoteCount}·生效态里的「处理中」由它派生`;
        return node;
    }
    if (row.closedNoteCount > 0) {
        const node = el('span', 'cell-ok', `${row.closedNoteCount} 已收口`);
        node.title = '这一段身上的批注都已收口';
        return node;
    }
    return el('span', 'cell-note', '—');
}

function renderRows(host: HTMLElement, slice: ProseSlice, onJudge: (row: ProseRowView) => void): void {
    const table = el('table', 'grid');
    const head = el('tr');
    head.append(
        el('th', null, '¶'),
        el('th', null, 'pid'),
        el('th', null, '字数'),
        el('th', null, '指纹（现算对件里 h）'),
        el('th', null, '验收态·来源'),
        el('th', null, '这一段判定'),
        el('th', null, '批注'),
        el('th', null, '拍'),
        el('th', null, '开头')
    );
    table.append(head);
    for (const row of slice.rows) {
        const tr = el('tr');
        tr.tabIndex = 0;
        const hashCellNode = el('td');
        hashCellNode.append(hashCell(row));
        const reviewCellNode = el('td');
        reviewCellNode.append(reviewCell(row));
        const actCellNode = el('td');
        actCellNode.append(actionCell(row, onJudge));
        const noteCellNode = el('td');
        noteCellNode.append(noteCell(row));
        tr.append(
            el('td', null, String(row.paraIndex)),
            el('td', null, row.paraId),
            el('td', null, String(row.text.length)),
            hashCellNode,
            reviewCellNode,
            actCellNode,
            noteCellNode,
            el('td', null, row.beatId ?? '—'),
            el('td', 'cell-text', row.text.slice(0, 28))
        );
        tr.addEventListener('keydown', (event) => {
            if (event.code === 'Space') {
                event.preventDefault();
                onJudge(row);
            }
        });
        table.append(tr);
    }
    host.append(table);
}

const prosePanel: PanelModule = {
    id: 'prose',
    title: '正文',
    slices: ['chapters'],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-prose');
        const bar = el('div', 'panel-bar');
        const picker = document.createElement('select');
        picker.className = 'chapter-picker';
        const summary = el('span', 'panel-summary');
        const body = el('div', 'panel-body');
        bar.append(el('span', 'bar-label', '章'), picker, summary);
        wrap.append(bar, body);
        host.append(wrap);

        let chapter: string = '';
        /** 写一条判定（轮转后的那一态）·写完靠事件回流重取这一片（不自己猜结果）。 */
        const judge = (row: ProseRowView): void => {
            const state = nextJudgement(row);
            void requestApi('POST /api/review', { chapter, kind: 'para', ident: row.paraId, state })
                .then(() => loadProse())
                .catch((error: unknown) => {
                    ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                });
        };
        const loadProse = async (): Promise<void> => {
            if (chapter === '') {
                return;
            }
            try {
                const slice = await requestApi('GET /api/prose', { chapter });
                let drift = 0;
                let voided = 0;
                let passed = 0;
                for (const row of slice.rows) {
                    drift += row.hashDrift ? 1 : 0;
                    voided += row.reviewVoidState !== null ? 1 : 0;
                    passed += row.reviewState === 'ok' ? 1 : 0;
                }
                summary.textContent = `${slice.chapter} ${slice.title} · 段 ${slice.rows.length} · 指纹漂移 ${drift} · 判定作废 ${voided} · 通过 ${passed}`;
                body.replaceChildren();
                renderRows(body, slice, judge);
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        };

        picker.addEventListener('change', () => {
            chapter = picker.value;
            void loadProse();
        });

        void (async () => {
            try {
                const list: ChapterListSlice = await requestApi('GET /api/chapters');
                if (list.chapters.length === 0) {
                    summary.textContent = '登记里没有带章号占位的正文件种类';
                    return;
                }
                for (const row of list.chapters) {
                    const option = document.createElement('option');
                    option.textContent = row.paras > 0 ? row.chapter : `${row.chapter}（无正文）`;
                    option.value = row.chapter;
                    picker.append(option);
                }
                const firstWithText = list.chapters.find((row) => row.paras > 0) ?? list.chapters[0];
                chapter = firstWithText?.chapter ?? '';
                picker.value = chapter;
                await loadProse();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();

        const unsubscribe = ctx.store.subscribe('prose', () => {
            void loadProse();
        });
        prosePanel.unmount = () => {
            unsubscribe();
        };
    },
};

export function createProsePanel(): PanelModule {
    return prosePanel;
}
