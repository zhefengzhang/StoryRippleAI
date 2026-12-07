/** 批注的写回（翻状态／改正文／删／批量删当前结果／回方案／改绑）＝只发请求、带锁、失败走共用冲突条。
 *  使用时机：批注面板（`notes/notesPanel.ts`）与台面正文面的待批注窗（`desk/deskNoteSheet.ts`）上那一排钮都走这一份；
 *            调用侧只管取数、筛与画。
 *  为什么在 `common/`：写回协议（锁、409、两下删除）只该有一把尺，两个屏共用就不能各写一份（§十七 1·面板不引兄弟面板）。
 *  限制：`chapter` 一律由行自己带（`row.chapter`）——批注面板现在能看「全书」，逐行各说各的章，
 *        不能拿工作区选中的那一章当所有行的章（写错章＝写到别人那份件上去）；
 *        写回都带 `rev`＝这一条当前的内容指纹（服务端比现值·不符＝409 并把现值回给页面）；
 *        删成功之后顺手把右栏会话框里那条引用摘掉（`ctx.uncite()`·不摘就是发出去指到一条不存在的批注）。
 *        批删逐条串行（每删一条服务端写一次件、备份一次）·中途 409 即停，不拿旧指纹硬删后面的。 */
import type { NoteRowView, NoteStatus, SessionsSlice } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { writeVia, writeViaClassified } from '@ui/common/writeButton';
import type { WriteFailureHandlers } from '@ui/common/conflictBar';
import { requestApi } from '@ui/common/requestApi';

export interface NoteWriteDeps {
    ctx: UiContext;
    /** 这一条属于哪一章（行自己带·兜底到工作区那一章）。 */
    chapterOf(row: NoteRowView): string;
    /** 写完之后重取这一圈（范围是全书就重拼全书）。 */
    reload(): Promise<void>;
}

export interface NoteWrites {
    /** 翻状态（☐→◐→◇→☑／✗·状态只由负责人翻）。 */
    flip(row: NoteRowView, status: NoteStatus, force: boolean): Promise<void>;
    /** 改正文（返回是否写成）。 */
    edit(row: NoteRowView, text: string, force: boolean): Promise<boolean>;
    /** 删这一条（两下才落盘）。 */
    remove(row: NoteRowView, force: boolean): Promise<void>;
    /** 批量删当前查询结果里的全部（逐条走同一道删除·锁＝条目指纹）。
     *  两下确认由调用侧把（钮上膁）；这里只负责落盘：一条被别处改过（409）就停——
     *  重取之后的「当前结果」可能已不是批的那一圈，不拿旧指纹硬删后面的；
     *  `anchorFor`＝冲突条插到哪（不给就挂页尾·调用侧一般给屏上列表容器）。 */
    removeMany(
        rows: readonly NoteRowView[],
        force: boolean,
        anchorFor?: (row: NoteRowView) => Element | null
    ): Promise<{ done: number; stopped: string }>;
    /** 追加一条方案往来。 */
    reply(row: NoteRowView, by: string, text: string): Promise<void>;
    /** 归到绑定会话／退回未绑定。 */
    bind(row: NoteRowView): Promise<void>;
}

