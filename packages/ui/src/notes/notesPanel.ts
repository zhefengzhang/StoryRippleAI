/** 批注面板＝本章批注的审查留痕与状态账（旧平台「批注管理窗」在新架构上的对应面·第四条写回链）。
 *  使用时机：导航选到「批注」时挂载；章名清单与其他面板共用同一个选择器（按 `note` 种类列章）。
 *  限制：状态只由负责人在页面上翻（☐→◐→◇→☑／✗·AI 会话不改·§0.8 归属表），正文只由负责人改
 *        （AI 会话在该条的 `replies` 里回方案并署角色名·这里只呈出往来）；
 *        写回带 `rev`＝这一条当前的内容指纹（服务端比现值·不符＝409 并把现值回给页面），
 *        409 后给「已提醒过·仍要写入」那一道钮（强写也在留痕里记一笔）；
 *        改会话绑定在这一屏做（归到绑定会话／退回未绑定·绑定本身在「会话」那屏）。 */
import type { NoteRowView, NoteStatus, SessionsSlice } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { createNoteForm } from '@ui/common/noteCreateForm';
import { renderNoteRow, targetKind } from './noteRows';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { el } from '@ui/common/cells';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 五态的中文就是枚举值本身（数据件里存的是带符号的中文·界面照呈）。 */
const statusFilters: readonly (NoteStatus | '')[] = ['', '☐ 待处理', '◐ 处理中', '◇ 已改待复核', '☑ 验收', '✗ 驳回'];

