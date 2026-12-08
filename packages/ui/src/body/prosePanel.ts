/** 正文面板＝逐段审查（旧平台「正文窗」在新壳上的对应面·一段一行·全文可读可划选）。
 *  使用时机：导航选到「正文」时挂载；章名清单由 `GET /api/chapters` 由登记与盘上文件对平生成（章号不写死）。
 *  限制：只呈读数不作结论——验收判定与「这章算不算好」归负责人（§0.2）；写回只走契约登记的
 *        `POST /api/review`（这一段判定）与 `POST /api/note`（划选起批注·只页面同源）；
 *        文案与悬停格式来自 `common/cells`（与剧情面共用一份·界面不得各写一份）；
 *        全文摊开是为了「读得下去、划得中」——早先按表格列截断到 28 字，读一段要看两屏，审查用不了。 */
import type { ProseRowView, ProseSlice } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { cellNote } from '@ui/design-system/reviewCell.css';
import { createSelectionNotePop } from '@ui/common/selectionNotePop';
import type { SelNoteDraft, SelNoteHit } from '@ui/common/selectionNotePop';
import { judgeButton, nextState, noteCountCell, reviewStateCell, sourceLabels, stateLabels } from '@ui/common/cells';
import { el } from '@ui/runtime/dom';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { requestApi } from '@ui/common/requestApi';
import { bindSlice } from '@ui/runtime/bindSlice';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import * as css from '@ui/body/prose.css';
import * as parts from '@ui/common/panelParts.css';

/** 一行的「指纹」读数：段指纹一律现算（正文件不再存 `h`）；这一格只摆现算值，写回守卫的 `rev` 就是它。 */
function hashCell(row: ProseRowView): HTMLElement {
    const node = el('span', { class: cellNote, text: `指纹 ${row.hash}` });
    node.title = `这一段的内容指纹（现算）：${row.hash}——改字就变，写回守卫拿它比`;
    return node;
}

/** 判定钮的悬停：现在生效是什么、由谁派生。 */
function judgeTitle(row: ProseRowView): string {
    return `现在生效＝${stateLabels[row.reviewState] ?? row.reviewState}（${
        sourceLabels[row.reviewSource] ?? row.reviewSource
    }）；焦点在这一段上时 Space 同这一钮`;
}

/** 从划选落点往上找到所属那一段（文本节点没有 `closest`·自己走 parent 链）。 */
function rowOfNode(node: Node | null): HTMLElement | null {
    let current: Node | null = node;
    while (current !== null) {
        if (current instanceof HTMLElement && current.classList.contains(css.row)) {
            return current;
        }
        current = current.parentElement;
    }
    return null;
}

import { writeVia } from '@ui/common/writeButton';
import * as ds from '@ui/design-system/pill.css';

