/** 批注面板＝本章批注的审查留痕与状态账（旧平台「批注管理窗」在新架构上的对应面·第四条写回链）。
 *  使用时机：导航选到「批注」时挂载；章名清单与其他面板共用同一个选择器（按 `note` 种类列章）。
 *  限制：状态只由负责人在页面上翻（☐→◐→◇→☑／✗·AI 会话不改·§0.8 归属表），正文只由负责人改
 *        （AI 会话在该条的 `replies` 里回方案并署角色名·这里只呈出往来）；
 *        写回带 `rev`＝这一条当前的内容指纹（服务端比现值·不符＝409 并把现值回给页面），
 *        409 后给「已提醒过·仍要写入」那一道钮（强写也在留痕里记一笔）；
 *        改会话绑定在这一屏做（归到绑定会话／退回未绑定·绑定本身在「会话」那屏）；
 *        范围自己选：「全书」或「本章」（默认全书——不拿工作区选中的那一章当约束），筛的是取到的数据不是屏上这一份。 */
import type { NoteRowView, NoteStatus } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { createNoteForm } from '@ui/common/noteCreateForm';
import { makeFilterChip, paintNoteFilters, renderNoteRow, targetKind } from './noteRows';
import { createNoteWrites } from './noteWrites';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { allNotes } from '@ui/common/allNotes';
import { el } from '@ui/common/cells';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

