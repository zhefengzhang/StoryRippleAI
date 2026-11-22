/** 右侧 AI 栏的五道写回＝翻状态／改正文／回复／删除／绑定会话（都走既有端点·带条目锁·409 走共用冲突提示条）。
 *  使用时机：`aiRail.ts` 把卡片上的动作交进来。
 *  限制：写回一律走契约表里的路由键（编译期锁形状）；`rev` 用切片行上的条目指纹 `h`；
 *        被拒的路径要落留痕与显性报错（§0.2 ②）·「仍要写入」＝带 `force` 再来一次并说明。 */
import type { NoteRowView, NoteStatus, SessionsSlice } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { statusWord } from '@ui/shell/aiRailNotes';

export interface RailWriter {
    status(note: NoteRowView, status: NoteStatus): Promise<void>;
    comment(note: NoteRowView, text: string): Promise<void>;
    reply(note: NoteRowView, text: string): Promise<void>;
    remove(note: NoteRowView): Promise<void>;
    bind(sessions: SessionsSlice, sid: string, anchor: Element | null): Promise<void>;
}

export function createRailWriter(
    ctx: UiContext,
    anchorOf: (note: NoteRowView) => Element | null,
    after: () => Promise<void>
): RailWriter {
    /** 五道写回共用的收口：成功＝提示＋重取；失败＝交给共用冲突提示条（409 给「仍要写入」·其余只报错）。 */
    async function settle(
        say: (forced: boolean) => string,
        run: (force: boolean) => Promise<unknown>,
        note: NoteRowView,
        force: boolean,
        again: (force: boolean) => void
    ): Promise<void> {
        try {
            await run(force);
            ctx.notify(say(force), 'info');
            await after();
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => again(true),
                reload: () => void after(),
                anchor: () => anchorOf(note),
            });
        }
    }

    async function doStatus(note: NoteRowView, status: NoteStatus, force: boolean): Promise<void> {
        await settle(
            () => `${note.chapter} #${note.id} → ${statusWord(status)}`,
            (again) =>
                requestApi('POST /api/note/status', {
                    chapter: note.chapter,
                    id: note.id,
                    status,
                    rev: note.h,
                    force: again,
                }),
            note,
            force,
            (again) => void doStatus(note, status, again)
        );
    }

    async function doComment(note: NoteRowView, text: string, force: boolean): Promise<void> {
        await settle(
            () => `${note.chapter} #${note.id} 正文已改`,
            (again) =>
                requestApi('POST /api/note/edit', {
                    chapter: note.chapter,
                    id: note.id,
                    text,
                    rev: note.h,
                    force: again,
                }),
            note,
            force,
            (again) => void doComment(note, text, again)
        );
    }

    async function doReply(note: NoteRowView, text: string, force: boolean): Promise<void> {
        await settle(
            () => `${note.chapter} #${note.id} 已回复`,
            (again) =>
                requestApi('POST /api/note/reply', {
                    chapter: note.chapter,
                    noteId: note.id,
                    by: '负责人',
                    text,
                    rev: note.h,
                    force: again,
                }),
            note,
            force,
            (again) => void doReply(note, text, again)
        );
    }

    async function doRemove(note: NoteRowView, force: boolean): Promise<void> {
        await settle(
            () => `${note.chapter} #${note.id} 已删除（写前已备份）`,
            (again) =>
                requestApi('POST /api/note/delete', { chapter: note.chapter, id: note.id, rev: note.h, force: again }),
            note,
            force,
            (again) => void doRemove(note, again)
        );
    }

    async function doBind(sessions: SessionsSlice, sid: string, anchor: Element | null, force: boolean): Promise<void> {
        const hit = sessions.rows.find((row) => row.sid === sid);
        const label = sid === '' ? '已解绑' : `已绑定：${hit?.title ?? sid}`;
        try {
            await requestApi('POST /api/sessions/bind', { sid, title: hit?.title ?? '', rev: sessions.rev, force });
            ctx.notify(label, force ? 'warn' : 'info');
            await after();
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => void doBind(sessions, sid, anchor, true),
                reload: () => void after(),
                anchor: () => anchor,
            });
        }
    }

    return {
        status: (note, status) => doStatus(note, status, false),
        comment: (note, text) => doComment(note, text, false),
        reply: (note, text) => doReply(note, text, false),
        remove: (note) => doRemove(note, false),
        bind: (sessions, sid, anchor) => doBind(sessions, sid, anchor, false),
    };
}
