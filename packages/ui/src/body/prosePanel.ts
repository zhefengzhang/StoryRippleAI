/** 正文面板＝逐段审查（旧平台「正文窗」在新壳上的对应面·一段一行·全文可读可划选）。
 *  使用时机：导航选到「正文」时挂载；章名清单由 `GET /api/chapters` 由登记与盘上文件对平生成（章号不写死）。
 *  限制：只呈读数不作结论——验收判定与「这章算不算好」归负责人（§0.2）；写回只走契约登记的
 *        `POST /api/review`（这一段判定）与 `POST /api/note`（划选起批注·只页面同源）；
 *        文案与悬停格式来自 `common/cells`（与剧情面共用一份·界面不得各写一份）；
 *        全文摊开是为了「读得下去、划得中」——早先按表格列截断到 28 字，读一段要看两屏，审查用不了。 */
import type { ProseRowView, ProseSlice } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { createNoteForm } from '@ui/common/noteCreateForm';
import type { NoteDraft, NoteFormHandle } from '@ui/common/noteCreateForm';
import {
    el,
    judgeButton,
    nextState,
    noteCountCell,
    reviewStateCell,
    sourceLabels,
    stateLabels,
} from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 一行的「指纹」读数：现算与件里 `h` 是否同一把尺（漂移＝数据件自带的指纹过时）。 */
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
    const node = el('span', 'cell-ok', `指纹同 ${row.hash}`);
    node.title = `现算与件里 h 一致：${row.hash}`;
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
        if (current instanceof HTMLElement && current.classList.contains('prose-row')) {
            return current;
        }
        current = current.parentElement;
    }
    return null;
}

import { handleWriteFailure } from '@ui/common/conflictBar';

