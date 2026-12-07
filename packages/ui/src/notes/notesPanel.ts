/** 批注面板＝本章批注的审查留痕与状态账（旧平台「批注管理窗」在新架构上的对应面·第四条写回链）。
 *  使用时机：导航选到「批注」时挂载；章名清单与其他面板共用同一个选择器（按 `note` 种类列章）。
 *  限制：状态只由负责人在页面上翻（☐→◐→◇→☑／✗·AI 会话不改·§0.8 归属表），正文只由负责人改
 *        （AI 会话在该条的 `replies` 里回方案并署角色名·这里只呈出往来）；
 *        写回带 `rev`＝这一条当前的内容指纹（服务端比现值·不符＝409 并把现值回给页面），
 *        409 后给「已提醒过·仍要写入」那一道钮（强写也在留痕里记一笔）；
 *        改会话绑定在这一屏做（归到绑定会话／退回未绑定·绑定本身在「会话」那屏）；
 *        范围自己选：「全书」或「本章」（默认全书——不拿工作区选中的那一章当约束），筛的是取到的数据不是屏上这一份；
 *        屏头读数胶囊已换成「删除当前结果」钮（作者 2026-12-03 提）：删的是当前筛选圈里的全部批注，两下确认才落盘。 */
import type { NoteRowView, NoteStatus } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import * as nr from '@ui/common/noteRows.css';
import { createFilterMenu } from './filterMenu';
import * as css from '@ui/notes/notes.css';
import { expandReplies, renderNoteRow, statusFilters, targetFilters, targetKind } from '@ui/common/noteRows';
import { createNoteWrites } from '@ui/common/noteWrites';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { allNotes } from '@ui/common/allNotes';
import { el } from '@ui/runtime/dom';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import * as ds from '@ui/design-system/pill.css';