const prosePanel: PanelModule = {
    id: 'prose',
    surface: 'content',
    title: '正文',
    slices: ['chapters'],
    // 认章：换章自己重取（不靠壳拆屏重挂）
    chapterLocal: true,
    writes: ['POST /api/review', 'POST /api/note', 'POST /api/para'],
    keymap: [
        { keys: 'Space（段焦点）', action: '翻这一段的判定：无→通过→退回→撑销' },
        { keys: 'E（段焦点）', action: '就地改这一段正文（写回前带段指纹·改后重算指纹与章级统计）' },
        { keys: 'D（段焦点）', action: '删这一段（两下才落盘·写前备份）' },
        { keys: '划选段里的文字', action: '就地出批注浮框（贴选区下方 8px·引文与上下文自动带上·落点＝这一段）' },
    ],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', { class: css.panel });
        const bar = el('div', { class: parts.bar });
        const summary = el('span', { class: parts.summary });
        const failure = createFetchFailure('取不到这一章的正文', () => void loadProse());
        bar.append(failure.node, summary);
        const hint = el('div', {
            class: css.hint,
            text: '划选段里的文字就能起批注；点一段后按 Space 翻这一段的判定。',
        });
        const body = el('div', { class: 'panel-body' });
        wrap.append(bar, hint, body);
        host.append(wrap);
        // 屏头读数＝旧 `00-core.js:199` 那枚胶囊（id 照旧·面板自己填值·十项③）
        const stat = ctx.statHost();
        let paraNum: HTMLElement | null = null;
        if (stat !== null) {
            stat.innerHTML = `<span class="${ds.pill}">段落 <b id="ppcount">—</b></span>`;
            paraNum = stat.querySelector<HTMLElement>('#ppcount');
        }

        let chapter: string = '';
        let slice: ProseSlice | null = null;
        // 划词就地起批注框：监听挂在 `document` 上（旧 `initNoteSel()` 同一位置）·`unmount()` 里注销。
        const selNote = createSelectionNotePop({ resolve: selHit, submit: submitNote });

        /** 写一条判定（带这一段的实体指纹·两个标签页不互相盖·409 走共用冲突提示条）。 */
        const judge = (row: ProseRowView, state: 'ok' | 'no' | ''): void => {
            const body = { chapter, kind: 'para' as const, ident: row.paraId, state, rev: row.hash };
            const send = (force: boolean): void => {
                void writeVia(
                    ctx,
                    'review',
                    () => requestApi('POST /api/review', force ? { ...body, force: true } : body),
                    {
                        notify: (message, level) => ctx.notify(message, level),
                        forceRetry: () => send(true),
                        reload: () => void loadProse(),
                        anchor: () => null,
                    },
                    { onSettled: () => void loadProse() }
                );
            };
            send(false);
        };

        /** 提交浮框里那一笔批注（落点已由划选填好）。 */
        async function submitNote(draft: SelNoteDraft): Promise<boolean> {
            if (draft.quote === '') {
                ctx.notify('引文不能为空——批注要指到原文里的一句话（划选带进来最快）', 'warn');
                return false;
            }
            try {
                // 判 2：新建是往这份批注件里追加·锁＝件的现值指纹（从 `notes` 切片现取）。
                const notesRev = (await ctx.store.loadAs('notes', { chapter, force: true })).rev;
                const result = await requestApi('POST /api/note', {
                    chapter,
                    target: draft.target,
                    quote: draft.quote,
                    comment: draft.comment,
                    prefix: draft.prefix,
                    suffix: draft.suffix,
                    beatId: draft.target === 'beat' ? draft.where : '',
                    sceneId: '',
                    path: '',
                    pid: draft.target === 'para' ? draft.where : '',
                    rev: notesRev,
                });
                // 写完就把这条批注的引用递进右栏会话框（划词这一条路自动做）。
                ctx.cite(`${chapter}#${result.note.id}`);
                ctx.notify(
                    `批注 #${result.note.id} 已落盘（只页面同源·这一段多了 ${result.note.open ? '一条未收口' : '一条'}）·引用已加到会话框`
                );
                await loadProse();
                return true;
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                return false;
            }
        }

        /** 认面：选区落在哪一段（旧 `selTarget()` 的正文支路认 `.para[data-pi]`；新侧认正文行 `.${css.row}[data-pid]`）。 */
        function selHit(sel: Selection): SelNoteHit | null {
            const rowNode = rowOfNode(sel.anchorNode);
            if (rowNode === null) {
                return null;
            }
            const pid = rowNode.dataset.pid ?? '';
            if (pid === '') {
                return null;
            }
            const block = rowNode.querySelector<HTMLElement>(`.${css.text}`) ?? rowNode;
            return { target: 'para', where: pid, block, placeholder: '写批注…（只页面同源·这一段多了这一条）' };
        }

        /** 正在就地编辑的那一段（`null`＝没在编辑）。编辑期间不重画整块：
         *  `paint()` 第一步就是 `body.replaceChildren()`，那会把 textarea 连同没落的字与选区一起拆掉
         *  （负责人报的「编辑中丢选区」就是这个）。切片失效时把新数据存进 `pendingSlice`，收笔后再画。 */
        let editing = false;
        let pendingSlice: ProseSlice | null = null;

        function paint(): void {
            if (editing) {
                // 编辑中：只把数据接住，不动 DOM（textarea 与选区原样留着）。
                pendingSlice = slice;
                return;
            }
            if (slice === null) {
                body.replaceChildren(
                    el('div', { class: 'panel-empty', text: '取这一章的正文中…（每段指纹现算·验收生效态也是现切的）' })
                );
                return;
            }
            let voided = 0;
            let passed = 0;
            let openNotes = 0;
            for (const row of slice.rows) {
                voided += row.reviewVoidState !== null ? 1 : 0;
                passed += row.reviewState === 'ok' ? 1 : 0;
                openNotes += row.openNoteCount;
            }
            summary.textContent = `${slice.chapter} ${slice.title} · 段 ${slice.rows.length} · 判定作废 ${voided} · 通过 ${passed} · 未收口批注 ${openNotes}`;
            if (paraNum !== null) {
                paraNum.textContent = String(slice.rows.length);
            }
            body.replaceChildren();
            if (slice.rows.length === 0) {
                body.append(el('div', { class: 'panel-empty', text: '这一章还没有正文段（正文件里没有段落）' }));
                return;
            }
            for (const row of slice.rows) {
                const rowNode = el('div', { class: css.row });
                rowNode.tabIndex = 0;
                rowNode.dataset.pid = row.paraId;
                const meta = el('div', { class: css.meta });
                meta.append(
                    el('span', {
                        class: css.no,
                        text: `第${row.paraIndex}段 · ${row.paraId} · ${row.text.length} 字`,
                    }),
                    hashCell(row),
                    reviewStateCell({ ...row, lockedHash: row.reviewLockedHash }),
                    noteCountCell(row.openNoteCount, row.closedNoteCount),
                    el('span', { class: cellNote, text: row.beatId === null ? '无拍锚' : `锚 ${row.beatId}` })
                );
                const acts = el('div', { class: css.acts });
                acts.append(judgeButton(row.ownState, '这一段', judgeTitle(row), (state) => judge(row, state)));
                const editBtn = el('button', { class: 'act-btn', text: '改正文' });
                editBtn.setAttribute('type', 'button');
                editBtn.title =
                    '就地改这一段（只页面同源·带段内容指纹做 409·改后重算指纹与章级统计·这一段的验收判定自动撑销·AI 会话不得代写）';
                editBtn.addEventListener('click', () => editPara(row, rowNode));
                let armed = false;
                const delBtn = el('button', { class: 'act-btn act-reject', text: '删段' });
                delBtn.setAttribute('type', 'button');
                delBtn.title = '从件里移除这一段（两下才落盘·写前备份·段序数不补位·`pid` 才是稳定身份）';
                delBtn.addEventListener('click', () => {
                    if (!armed) {
                        armed = true;
                        delBtn.textContent = '确认删这段';
                        return;
                    }
                    removePara(row, false);
                });
                acts.append(editBtn, delBtn);
                meta.append(acts);
                rowNode.append(meta, el('div', { class: css.text, text: row.text }));
                rowNode.addEventListener('keydown', (event) => {
                    if (event.code === 'Space') {
                        event.preventDefault();
                        judge(row, nextState(row.ownState));
                    } else if (event.key === 'e' || event.key === 'E') {
                        event.preventDefault();
                        editPara(row, rowNode);
                    } else if (event.key === 'd' || event.key === 'D') {
                        event.preventDefault();
                        delBtn.click();
                    }
                });
                body.append(rowNode);
            }
        }

        /** 就地改这一段：展开一个 textarea·送出走 `POST /api/para`（带这一段的内容指纹做 `rev`）。 */
        function editPara(row: ProseRowView, rowNode: HTMLElement): void {
            if (rowNode.querySelector(`.${css.edit}`) !== null) {
                return;
            }
            const box = el('div', { class: css.edit });
            const area = document.createElement('textarea');
            area.className = css.editArea;
            area.value = row.text;
            area.spellcheck = false;
            const save = el('button', { class: 'act-btn act-pri', text: '写回这一段' });
            save.setAttribute('type', 'button');
            const cancel = el('button', { class: 'act-btn', text: '取消' });
            cancel.setAttribute('type', 'button');
            /** 收笔：清编辑态，把攒下的那一帧数据画出来（编辑期间 paint() 只接数据不动 DOM）。 */
            const finish = (): void => {
                editing = false;
                if (pendingSlice !== null) {
                    slice = pendingSlice;
                    pendingSlice = null;
                }
                paint();
            };
            cancel.addEventListener('click', () => {
                box.remove();
                finish();
            });
            const send = (force: boolean): void => {
                const text = area.value.trim();
                if (text === '') {
                    ctx.notify('正文不得清空——要删整段用「删段」', 'warn');
                    return;
                }
                void (async () => {
                    const result = await writeVia(
                        ctx,
                        'para',
                        () =>
                            requestApi('POST /api/para', {
                                chapter,
                                pid: row.paraId,
                                text,
                                rev: row.hash,
                                ...(force ? { force: true } : {}),
                            }),
                        {
                            notify: (message, level) => ctx.notify(message, level),
                            forceRetry: () => send(true),
                            reload: () => void loadProse(),
                            anchor: () => rowNode,
                        }
                    );
                    if (result === null) {
                        return;
                    }
                    box.remove();
                    finish();
                    ctx.notify(
                        `第${row.paraIndex}段 已写回（改前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）${
                            result.reviewCleared ? '·这一段的验收判定已自动撑销' : ''
                        }`
                    );
                    await loadProse();
                })();
            };
            save.addEventListener('click', () => send(false));
            box.append(area, save, cancel);
            rowNode.append(box);
            editing = true;
            area.focus();
        }

        /** 删这一段（数组移除·段序数不补位·写前备份）。 */
        function removePara(row: ProseRowView, force: boolean): void {
            void (async () => {
                const result = await writeVia(
                    ctx,
                    'para',
                    () =>
                        requestApi('POST /api/para', {
                            chapter,
                            pid: row.paraId,
                            del: true,
                            rev: row.hash,
                            ...(force ? { force: true } : {}),
                        }),
                    {
                        notify: (message, level) => ctx.notify(message, level),
                        forceRetry: () => removePara(row, true),
                        reload: () => void loadProse(),
                        anchor: () => document.querySelector(`.${css.row}[data-pid="${row.paraId}"]`),
                    }
                );
                if (result === null) {
                    return;
                }
                ctx.notify(
                    `第${row.paraIndex}段 已删（段序数不补位·写前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                );
                await loadProse();
            })();
        }

        const loadProse = async (): Promise<void> => {
            if (chapter === '') {
                return;
            }
            try {
                slice = await Promise.race([
                    ctx.store.loadAs('prose', { chapter, force: true }),
                    timeoutAfter(8000, '取正文超时'),
                ]);
                failure.clear();
                paint();
            } catch (error) {
                slice = null;
                paint();
                failure.show(error instanceof Error ? error.message : String(error));
            }
        };

        const onChapter = ctx.chapter.onChanged((next) => {
            chapter = next;
            void loadProse();
        });

        void (async () => {
            try {
                chapter = await resolveChapter(ctx.store, 'body', ctx.chapter);
                if (chapter === '') {
                    ctx.notify('登记里没有一份带章正文（`{chapter}正文.json`）', 'warn');
                    return;
                }
                await loadProse();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();

        // 切片绑定：这一片变了就重取重画（取数/失效/过期丢弃归 bindSlice）。
        const binding = bindSlice(ctx.store, 'prose', {
            render: () => undefined,
            onInvalidate: () => {
                void loadProse();
            },
        });
        prosePanel.unmount = () => {
            selNote.destroy();
            binding.dispose();
            onChapter();
        };
    },
};

export function createProsePanel(): PanelModule {
    return prosePanel;
}
