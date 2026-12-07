/** 剧情面板＝按章读逐拍切片（M1 的「拍区」验收在新架构上的对应面·契约→服务端→页面的第二条真数据链）。
 *  使用时机：导航选到「剧情」时挂载（深链 `?w=beats`）；章跟着壳里的当前章走——旧平台这一屏没有自己的选章控件（十项⑥ m11298）。
 *  限制：只呈读数不作结论（骨架选型与逐拍审查归负责人·剧情设计归剧情总监·§0.2）；
 *        写回只走 `POST /api/review`（kind＝beat·条目锁＝这一拍审查面指纹的现算值）；
 *        台本与梗概全文不在这一屏铺开（详情面板归 P3），这里只给计数与一行梗概。 */
import type { BeatRowView, BeatsSlice } from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import { bindSlice, type SliceBinding } from '@ui/runtime/bindSlice';
import { createFetchFailure } from '@ui/common/fetchFailure';
import { createBeatDetail } from '@ui/plot/beatDetail';
import { resolveChapter } from '@ui/common/chapterResolve';
import { judgeButton, nextState, noteCountCell, reviewStateCell, sourceLabels, stateLabels } from '@ui/common/cells';
import { el } from '@ui/runtime/dom';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import * as css from '@ui/plot/plot.css';
import * as parts from '@ui/common/panelParts.css';
import { table as gridTable } from '@ui/plot/plotTable.css';

function judgeTitle(row: BeatRowView): string {
    return `现在生效＝${stateLabels[row.reviewState] ?? row.reviewState}（${
        sourceLabels[row.reviewSource] ?? row.reviewSource
    }）·锁 ${row.entityHash}；焦点在行上时 Space 同这一钮`;
}

function renderRows(
    host: HTMLElement,
    slice: BeatsSlice,
    onJudge: (row: BeatRowView, state: 'ok' | 'no' | '') => void,
    onDetail: (row: BeatRowView) => void
): void {
    const table = el('table', { class: `${gridTable} ${css.table}` });
    const head = el('tr');
    head.append(
        el('th', null, '拍'),
        el('th', null, '批'),
        el('th', null, '场景'),
        el('th', null, '标题'),
        el('th', null, '张力'),
        el('th', null, '台本'),
        el('th', null, '段锚'),
        el('th', null, '这一拍判定'),
        el('th', null, '改字面与台词'),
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
        const detailCellNode = el('td');
        const detailBtn = el('button', { class: 'act-btn', text: '详情' });
        detailBtn.setAttribute('type', 'button');
        detailBtn.title = `改这一拍的标题／梗概／张力／在场与台词（只页面同源·锁＝整拍指纹 ${row.beatRev}）`;
        detailBtn.addEventListener('click', () => onDetail(row));
        detailCellNode.append(detailBtn);
        tr.append(
            el('td', null, row.beatId),
            el('td', null, row.batchName || row.batchId),
            el('td', null, row.sceneLabel || row.sceneName),
            el('td', null, row.title),
            el('td', null, row.tension === null ? '—' : String(row.tension)),
            el('td', null, String(row.dialogueCount)),
            el('td', null, String(row.paraIds.length)),
            actCellNode,
            detailCellNode,
            noteCellNode,
            reviewCellNode,
            el('td', { class: css.synopsisCell, text: row.syn.slice(0, 30) })
        );
        tr.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.code === 'Space') {
                event.preventDefault();
                onJudge(row, nextState(row.ownState));
                return;
            }
            if (event.key === 'e' || event.key === 'E') {
                event.preventDefault();
                onDetail(row);
            }
        });
        table.append(tr);
    }
    host.append(table);
}