const targetFilters: readonly (readonly [string, string])[] = [
    ['', '全部落点'],
    ['beat', '拍'],
    ['scene', '批'],
    ['chapter', '整章'],
    ['para', '¶段落'],
    ['asset', '资产档'],
];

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
        let rows: NoteRowView[] = [];

        const chip = (label: string, on: boolean, onPick: () => void, group: HTMLElement): void => {
            const button = el('button', on ? 'filter-chip active' : 'filter-chip', label);
            button.setAttribute('type', 'button');
            button.addEventListener('click', () => {
                onPick();
                paint();
            });
            group.append(button);
        };

        const paintChips = (): void => {
            statusBox.replaceChildren();
            targetBox.replaceChildren();
            for (const value of statusFilters) {
                chip(
                    value === '' ? '全部状态' : value,
                    statusFilter === value,
                    () => {
                        statusFilter = value;
                    },
                    statusBox
                );
            }
            for (const [value, label] of targetFilters) {
                chip(
                    label,
                    targetFilter === value,
                    () => {
                        targetFilter = value;
                    },
                    targetBox
                );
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
                    el(
                        'div',
                        'panel-empty',
                        rows.length === 0
                            ? '这一章没有批注（旧平台划选与插件送进来的都落在这件里）'
                            : '这一类没有批注。'
                    )
                );
            } else {
                for (const row of shown) {
                    renderNoteRow(body, row, {
                        onFlip: (target, status) => void flip(target, status, false),
                        onEdit: (target, line) => startEdit(target, line),
                        onRemove: (target) => void removeNote(target, false),
                        onBind: (target) => void bindRow(target),
                        onReply: (target, by, text) => void replyRow(target, by, text),
                    });
                }
            }
            const open = rows.filter((row) => row.open).length;
            summary.textContent = `${chapter} · 批注 ${rows.length} · 未收口 ${open} · 已收口 ${rows.length - open} · 屏上 ${shown.length} 条`;
            if (diskNum !== null) {
                diskNum.textContent = String(rows.length);
            }
        };

        async function loadNotes(): Promise<void> {
            summary.textContent = `${chapter} · 取批注中…`;
            try {
                const slice = await Promise.race([
                    ctx.store.loadAs('notes', { chapter, force: true }),
                    timeoutAfter(8000, '取本章批注超时'),
                ]);
                rows = slice.rows;
                failure.clear();
                paint();
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                failure.show(message);
                ctx.notify(message, 'error');
            }
        }

        async function flip(row: NoteRowView, status: NoteStatus, force: boolean): Promise<void> {
            try {
                const result = await requestApi('POST /api/note/status', {
                    chapter,
                    id: row.id,
                    status,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                });
                ctx.notify(
                    `批注 #${row.id} → ${status}（状态只由负责人翻·写前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                );
                await loadNotes();
            } catch (error) {
                handleWriteError(error, row, () => flip(row, status, true));
            }
        }

        /** 提一笔正文改写（返回是否写成·`force`＝已提醒过仍要写）。 */
        async function submitEdit(row: NoteRowView, text: string, force: boolean): Promise<boolean> {
            try {
                const result = await requestApi('POST /api/note/edit', {
                    chapter,
                    id: row.id,
                    text,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                });
                ctx.notify(
                    `批注 #${row.id} 的正文已写回（正文只由负责人改·改前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                );
                await loadNotes();
                return true;
            } catch (error) {
                handleWriteError(error, row, () => submitEdit(row, text, true));
                return false;
            }
        }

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
        let armedRemove: string = '';
        addBtn.addEventListener('click', () => {
            if (form.node.parentElement !== null) {
                form.node.remove();
                return;
            }
            wrap.insertBefore(form.node, body);
            form.focus();
        });

        /** 删一条（两下才落盘·409 走同一道冲突条）。 */
        async function removeNote(row: NoteRowView, force: boolean): Promise<void> {
            if (!force && armedRemove !== String(row.id)) {
                armedRemove = String(row.id);
                ctx.notify(`再点一次「删除」才真的摘掉批注 #${row.id}（写前会备份）`, 'warn');
                return;
            }
            armedRemove = '';
            try {
                const result = await requestApi('POST /api/note/delete', {
                    chapter,
                    id: row.id,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                });
                ctx.notify(`批注 #${row.id} 已从件里摘掉（还剩 ${result.left} 条·写前已备份）`);
                await loadNotes();
            } catch (error) {
                handleWriteError(error, row, () => removeNote(row, true));
            }
        }

        /** 平台当前绑定的会话（按需取会话分区切片·绑定本身在「会话」那屏做）。 */
        async function boundSession(): Promise<{ sid: string; stit: string; srole: string }> {
            const loaded = (await ctx.store.load('sessions')) as SessionsSlice;
            if (loaded.bound === '') {
                return { sid: '', stit: '', srole: '' };
            }
            for (const row of loaded.rows) {
                if (row.sid === loaded.bound) {
                    return { sid: row.sid, stit: row.title === '' ? row.sid : row.title, srole: row.role };
                }
            }
            return { sid: loaded.bound, stit: loaded.bound, srole: '' };
        }

        /** 归到绑定会话／退回未绑定（只页面同源·写的是批注件里的 `sid/stit/srole`）。 */
        /** 追加一条方案往来（只追加·不盖别人的回复·旧基线 `POST /api/notes/reply` 同口径）。 */
        async function replyRow(row: NoteRowView, by: string, text: string): Promise<void> {
            try {
                const result = await requestApi('POST /api/note/reply', {
                    chapter,
                    noteId: row.id,
                    by,
                    text,
                    // 判 2：往来只动这一条条目·锁＝条目指纹（与状态／正文／删除同一把尺）。
                    rev: row.h,
                });
                ctx.notify(
                    `批注 #${row.id} 已回一条（rid ${result.reply.rid}·署名 ${by}·写前已备份 ${
                        result.backupRel === '' ? '无' : result.backupRel
                    }）`
                );
                await loadNotes();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        }

        async function bindRow(row: NoteRowView): Promise<void> {
            let bound: { sid: string; stit: string; srole: string };
            try {
                bound = await boundSession();
            } catch (error) {
                ctx.notify(`取不到会话分区：${error instanceof Error ? error.message : String(error)}`, 'error');
                return;
            }
            if (row.sid === '' && bound.sid === '') {
                ctx.notify('没有可归的会话——先去「会话」那屏把一个会话绑成当前会话', 'warn');
                return;
            }
            const target = row.sid === '' ? bound : { sid: '', stit: '', srole: '' };
            try {
                const result = await requestApi('POST /api/note/bind', {
                    chapter,
                    ids: [row.id],
                    sid: target.sid,
                    stit: target.stit,
                    srole: target.srole,
                });
                ctx.notify(
                    row.sid === ''
                        ? `批注 #${row.id} 已归到「${target.stit}」的分区（写前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
                        : `批注 #${row.id} 已退回未绑定（写前已备份）`
                );
                ctx.store.invalidate(['sessions']);
                await loadNotes();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        }

        function handleWriteError(error: unknown, row: NoteRowView, forceRetry: () => Promise<unknown>): void {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => void forceRetry(),
                reload: () => void loadNotes(),
                anchor: () => body.querySelector(`.note-row[data-nid="${row.id}"]`),
            });
        }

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
                void submitEdit(row, area.value, false).then((ok) => {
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
        wrap.append(bar, statusBox, targetBox, summary, body);
    },
};

export function createNotesPanel(): PanelModule {
    return panel;
}