const panel: PanelModule = {
    id: 'notes',
    surface: 'content',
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
        const wrap = el('div', { class: css.panel });
        const filterRow = el('div', { class: css.filterRow });
        const failure = createFetchFailure('取不到批注', () => void loadNotes());
        const summary = el('span', { class: css.summary });
        summary.hidden = true;
        // 原来这一位是「全书 · 批注 31 · 未收口 31 · 已收口 0 · 屏上 31 条」读数胶囊（作者 2026-12-03 提：换成钮）。
        const delBtn = el<HTMLButtonElement>('button', { class: `act-btn ${css.delBtn}`, text: '删除当前结果' });
        delBtn.setAttribute('type', 'button');
        const body = el('div', { class: css.body });
        // 屏头读数＝旧 `00-core.js:202` 那枚胶囊（id 照旧·面板自己填值·十项③）
        const stat = ctx.statHost();
        let diskNum: HTMLElement | null = null;
        if (stat !== null) {
            stat.innerHTML = `<span class="${ds.pill}">磁盘 <b id="diskcnt">0</b></span>`;
            diskNum = stat.querySelector<HTMLElement>('#diskcnt');
        }
        let chapter: string = ctx.chapter.current();
        let statusFilter: NoteStatus | '' = '';
        let targetFilter: string = '';
        /** 范围：全书（默认）／只看工作区当前章。 */
        let scope: 'book' | 'chapter' = 'book';
        let rows: NoteRowView[] = [];
        /** 屏上这一圈（状态／落点筛过的）：「删除当前结果」删的就是这一串。 */
        let delSet: NoteRowView[] = [];
        /** 上膁与否（第一下点过＝true）。切范围／状态／落点与批删跑完都清零——
         *  不拿「圈＋条数」比对判上膛：切走再切回同一圈会把旧的膁复活（实测：一下点下去就删了）。 */
        let armed = false;
        /** 上膁时的那一圈（范围／筛选／条数一变就不对账·只为第二下点下去时删对了那一串）。 */
        let armedKey = '';
        /** 批删在跑：切片事件来一阵先压住，跑完统一重取一次（不然每条都拼一遍全书）。 */
        let batching = false;

        /** 这一条属于哪一章（全书范围下逐行各说各的章·本章范围就是工作区的那一章）。 */
        const chapterOf = (row: NoteRowView): string => row.chapter || chapter;
        /** 会话引用与「已加入会话」的判定都用这一串（`第18章#78`·右栏与插件同一个口径）。 */
        const noteLabel = (row: NoteRowView): string => `${chapterOf(row)}#${row.id}`;

        /** 三枚折叠选择（范围／状态／落点）：栏头就这一行，换一枚只看它自己的代价。 */
        const menus = [
            createFilterMenu({
                head: '范围',
                options: () => [
                    { value: 'book', label: '全书' },
                    { value: 'chapter', label: '本章' },
                ],
                current: () => scope,
                pick: (next) => {
                    scope = next === 'chapter' ? 'chapter' : 'book';
                    armed = false;
                    armedKey = '';
                    paintMenus();
                    void loadNotes();
                },
            }),
            createFilterMenu({
                head: '状态',
                options: () => statusFilters.map((value) => ({ value, label: value === '' ? '全部状态' : value })),
                current: () => statusFilter,
                pick: (next) => {
                    statusFilter = next as NoteStatus | '';
                    armed = false;
                    armedKey = '';
                    paintMenus();
                    paint();
                },
            }),
            createFilterMenu({
                head: '落点',
                options: () => targetFilters.map(([value, label]) => ({ value, label })),
                current: () => targetFilter,
                pick: (next) => {
                    targetFilter = next;
                    armed = false;
                    armedKey = '';
                    paintMenus();
                    paint();
                },
            }),
        ];

        const paintMenus = (): void => {
            for (const menu of menus) {
                menu.paint();
            }
        };

        const setOf = (where: string, n: number): string => `${where}|${statusFilter}|${targetFilter}|${n}`;

        /** 钮上那一行字：上膁＝「确认删?」（朱印态）·没得删＝disabled（不让人对着没反应的钮白点）。 */
        const paintDel = (n: number): void => {
            const onArmed = armed && n > 0 && armedKey === setOf(scope === 'book' ? '全书' : chapter, n);
            delBtn.classList.toggle('act-pri', onArmed);
            delBtn.disabled = n === 0;
            if (n === 0) {
                delBtn.textContent = '删除当前结果';
                delBtn.title = '屏上没有批注，没有可删的';
            } else if (onArmed) {
                delBtn.textContent = '确认删?';
                delBtn.title = `再点一次就把屏上这 ${n} 条批注全从件里摘掉（写前逐章备份·可从备份拿回）`;
            } else {
                delBtn.textContent = `删除当前结果 ${n} 条`;
                delBtn.title = '把当前筛选圈里的批注全部从件里摘掉（写前逐章备份·可从备份拿回）';
            }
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
                    el('div', {
                        class: css.empty,
                        text:
                            rows.length === 0
                                ? scope === 'book'
                                    ? '全书没有批注（各章的批注都算在这一圈里）'
                                    : '这一章没有批注（旧平台划选与插件送进来的都落在这件里）'
                                : '这一类没有批注——换一个状态／落点，或把范围切到「全书」。',
                    })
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
                            onReply: (target, by, text) => {
                                // 新回的那一条让人看得见（写完后重画会把它再收起来就白写了）。
                                expandReplies(target);
                                void writes.reply(target, by, text);
                            },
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
            delSet = shown;
            summary.hidden = true;
            summary.textContent = '';
            paintDel(shown.length);
            if (diskNum !== null) {
                diskNum.textContent = String(rows.length);
            }
        };

        /** 「删除当前结果」（作者 2026-12-03 提）：两下确认——第一下只上膁（钮换「确认删?」），第二下才落盘。
         *  逐条走现成 `POST /api/note/delete`（带条目指纹·写前备份·会话引用顺手摘）；中途 409 即停。 */
        delBtn.addEventListener('click', () => {
            if (batching || delSet.length === 0) {
                return;
            }
            const key = setOf(scope === 'book' ? '全书' : chapter, delSet.length);
            if (!armed || armedKey !== key) {
                armed = true;
                armedKey = key;
                paintDel(delSet.length);
                ctx.notify(
                    `再点一次「确认删?」就把当前结果里这 ${delSet.length} 条批注全摘掉（写前逐章备份·可从备份拿回）`,
                    'warn'
                );
                return;
            }
            armed = false;
            armedKey = '';
            void runBatchDelete(delSet);
        });

        /** 批删：钮上报进度（屏上一排批注连着摘掉·不让人对着没反应的钮白等），跑完统一重取一次。 */
        async function runBatchDelete(targets: readonly NoteRowView[]): Promise<void> {
            batching = true;
            delBtn.disabled = true;
            delBtn.classList.remove('act-pri');
            delBtn.textContent = '正在删…';
            const out = await writes.removeMany(
                targets,
                false,
                (target) => body.querySelector(`.${nr.noteRow}[data-nid="${target.id}"]`) ?? body
            );
            if (out.stopped !== '') {
                ctx.notify(`批删没跑完：${out.stopped}`, 'error');
            }
            if (out.done > 0) {
                ctx.notify(`当前结果里 ${out.done} 条批注已摘掉（写前逐章备份·可从备份拿回）`);
            }
            batching = false;
            await loadNotes();
        }

        /** 取这一圈批注：范围是「全书」就逐章拼一片、是「本章」就只取工作区那一章（范围只在这里生效）。 */
        async function loadNotes(): Promise<void> {
            summary.hidden = false;
            summary.textContent = '取批注中…';
            delBtn.disabled = true;
            delBtn.textContent = '取批注中…';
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
                delBtn.disabled = false;
                paintDel(delSet.length);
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
                    anchor: () => body.querySelector(`.${nr.noteRow}[data-nid="${target.id}"]`),
                }),
        });

        /** 开／关录入表单那一套随「＋加批注」钮一起撤了（负责人 2026-11-24：批注只由划词起） */

        function startEdit(row: NoteRowView, line: HTMLElement): void {
            if (line.querySelector(`.${nr.noteEdit}`) !== null) {
                return;
            }
            const box = el('div', { class: nr.noteEdit });
            const area = document.createElement('textarea');
            area.rows = 3;
            area.value = row.comment;
            const save = el('button', { class: 'act-btn', text: '保存正文' });
            save.setAttribute('type', 'button');
            const cancel = el('button', { class: 'act-btn act-clear', text: '取消' });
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
        void (async () => {
            try {
                chapter = await resolveChapter(ctx.store, 'note', ctx.chapter);
                await loadNotes();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();
        const unsubscribe = ctx.store.subscribe('notes', () => {
            if (batching) {
                return; // 批删每摘一条都发一次切片事件：压住，runBatchDelete 跑完统一重取
            }
            void loadNotes();
        });
        panel.unmount = () => {
            unsubscribe();
            onChapter();
            for (const menu of menus) {
                menu.destroy();
            }
        };
        for (const menu of menus) {
            filterRow.append(menu.node);
        }
        filterRow.append(failure.node, summary, delBtn);
        wrap.append(filterRow, body);
        paintMenus();
        host.append(wrap);
    },
};

export function createNotesPanel(): PanelModule {
    return panel;
}