const beatsPanel: PanelModule = {
    id: 'beats',
    surface: 'content',
    title: '剧情',
    slices: ['chapters'],
    // 认章：换章自己重取（不靠壳拆屏重挂）
    chapterLocal: true,
    writes: ['POST /api/review', 'POST /api/design/beat', 'POST /api/design/dialogue'],
    keymap: [
        { keys: 'Space（行焦点）', action: '翻这一拍的判定：无→通过→退回→撤销' },
        { keys: 'E（行焦点）', action: '开详情抽屉（改字面与台词）' },
    ],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', { class: css.panel });
        const bar = el('div', { class: parts.bar });
        const summary = el('span', { class: parts.summary });
        const body = el('div', { class: `panel-body ${css.body}` });
        const failure = createFetchFailure('取不到这一章的拍', () => void reloadBeats());
        const detail = createBeatDetail(ctx, () => void reloadBeats());
        bar.append(failure.node, summary);
        wrap.append(bar, body, detail.node);
        host.append(wrap);

        let chapter: string = '';
        const judge = (row: BeatRowView, state: 'ok' | 'no' | ''): void => {
            // 判 2：锁＝这一拍的审查面指纹现值（两个标签页点判定不再静默覆盖）。
            const body = { chapter, kind: 'beat' as const, ident: row.beatId, state, rev: row.entityHash };
            const send = (force: boolean): void => {
                void writeVia(
                    ctx,
                    'review',
                    () => requestApi('POST /api/review', force ? { ...body, force: true } : body),
                    {
                        notify: (message, level) => ctx.notify(message, level),
                        forceRetry: () => send(true),
                        reload: () => void reloadBeats(),
                        anchor: () => null,
                    },
                    { onSettled: () => void reloadBeats() }
                );
            };
            send(false);
        };
        /** 只画（不取数）：数据由 bindSlice 交进来。 */
        const renderSlice = (slice: BeatsSlice): void => {
            failure.clear();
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
            renderRows(body, slice, judge, (row) => detail.open({ chapter, row }));
            // 地址栏带 `?beat=1.2` 时把这一拍的抽屉开着（分享链接与刷新都落回同一拍）
            const wantBeat = new URLSearchParams(window.location.search).get('beat');
            if (wantBeat !== null && wantBeat !== '') {
                const hit = slice.rows.find((row) => row.beatId === wantBeat);
                if (hit !== undefined) {
                    detail.open({ chapter, row: hit });
                }
            }
        };

        /** 取数前的占位（只在“还没数据”时挂一次）。 */
        const showLoading = (): void => {
            if (chapter === '') {
                return;
            }
            summary.textContent = `${chapter} · 取这一章的拍中…`;
            body.replaceChildren(
                el('div', { class: 'panel-empty', text: '取这一章的拍中…（逐拍联验收切面与批注计数·都是现算的）' })
            );
        };

        // 切片绑定：这一片变了就重取重画（取数 / 失效 / 过期响应丢弃都归 bindSlice）。
        // 声明成可空的：前面几处（失败重试、拍详情回写后重取）要用它，而它得等 summary／body／detail 都建完。
        let binding: SliceBinding | null = null;
        const reloadBeats = (): void => {
            void binding?.refresh();
        };
        const bound = bindSlice(ctx.store, 'beats', {
            options: () => ({ chapter, force: true }),
            render: (slice) => renderSlice(slice),
            onError: (error) => failure.show(error instanceof Error ? error.message : String(error)),
        });
        binding = bound;

        const onChapter = ctx.chapter.onChanged((next) => {
            chapter = next;
            void bound.refresh();
        });

        void (async () => {
            try {
                chapter = await resolveChapter(ctx.store, 'design', ctx.chapter);
                if (chapter === '') {
                    ctx.notify('登记里没有一份带设计件的章（`{chapter}剧情.json`）', 'warn');
                    return;
                }
                showLoading();
                await bound.refresh();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();

        beatsPanel.unmount = () => {
            bound.dispose();
            onChapter();
        };
    },
};

export function createBeatsPanel(): PanelModule {
    return beatsPanel;
}