export function createNoteWrites(deps: NoteWriteDeps): NoteWrites {
    const { ctx } = deps;
    /** 等第二下的那一条（删）——换了行就重新起算。 */
    let armedRemove = '';

    /** 这一条的会话引用标签（右栏与插件同一个口径：`第18章#78`）。 */
    const labelOf = (row: NoteRowView): string => `${deps.chapterOf(row)}#${row.id}`;

    async function flip(row: NoteRowView, status: NoteStatus, force: boolean): Promise<void> {
        const result = await writeVia(
            ctx,
            'note',
            () =>
                requestApi('POST /api/note/status', {
                    chapter: deps.chapterOf(row),
                    id: row.id,
                    status,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                }),
            writeHandlers(row, () => flip(row, status, true)),
            { onSettled: () => void deps.reload() }
        );
        if (result === null) {
            return;
        }
        ctx.notify(
            `批注 #${row.id} → ${status}（状态只由负责人翻·写前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
        );
        await deps.reload();
    }

    async function edit(row: NoteRowView, text: string, force: boolean): Promise<boolean> {
        const result = await writeVia(
            ctx,
            'note',
            () =>
                requestApi('POST /api/note/edit', {
                    chapter: deps.chapterOf(row),
                    id: row.id,
                    text,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                }),
            writeHandlers(row, () => edit(row, text, true)),
            { onSettled: () => void deps.reload() }
        );
        if (result === null) {
            return false;
        }
        ctx.notify(
            `批注 #${row.id} 的正文已写回（正文只由负责人改·改前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）`
        );
        await deps.reload();
        return true;
    }

    async function remove(row: NoteRowView, force: boolean): Promise<void> {
        if (!force && armedRemove !== String(row.id)) {
            armedRemove = String(row.id);
            ctx.notify(`再点一次「删除」才真的摘掉批注 #${row.id}（写前会备份）`, 'warn');
            return;
        }
        armedRemove = '';
        const result = await writeVia(
            ctx,
            'note',
            () =>
                requestApi('POST /api/note/delete', {
                    chapter: deps.chapterOf(row),
                    id: row.id,
                    rev: row.h,
                    ...(force ? { force: true } : {}),
                }),
            writeHandlers(row, () => remove(row, true)),
            { onSettled: () => void deps.reload() }
        );
        if (result === null) {
            return;
        }
        const dropped = ctx.uncite?.(labelOf(row)) ?? false;
        ctx.notify(
            `批注 #${row.id} 已从件里摘掉（还剩 ${result.left} 条·写前已备份）${dropped ? '·会话引用里也去掉了这一条' : ''}`
        );
        await deps.reload();
    }

    /** 三个单条写回共用的失败处置：冲突条插到这一行上，钮上「仍要写入」走 retry。
     *  这些写回点不各自传 anchor，统一按「这一条批注那一行」定位；找不到就退回屏底状态条。 */
    function writeHandlers(row: NoteRowView, retry: () => Promise<unknown>): WriteFailureHandlers {
        return {
            notify: (message, level) => ctx.notify(message, level),
            forceRetry: () => void retry(),
            reload: () => void deps.reload(),
            anchor: () => document.querySelector(`[data-nid="${row.id}"]`),
        };
    }

    async function removeMany(
        rows: readonly NoteRowView[],
        force: boolean,
        anchorFor?: (row: NoteRowView) => Element | null
    ): Promise<{ done: number; stopped: string }> {
        let done = 0;
        for (const row of rows) {
            const label = labelOf(row);
            const out = await writeViaClassified(
                ctx,
                'note-delete',
                () =>
                    requestApi('POST /api/note/delete', {
                        chapter: deps.chapterOf(row),
                        id: row.id,
                        rev: row.h,
                        ...(force ? { force: true } : {}),
                    }),
                {
                    notify: (message, level) => ctx.notify(message, level),
                    forceRetry: () => void remove(row, true),
                    reload: () => void deps.reload(),
                    anchor: () => (anchorFor === undefined ? null : anchorFor(row)),
                }
            );
            if (out.ok) {
                ctx.uncite?.(label);
                done += 1;
                continue;
            }
            // 409＝这一条载入后又被别处改过：停在这条，冲突条由 writeViaClassified 里那一道给。
            if (out.conflict) {
                return { done, stopped: `${label}：这一条被别处改过，先重取再删（已摘掉 ${done} 条）` };
            }
            return {
                done,
                stopped: `${label}：${out.error instanceof Error ? out.error.message : String(out.error)}（已摘掉 ${done} 条）`,
            };
        }
        return { done, stopped: '' };
    }

    async function reply(row: NoteRowView, by: string, text: string): Promise<void> {
        try {
            const result = await requestApi('POST /api/note/reply', {
                chapter: deps.chapterOf(row),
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
            await deps.reload();
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }
    }

    /** 平台当前绑定的会话（按需取会话分区切片·绑定本身在「会话」那屏做）。 */
    async function boundSession(): Promise<{ sid: string; stit: string; srole: string }> {
        const loaded = (await ctx.store.load('sessions')) as SessionsSlice;
        if (loaded.bound === '') {
            return { sid: '', stit: '', srole: '' };
        }
        for (const item of loaded.rows) {
            if (item.sid === loaded.bound) {
                return { sid: item.sid, stit: item.title === '' ? item.sid : item.title, srole: item.role };
            }
        }
        return { sid: loaded.bound, stit: loaded.bound, srole: '' };
    }

    async function bind(row: NoteRowView): Promise<void> {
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
                chapter: deps.chapterOf(row),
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
            await deps.reload();
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }
    }

    return { flip, edit, remove, removeMany, reply, bind };
}