const prosePanel: PanelModule = {
    id: 'prose',
    title: '正文',
    slices: ['chapters'],
    // 认章：换章自己重取（不靠壳拆屏重挂）
    chapterLocal: true,
    writes: ['POST /api/review', 'POST /api/note', 'POST /api/para'],
    keymap: [
        { keys: 'Space（段焦点）', action: '翻这一段的判定：无→通过→退回→撑销' },
        { keys: 'E（段焦点）', action: '就地改这一段正文（写回前带段指纹·改后重算指纹与章级统计）' },
        { keys: 'D（段焦点）', action: '删这一段（两下才落盘·写前备份）' },
        { keys: '划选段里的文字', action: '起批注表单（引文与上下文自动带上·落点＝这一段）' },
    ],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-prose');
        const bar = el('div', 'panel-bar');
        const summary = el('span', 'panel-summary');
        const failure = createFetchFailure('取不到这一章的正文', () => void loadProse());
        bar.append(failure.node, summary);
        const hint = el('div', 'prose-hint', '划选段里的文字就能起批注；点一段后按 Space 翻这一段的判定。');
        const body = el('div', 'panel-body');
        wrap.append(bar, hint, body);
        host.append(wrap);
        // 屏头读数＝旧 `00-core.js:199` 那枚胶囊（id 照旧·面板自己填值·十项③）
        const stat = ctx.statHost();
        let paraNum: HTMLElement | null = null;
        if (stat !== null) {
            stat.innerHTML = '<span class="pill">段落 <b id="ppcount">—</b></span>';
            paraNum = stat.querySelector<HTMLElement>('#ppcount');
        }

        let chapter: string = '';
        let slice: ProseSlice | null = null;
        let form: NoteFormHandle | null = null;

        /** 写一条判定（带这一段的实体指纹·两个标签页不互相盖·409 走共用冲突提示条）。 */
        const judge = (row: ProseRowView, state: 'ok' | 'no' | ''): void => {
            const body = { chapter, kind: 'para' as const, ident: row.paraId, state, rev: row.hash };
            const send = (force: boolean): void => {
                void requestApi('POST /api/review', force ? { ...body, force: true } : body)
                    .then(() => loadProse())
                    .catch((error: unknown) => {
                        handleWriteFailure(error, {
                            notify: (message, level) => ctx.notify(message, level),
                            forceRetry: () => send(true),
                            reload: () => void loadProse(),
                            anchor: () => null,
                        });
                    });
            };
            send(false);
        };

        /** 提交表单里那条批注（落点已由划选填好·也可手改）。 */
        async function submitNote(draft: NoteDraft): Promise<boolean> {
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
                    beatId: draft.beatId,
                    sceneId: draft.sceneId,
                    path: draft.path,
                    pid: draft.pid,
                    ...(draft.paraId === undefined ? {} : { paraId: draft.paraId }),
                    rev: notesRev,
                });
                ctx.notify(
                    `批注 #${result.note.id} 已落盘（只页面同源·这一段多了 ${result.note.open ? '一条未收口' : '一条'}）`
                );
                await loadProse();
                return true;
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                return false;
            }
        }

        /** 划选后开表单：引文、上下文与落点都按这一段填好。 */
        function openNoteAt(rowNode: HTMLElement, quote: string): void {
            if (form === null) {
                form = createNoteForm(submitNote);
            }
            const full = rowNode.querySelector('.prose-text')?.textContent ?? '';
            const at = full.indexOf(quote);
            const prefix = at > 0 ? full.slice(Math.max(0, at - 30), at) : '';
            const suffix = at >= 0 ? full.slice(at + quote.length, at + quote.length + 30) : '';
            if (form.node.parentElement === null) {
                wrap.insertBefore(form.node, body);
            }
            form.setTarget('para', rowNode.dataset.pid ?? '');
            form.setQuote(quote, prefix, suffix);
            form.focus();
        }

        body.addEventListener('mouseup', () => {
            const selection = window.getSelection();
            const quote = selection === null ? '' : selection.toString().trim();
            if (quote === '' || selection === null) {
                return;
            }
            const rowNode = rowOfNode(selection.anchorNode);
            if (rowNode === null) {
                return;
            }
            openNoteAt(rowNode, quote);
        });

        function paint(): void {
            if (slice === null) {
                body.replaceChildren(
                    el('div', 'panel-empty', '取这一章的正文中…（每段指纹现算·验收生效态也是现切的）')
                );
                return;
            }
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
            if (paraNum !== null) {
                paraNum.textContent = String(slice.rows.length);
            }
            body.replaceChildren();
            if (slice.rows.length === 0) {
                body.append(el('div', 'panel-empty', '这一章还没有正文段（正文件里没有段落）'));
                return;
            }
            for (const row of slice.rows) {
                const rowNode = el('div', 'prose-row');
                rowNode.tabIndex = 0;
                rowNode.dataset.pid = row.paraId;
                const meta = el('div', 'prose-meta');
                meta.append(
                    el('span', 'prose-no', `¶${row.paraIndex} · ${row.paraId} · ${row.text.length} 字`),
                    hashCell(row),
                    reviewStateCell({ ...row, lockedHash: row.reviewLockedHash }),
                    noteCountCell(row.openNoteCount, row.closedNoteCount),
                    el('span', 'cell-note', row.beatId === null ? '无拍锚' : `锚 ${row.beatId}`)
                );
                const acts = el('div', 'prose-acts');
                acts.append(judgeButton(row.ownState, '这一段', judgeTitle(row), (state) => judge(row, state)));
                const editBtn = el('button', 'act-btn', '改正文');
                editBtn.setAttribute('type', 'button');
                editBtn.title =
                    '就地改这一段（只页面同源·带段内容指纹做 409·改后重算指纹与章级统计·这一段的验收判定自动撑销·AI 会话不得代写）';
                editBtn.addEventListener('click', () => editPara(row, rowNode));
                let armed = false;
                const delBtn = el('button', 'act-btn act-reject', '删段');
                delBtn.setAttribute('type', 'button');
                delBtn.title = '从件里移除这一段（两下才落盘·写前备份·¶ 序数不补位·`pid` 才是稳定身份）';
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
                rowNode.append(meta, el('div', 'prose-text', row.text));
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
            if (rowNode.querySelector('.prose-edit') !== null) {
                return;
            }
            const box = el('div', 'prose-edit');
            const area = document.createElement('textarea');
            area.className = 'prose-edit-area';
            area.value = row.text;
            area.spellcheck = false;
            const save = el('button', 'act-btn act-pri', '写回这一段');
            save.setAttribute('type', 'button');
            const cancel = el('button', 'act-btn', '取消');
            cancel.setAttribute('type', 'button');
            cancel.addEventListener('click', () => box.remove());
            const send = (force: boolean): void => {
                const text = area.value.trim();
                if (text === '') {
                    ctx.notify('正文不得清空——要删整段用「删段」', 'warn');
                    return;
                }
                void requestApi('POST /api/para', {
                    chapter,
                    pid: row.paraId,
                    text,
                    rev: row.hash,
                    ...(force ? { force: true } : {}),
                })
                    .then((result) => {
                        box.remove();
                        ctx.notify(
                            `¶${row.paraIndex} 已写回（改前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）${
                                result.reviewCleared ? '·这一段的验收判定已自动撑销' : ''
                            }`
                        );
                        return loadProse();
                    })
                    .catch((error: unknown) => {
                        handleWriteFailure(error, {
                            notify: (message, level) => ctx.notify(message, level),
                            forceRetry: () => send(true),
                            reload: () => void loadProse(),
                            anchor: () => rowNode,
                        });
                    });
            };
            save.addEventListener('click', () => send(false));
            box.append(area, save, cancel);
            rowNode.append(box);
            area.focus();
        }

        /** 删这一段（数组移除·¶ 序数不补位·写前备份）。 */
        function removePara(row: ProseRowView, force: boolean): void {
            void requestApi('POST /api/para', {
                chapter,
                pid: row.paraId,
                del: true,
                rev: row.hash,
                ...(force ? { force: true } : {}),
            })
                .then((result) => {
                    ctx.notify(
                        `¶${row.paraIndex} 已删（¶ 序数不补位·写前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                    );
                    return loadProse();
                })
                .catch((error: unknown) => {
                    handleWriteFailure(error, {
                        notify: (message, level) => ctx.notify(message, level),
                        forceRetry: () => removePara(row, true),
                        reload: () => void loadProse(),
                        anchor: () => document.querySelector(`.prose-row[data-pid="${row.paraId}"]`),
                    });
                });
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

        const unsubscribe = ctx.store.subscribe('prose', () => {
            void loadProse();
        });
        prosePanel.unmount = () => {
            unsubscribe();
            onChapter();
        };
    },
};

export function createProsePanel(): PanelModule {
    return prosePanel;
}
