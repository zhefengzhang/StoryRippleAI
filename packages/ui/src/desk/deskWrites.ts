/** 台面两面的写回＝验收判定（翻这一拍／那一段）与批注（就地落一条）。
 *  使用时机：`deskPanel` 挂载时建一份，点击与键位都调它；卸载时 `dispose()`（表单跟着收掉·§硬约束 7）。
 *  口径：每条写回都带条目锁（`rev`＝这一拍／这一段的实体指纹·§5 判 2）·409 走共用冲突提示条；
 *        写成后叫台面重取（不自己改本地那份行数据·免得屏与件各说一套）；
 *        批注表单钉在落点那一行里（旧 `noteOnBeat`／`noteOnPara` 同一做法）。 */
import type { ApiRequestInputOf, BeatRowView, ProseRowView } from '@contracts';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createNoteForm } from '@ui/common/noteCreateForm';
import type { NoteFormHandle } from '@ui/common/noteCreateForm';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { deskStateKey } from '@ui/desk/deskProse';

export interface DeskWritesDeps {
    ctx(): UiContext | null;
    chapter(): string;
    /** 列表容器＝冲突提示条的钉点，也是批注表单的兜底宿体。 */
    list(): HTMLElement | null;
    /** 写成之后台面重取（读数与生效态都跟着回屏）。 */
    reload(): void;
}

export function createDeskWrites(deps: DeskWritesDeps) {
    let form: NoteFormHandle | null = null;

    async function writeReview(body: ApiRequestInputOf<'POST /api/review'>, label: string): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        try {
            const out = await requestApi('POST /api/review', body);
            ctx.notify(
                `${label} → ${out.state === 'ok' ? '已验收' : out.state === 'no' ? '已驳回' : '已撤销判定'}`,
                'info'
            );
            deps.reload();
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => deps.ctx()?.notify(message, level),
                forceRetry: () => void writeReview({ ...body, force: true }, label),
                reload: () => deps.reload(),
                anchor: () => deps.list(),
            });
        }
    }

    /** Space／卡上那一枚：按生效态给下一档（自己判过的再点＝撤销·继承来的再点＝驳回）。 */
    function flipBeat(row: BeatRowView): void {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const st = row.reviewState;
        const next =
            st === 'ok' || st === 'legacy' ? (row.ownState !== null ? '' : 'no') : st === 'rejected' ? '' : 'ok';
        const body: ApiRequestInputOf<'POST /api/review'> = {
            chapter: deps.chapter(),
            kind: 'beat',
            ident: row.beatId,
            state: next,
            rev: row.entityHash,
        };
        void writeReview(body, `拍 ${row.beatId}`);
    }

    function flipPara(row: ProseRowView): void {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const st = deskStateKey(row);
        const next = st === 'ok' ? (row.ownState !== null ? '' : 'no') : st === 'no' ? '' : 'ok';
        const body: ApiRequestInputOf<'POST /api/review'> = {
            chapter: deps.chapter(),
            kind: 'para',
            ident: row.paraId,
            state: next,
            rev: row.hash,
        };
        void writeReview(body, `¶${row.paraIndex}`);
    }

    /** 落点那一行里开批注表单（同一条表单实例·换落点只挪位置）。 */
    function openNoteForm(
        anchor: HTMLElement | null,
        at: { target: 'beat' | 'para'; where: string; quote: string }
    ): void {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const bound = ctx;
        const chapter = deps.chapter();
        form?.node.remove();
        const box = createNoteForm(async (draft) => {
            try {
                const slice = await bound.store.loadAs('notes', { chapter, force: true });
                await requestApi('POST /api/note', {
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
                    paraId: draft.paraId,
                    rev: slice.rev,
                });
                bound.notify('批注已落下·在右边那栁能看到', 'info');
                box.node.remove();
                form = null;
                deps.reload();
                return true;
            } catch (error) {
                bound.notify(error instanceof Error ? error.message : String(error), 'error');
                return false;
            }
        });
        form = box;
        box.setTarget(at.target, at.where);
        box.setQuote(at.quote, '', '');
        const host = anchor?.closest('.bitem, .pv-row') ?? deps.list();
        host?.append(box.node);
        box.focus();
    }

    function noteOnBeat(row: BeatRowView): void {
        const anchor = deps.list()?.querySelector<HTMLElement>(`.bitem[data-bid="${row.beatId}"] .synv`) ?? null;
        openNoteForm(anchor, { target: 'beat', where: row.beatId, quote: `拍 ${row.beatId} ${row.title}` });
    }

    function noteOnPara(row: ProseRowView): void {
        const anchor = deps.list()?.querySelector<HTMLElement>(`.pv-row[data-pid="${row.paraId}"] .pv-tx`) ?? null;
        openNoteForm(anchor, { target: 'para', where: row.paraId, quote: row.text.slice(0, 120) });
    }

    return {
        flipBeat,
        flipPara,
        noteOnBeat,
        noteOnPara,
        dispose(): void {
            form?.node.remove();
            form = null;
        },
    };
}

export type DeskWrites = ReturnType<typeof createDeskWrites>;
