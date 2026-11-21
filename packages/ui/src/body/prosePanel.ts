/** 正文面板＝按章读正文切片，逐段呈「指纹／验收态／判定钮／批注计数／拍锚」（M2 里第一块真数据：契约→服务端→页面整条链的可见证据）。
 *  使用时机：导航选到「正文」时挂载；章名清单由 `GET /api/chapters` 由登记与盘上文件对平生成（章号不写死）。
 *  限制：只呈读数不作结论——验收判定与「这章算不算好」归负责人（§0.2）；写回只走契约登记的 `POST /api/review`；
 *        文案与悬停格式来自 `common/cells`（与剧情面共用一份·界面不得各写一份）；
 *        章级切片的缓存键带章名归 P3，这里按契约直接取数、只订阅 `prose` 失效后重取。 */
import type { ProseRowView, ProseSlice } from '@contracts';
import { createChapterPicker } from '@ui/common/chapterPicker';
import {
    el,
    judgeButton,
    nextState,
    noteCountCell,
    reviewStateCell,
    sourceLabels,
    stateLabels,
} from '@ui/common/cells';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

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

/** 判定钮的悬停：现在生效是什么、由谁派生。 */
function judgeTitle(row: ProseRowView): string {
    return `现在生效＝${stateLabels[row.reviewState] ?? row.reviewState}（${
        sourceLabels[row.reviewSource] ?? row.reviewSource
    }）；焦点在行上时 Space 同这一钮`;
}

function renderRows(
    host: HTMLElement,
    slice: ProseSlice,
    onJudge: (row: ProseRowView, state: 'ok' | 'no' | '') => void
): void {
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
        reviewCellNode.append(reviewStateCell({ ...row, lockedHash: row.reviewLockedHash }));
        const actCellNode = el('td');
        actCellNode.append(judgeButton(row.ownState, '这一段', judgeTitle(row), (state) => onJudge(row, state)));
        const noteCellNode = el('td');
        noteCellNode.append(noteCountCell(row.openNoteCount, row.closedNoteCount));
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
                onJudge(row, nextState(row.ownState));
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
    writes: ['POST /api/review'],
    keymap: [{ keys: 'Space（行焦点）', action: '翻这一段的判定：无→通过→退回→撤销' }],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-prose');
        const bar = el('div', 'panel-bar');
        const picker = createChapterPicker('body', ctx.chapter);
        const summary = el('span', 'panel-summary');
        const body = el('div', 'panel-body');
        bar.append(el('span', 'bar-label', '章'), picker.node, summary);
        wrap.append(bar, body);
        host.append(wrap);

        let chapter: string = '';
        /** 写一条判定·写完靠事件回流重取这一片（不自己猜结果）。 */
        const judge = (row: ProseRowView, state: 'ok' | 'no' | ''): void => {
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
                let openNotes = 0;
                for (const row of slice.rows) {
                    drift += row.hashDrift ? 1 : 0;
                    voided += row.reviewVoidState !== null ? 1 : 0;
                    passed += row.reviewState === 'ok' ? 1 : 0;
                    openNotes += row.openNoteCount;
                }
                summary.textContent = `${slice.chapter} ${slice.title} · 段 ${slice.rows.length} · 指纹漂移 ${drift} · 判定作废 ${voided} · 通过 ${passed} · 未收口批注 ${openNotes}`;
                body.replaceChildren();
                renderRows(body, slice, judge);
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        };

        picker.onChange((next) => {
            chapter = next;
            void loadProse();
        });

        void (async () => {
            try {
                chapter = await picker.load((reason) => {
                    summary.textContent = reason;
                });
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