const panel: PanelModule = {
    id: 'notes',
    title: '批注',
    slices: [],
    // 认章：换章自己重取（不靠壳拆屏重挂）
    chapterLocal: true,
    writes: [
        'POST /api/note/status',
        'POST /api/note/edit',
        'POST /api/note',
        'POST /api/note/delete',
        'POST /api/note/bind',
        'POST /api/note/reply',
    ],
    keymap: [
        { keys: 'Space', action: '收口／退回这一条（已收口的打回待处理）' },
        { keys: 'E', action: '就地改这一条的正文' },
        { keys: 'R', action: '在这条下面开／关「回方案」往来框' },
        { keys: 'N', action: '开／关批注录入表单' },
    ],
    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-notes');
        const bar = el('div', 'panel-bar');
        const addBtn = el('button', 'act-btn', '＋加批注');
        addBtn.setAttribute('type', 'button');
        addBtn.title = '手写一条批注（落点可指到段／拍／批／整章／资产档·只页面同源·id＝本章最大值＋1）';
        bar.append(addBtn);
        const failure = createFetchFailure('取不到本章批注', () => void loadNotes());
        bar.append(failure.node);
        const scopeBox = el('div', 'filter-group');
        const statusBox = el('div', 'filter-group');
        const targetBox = el('div', 'filter-group');
        const summary = el('span', 'panel-summary', '加载中…');
        const body = el('div', 'panel-body');
        // 屏头读数＝旧 `00-core.js:202` 那枚胶囊（id 照旧·面板自己填值·十项③）
        const stat = ctx.statHost();
        let diskNum: HTMLElement | null = null;
        if (stat !== null) {
            stat.innerHTML = '<span class="pill">磁盘 <b id="diskcnt">0</b></span>';
            diskNum = stat.querySelector<HTMLElement>('#diskcnt');
        }
        let chapter: string = ctx.chapter.current();
        let statusFilter: NoteStatus | '' = '';
        let targetFilter: string = '';
        /** 范围：全书（默认）／只看工作区当前章。 */
        let scope: 'book' | 'chapter' = 'book';
        let rows: NoteRowView[] = [];

        /** 这一条属于哪一章（全书范围下逐行各说各的章·本章范围就是工作区的那一章）。 */
        const chapterOf = (row: NoteRowView): string => row.chapter || chapter;
        /** 会话引用与「已加入会话」的判定都用这一串（`第18章#78`·右栏与插件同一个口径）。 */
        const noteLabel = (row: NoteRowView): string => `${chapterOf(row)}#${row.id}`;

        const paintChips = (): void => {
            paintNoteFilters({
                statusBox,
                targetBox,
                statusOf: () => statusFilter,
                targetOf: () => targetFilter,
                setStatus: (next) => {
                    statusFilter = next;
                },
                setTarget: (next) => {
                    targetFilter = next;
                },
                repaint: paint,
            });
        };

        /** 范围两枚（全书／本章）：换范围得重取那一圈，不是在屏上这份里筛。 */
        const paintScope = (): void => {
            const chip = (next: 'book' | 'chapter', label: string): HTMLButtonElement =>
                makeFilterChip(
                    label,
                    scope === next,
                    () => {
                        scope = next;
                    },
                    () => {
                        paintScope();
                        void loadNotes();
                    }
                );
            scopeBox.replaceChildren(chip('book', '全书'), chip('chapter', '本章'));
        };

        const paint = (): void => {
            const shown = rows.filter(
                (row) =>
                    (statusFilter === '' || row.status === statusFilter) &&
                    (targetFilter === '' || targetKind(row) === targetFilter)
            );
            body.replaceChildren();
            if (shown.length === 0) {
                body.append(
                    el(
                        'div',
                        'panel-empty',
                        rows.length === 0
                            ? scope === 'book'
                                ? '全书没有批注（各章的批注都算在这一圈里）'
                                : '这一章没有批注（旧平台划选与插件送进来的都落在这件里）'
                            : '这一类没有批注——换一个状态／落点，或把范围切到「全书」。'
                    )
                );
            } else {
                for (const row of shown) {
                    renderNoteRow(
                        body,
                        row,
                        {
                            onFlip: (target, status) => void writes.flip(target, status, false),
                            onEdit: (target, line) => startEdit(target, line),
                            onRemove: (target) => void writes.remove(target, false),
                            onBind: (target) => void writes.bind(target),
                            onReply: (target, by, text) => void writes.reply(target, by, text),
                            // 旧基线批注行上那枚「添加到会话」：这一条递进右栏会话框（发时折成 @ 批注件路径）。
                            onCite: (target) => {
                                ctx.cite(noteLabel(target));
                                paint();
                            },
                            cited: (target) => ctx.cited?.(noteLabel(target)) ?? false,
                        },
                        { showChapter: scope === 'book' }
                    );
                }
            }
            const open = rows.filter((row) => row.open).length;
            const where = scope === 'book' ? '全书' : chapter;
            summary.textContent = `${where} · 批注 ${rows.length} · 未收口 ${open} · 已收口 ${rows.length - open} · 屏上 ${shown.length} 条`;
            if (diskNum !== null) {
                diskNum.textContent = String(rows.length);
            }
        };

        /** 取这一圈批注：范围是「全书」就逐章拼一片、是「本章」就只取工作区那一章（范围只在这里生效）。 */
        async function loadNotes(): Promise<void> {
            summary.textContent = `${scope === 'book' ? '全书' : chapter} · 取批注中…`;
            try {
                const loaded = await Promise.race([
                    scope === 'book'
                        ? allNotes(ctx)
                        : ctx.store.loadAs('notes', { chapter, force: true }).then((slice) => [...slice.rows]),
                    timeoutAfter(
                        scope === 'book' ? 15000 : 8000,
                        scope === 'book' ? '取全书批注超时' : '取本章批注超时'
                    ),
                ]);
                rows = loaded;
                failure.clear();
                paint();
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                failure.show(message);
                ctx.notify(message, 'error');
            }
        }

        /** 五道写回都带着「这一条是哪一章」（全书范围下逐行不同）。 */
        const writes = createNoteWrites({
            ctx,
            chapterOf,
            reload: () => loadNotes(),
            onWriteError: (error, target, retry) =>
                handleWriteFailure(error, {
                    notify: (message, level) => ctx.notify(message, level),
                    forceRetry: () => void retry(),
                    reload: () => void loadNotes(),
                    anchor: () => body.querySelector(`.note-row[data-nid="${target.id}"]`),
                }),
        });

        /** 开／关录入表单（同一个表单实例·收起来不丢已写的字）。 */
        const form = createNoteForm(async (draft) => {
            if (draft.quote === '') {
                ctx.notify('引文不能为空——批注要指到原文里的一句话（划选带进来最快）', 'warn');
                return false;
            }
            try {
                // 判 2：新建是往这份批注件里追加·锁＝件的现值指纹（本屏已取过·从 store 拿）。
                const notesRev = (await ctx.store.loadAs('notes', { chapter })).rev;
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
                ctx.notify(`批注 #${result.note.id} 已落盘（新建只页面同源·id＝本章最大值＋1）`);
                await loadNotes();
                return true;
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                return false;
            }
        });
        addBtn.addEventListener('click', () => {
            if (form.node.parentElement !== null) {
                form.node.remove();
                return;
            }
            wrap.insertBefore(form.node, body);
            form.focus();
        });

        /** 这一圈重取（范围是全书就重拼全书）；范围／章换了也走这一条。 */
        //

        function startEdit(row: NoteRowView, line: HTMLElement): void {
            if (line.querySelector('.note-edit') !== null) {
                return;
            }
            const box = el('div', 'note-edit');
            const area = document.createElement('textarea');
            area.rows = 3;
            area.value = row.comment;
            const save = el('button', 'act-btn', '保存正文');
            save.setAttribute('type', 'button');
            const cancel = el('button', 'act-btn act-clear', '取消');
            cancel.setAttribute('type', 'button');
            cancel.addEventListener('click', () => box.remove());
            save.addEventListener('click', () => {
                void writes.edit(row, area.value, false).then((ok) => {
                    if (ok) {
                        box.remove();
                    }
                });
            });
            area.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    box.remove();
                } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    save.click();
                }
            });
            box.append(area, save, cancel);
            line.append(box);
            area.focus();
        }

        const onChapter = ctx.chapter.onChanged((next) => {
            chapter = next;
            void loadNotes();
        });
        paintChips();
        paintScope();
        void (async () => {
            try {
                chapter = await resolveChapter(ctx.store, 'note', ctx.chapter);
                await loadNotes();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();
        const unsubscribe = ctx.store.subscribe('notes', () => {
            void loadNotes();
        });
        panel.unmount = () => {
            unsubscribe();
            onChapter();
        };
        host.append(wrap);
        wrap.append(bar, scopeBox, statusBox, targetBox, summary, body);
    },
};

export function createNotesPanel(): PanelModule {
    return panel;
}
