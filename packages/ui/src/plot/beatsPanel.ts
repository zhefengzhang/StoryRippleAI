/** 剧情面板＝按章读逐拍切片（M1 的「拍区」验收在新架构上的对应面·契约→服务端→页面的第二条真数据链）。
 *  使用时机：导航选到「剧情」时挂载；章名清单与正文面共用同一个选择器（`common/chapterPicker`）。
 *  限制：只呈读数不作结论（骨架选型与逐拍审查归负责人·剧情设计归剧情总监·§0.2）；
 *        写回只走 `POST /api/review`（kind＝beat·条目锁＝这一拍审查面指纹的现算值）；
 *        台本与梗概全文不在这一屏铺开（详情面板归 P3），这里只给计数与一行梗概。 */
import type { BeatRowView, BeatsSlice } from '@contracts';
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

function judgeTitle(row: BeatRowView): string {
    return `现在生效＝${stateLabels[row.reviewState] ?? row.reviewState}（${
        sourceLabels[row.reviewSource] ?? row.reviewSource
    }）·锁 ${row.entityHash}；焦点在行上时 Space 同这一钮`;
}

function renderRows(
    host: HTMLElement,
    slice: BeatsSlice,
    onJudge: (row: BeatRowView, state: 'ok' | 'no' | '') => void
): void {
    const table = el('table', 'grid');
    const head = el('tr');
    head.append(
        el('th', null, '拍'),
        el('th', null, '批'),
        el('th', null, '场景'),
        el('th', null, '标题'),
        el('th', null, '张力'),
        el('th', null, '台本'),
        el('th', null, '¶锚'),
        el('th', null, '这一拍判定'),
        el('th', null, '批注'),
        el('th', null, '生效态·来源'),
        el('th', null, '梗概')
    );
    table.append(head);
    for (const row of slice.rows) {
        const tr = el('tr');
        tr.tabIndex = 0;
        const actCellNode = el('td');
        actCellNode.append(judgeButton(row.ownState, '这一拍', judgeTitle(row), (state) => onJudge(row, state)));
        const noteCellNode = el('td');
        noteCellNode.append(noteCountCell(row.openNoteCount, row.closedNoteCount));
        const reviewCellNode = el('td');
        reviewCellNode.append(reviewStateCell({ ...row, hash: row.entityHash, lockedHash: row.reviewLockedHash }));
        tr.append(
            el('td', null, row.beatId),
            el('td', null, row.batchName || row.batchId),
            el('td', null, row.sceneLabel || row.sceneName),
            el('td', null, row.title),
            el('td', null, row.tension === null ? '—' : String(row.tension)),
            el('td', null, String(row.dialogueCount)),
            el('td', null, String(row.paraIds.length)),
            actCellNode,
            noteCellNode,
            reviewCellNode,
            el('td', 'cell-text', row.syn.slice(0, 30))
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

const beatsPanel: PanelModule = {
    id: 'beats',
    title: '剧情',
    slices: ['chapters'],
    writes: ['POST /api/review'],
    keymap: [{ keys: 'Space（行焦点）', action: '翻这一拍的判定：无→通过→退回→撤销' }],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-beats');
        const bar = el('div', 'panel-bar');
        const picker = createChapterPicker('design', ctx.chapter);
        const summary = el('span', 'panel-summary');
        const body = el('div', 'panel-body');
        bar.append(el('span', 'bar-label', '章'), picker.node, summary);
        wrap.append(bar, body);
        host.append(wrap);

        let chapter: string = '';
        const judge = (row: BeatRowView, state: 'ok' | 'no' | ''): void => {
            void requestApi('POST /api/review', { chapter, kind: 'beat', ident: row.beatId, state })
                .then(() => loadBeats())
                .catch((error: unknown) => {
                    ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                });
        };
        const loadBeats = async (): Promise<void> => {
            if (chapter === '') {
                return;
            }
            try {
                const slice = await requestApi('GET /api/beats', { chapter });
                let archived = 0;
                let voided = 0;
                let openNotes = 0;
                for (const row of slice.rows) {
                    archived += row.archived ? 1 : 0;
                    voided += row.reviewVoidState !== null ? 1 : 0;
                    openNotes += row.openNoteCount;
                }
                summary.textContent = `${slice.chapter} · 拍 ${slice.rows.length} · 设计已立 ${
                    slice.designState ? '是' : '否'
                } · 归档 ${archived} · 判定作废 ${voided} · 未收口批注 ${openNotes}`;
                body.replaceChildren();
                renderRows(body, slice, judge);
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        };

        picker.onChange((next) => {
            chapter = next;
            void loadBeats();
        });

        void (async () => {
            try {
                chapter = await picker.load((reason) => {
                    summary.textContent = reason;
                });
                await loadBeats();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();

        const unsubscribe = ctx.store.subscribe('beats', () => {
            void loadBeats();
        });
        beatsPanel.unmount = () => {
            unsubscribe();
        };
    },
};

export function createBeatsPanel(): PanelModule {
    return beatsPanel;
}
