/** 台面三面的写回＝验收判定（翻这一拍／那一段）、批注（就地落一条）与正文导出（挑目录写 txt）。
 *  使用时机：`deskPanel` 挂载时建一份，点击与键位都调它；卸载时 `dispose()`（表单跟着收掉·§硬约束 7）。
 *  口径：正文写回都带条目锁（`rev`＝这一拍／这一段的实体指纹·§5 判 2）·409 走共用冲突提示条；
 *        写成后叫台面重取（不自己改本地那份行数据·免得屏与件各说一套）；
 *        批注表单钉在落点那一行里（旧 `noteOnBeat`／`noteOnPara` 同一做法）；
 *        划词起批注走就地浮框（`desk/deskSelNote.ts`·旧 `selTarget()` 那一层）·与表单不混用。 */
import type { ApiRequestInputOf, BeatRowView, DesignDialogueFields, NoteTarget, ProseRowView } from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import { closeInlineEdit, startInlineEdit } from '@ui/common/inlineEdit';
import { createNoteForm } from '@ui/common/noteCreateForm';
import type { NoteFormHandle } from '@ui/common/noteCreateForm';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import * as skd from '@ui/desk/deskSkelRows.css';
import { deskStateKey } from '@ui/desk/deskProse';
import { paraRow, text as paraText } from '@ui/desk/deskProse.css';
import { beatCard } from '@ui/desk/deskBeats.css';
import { createDeskSelNote } from '@ui/desk/deskSelNote';

export interface DeskWritesDeps {
    ctx(): UiContext | null;
    chapter(): string;
    /** 列表容器＝冲突提示条的钉点，也是批注表单的兜底宿体。 */
    list(): HTMLElement | null;
    /** 写成之后台面重取（读数与生效态都跟着回屏）。 */
    reload(): void;
    /** 当前章号（导出时用）。 */
    chapter(): string;
}

/** 台词行上那四枚 `.dpen` 改的字段（旧 `editDialogue` 的 `btn.dataset.dv`·与契约白名单同名单）。 */
export type DialogueField = 'speaker' | 'to' | 'manner' | 'line';

const dialogueFieldLabels: Record<DialogueField, string> = {
    speaker: '说话人',
    to: '说给谁',
    manner: '怎么说',
    line: '台词原句',
};

/** 只写点到的那一个字段（其余不动·服务端在白名单里按字段落盘）。 */
function dialogueFields(field: DialogueField, value: string): DesignDialogueFields {
    switch (field) {
        case 'speaker':
            return { speaker: value };
        case 'to':
            return { to: value };
        case 'manner':
            return { manner: value };
        default:
            return { line: value };
    }
}

export function createDeskWrites(deps: DeskWritesDeps) {
    let form: NoteFormHandle | null = null;
    /** 三面划词的就地浮框（台面挂载时建·`dispose()` 里注销挂在 `document` 上的监听）。 */
    const selNote = createDeskSelNote({
        ctx: () => deps.ctx(),
        chapter: () => deps.chapter(),
        reload: () => deps.reload(),
    });

    /** 正文面那两枚导钮（「导出本章」／「导出本书」）：先弹系统文件夹窗让用户挑保存处，再把正文写成 UTF-8 的 txt。
     *  两笔共用这一段（`scope` 带在哪一圄）：选目录那一步共用·取消＝不做事；导出的格式由服务端拼文本，这里只报结果。
     *  全书那一圃**不传 `chapter` 键**（契约里那格的 `default('')` 只在键缺省时生效·显式传空串照样过不了章名正则）。 */
    async function runExport(scope: 'chapter' | 'book'): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        try {
            const prose = await ctx.store.loadAs('prose', { chapter: deps.chapter() }).catch(() => null);
            const rev = prose?.rev ?? '';
            const where = scope === 'chapter' ? { chapter: deps.chapter() } : {};
            const pick = await requestApi('POST /api/prose/export', {
                op: 'pick',
                scope,
                ...where,
                rev,
            });
            if (pick.pickError !== '') {
                ctx.notify(pick.pickError, 'warn');
                return;
            }
            if (pick.picked === '') {
                return; // 用户在系统窗口里点了取消＝这一笔什么都不做（不是失败）。
            }
            const out = await requestApi('POST /api/prose/export', {
                op: 'export',
                scope,
                ...where,
                dir: pick.picked,
                rev,
                force: false,
            });
            const what = scope === 'book' ? `${out.chapters} 章·${out.paras} 段` : `${out.paras} 段`;
            ctx.notify(`已导出 ${out.fileName} 到 ${out.written}（${what}·UTF-8）`, 'info');
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }
    }

    /** 正文面「导出本章」：这一章的正文存成一份 txt。 */
    async function exportProse(): Promise<void> {
        await runExport('chapter');
    }

    /** 正文面「导出本书」：当前这本书的正文按章号升序拼成一份 txt。 */
    async function exportBookProse(): Promise<void> {
        await runExport('book');
    }

    async function writeReview(body: ApiRequestInputOf<'POST /api/review'>, label: string): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const out = await writeVia(ctx, 'review', () => requestApi('POST /api/review', body), {
            notify: (message, level) => deps.ctx()?.notify(message, level),
            forceRetry: () => void writeReview({ ...body, force: true }, label),
            reload: () => deps.reload(),
            anchor: () => deps.list(),
        });
        if (out === null) {
            return;
        }
        ctx.notify(
            `${label} → ${out.state === 'ok' ? '已验收' : out.state === 'no' ? '已驳回' : '已撤销判定'}`,
            'info'
        );
        deps.reload();
    }

    /** 改梗概的写回（锁＝整拍指纹 `beatRev`·旧 `_rev_bad(body, digest(beat))` 同位）。写成后台面重取重画。 */
    async function writeDesignBeat(body: ApiRequestInputOf<'POST /api/design/beat'>, label: string): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const out = await writeVia(ctx, 'design-beat', () => requestApi('POST /api/design/beat', body), {
            notify: (message, level) => deps.ctx()?.notify(message, level),
            forceRetry: () => void writeDesignBeat({ ...body, force: true }, label),
            reload: () => deps.reload(),
            anchor: () => deps.list(),
        });
        if (out === null) {
            return;
        }
        ctx.notify(`${label}已写回${out.backupRel === '' ? '' : `·备份 ${out.backupRel}`}`, 'info');
        deps.reload();
    }

    /** 改一句台词的写回（锁也是整拍：同一拍里改哪句都算这一拍被改过）。 */
    async function writeDesignDialogue(
        body: ApiRequestInputOf<'POST /api/design/dialogue'>,
        label: string
    ): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        const out = await writeVia(ctx, 'design-dialogue', () => requestApi('POST /api/design/dialogue', body), {
            notify: (message, level) => deps.ctx()?.notify(message, level),
            forceRetry: () => void writeDesignDialogue({ ...body, force: true }, label),
            reload: () => deps.reload(),
            anchor: () => deps.list(),
        });
        if (out === null) {
            return;
        }
        ctx.notify(`${label}已写回${out.backupRel === '' ? '' : `·备份 ${out.backupRel}`}`, 'info');
        deps.reload();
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
        void writeReview(body, `第${row.paraIndex}段`);
    }

    /** 落点那一行里开批注表单（同一条表单实例·换落点只挪位置）。 */
    function openNoteForm(
        anchor: HTMLElement | null,
        at: { target: NoteTarget; where: string; quote: string; field?: string }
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
                    optionId: draft.optionId,
                    sceneId: draft.sceneId,
                    path: draft.path,
                    pid: draft.pid,
                    paraId: draft.paraId,
                    ...(at.field === undefined ? {} : { field: at.field }),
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
        const host = anchor?.closest(`.${beatCard}, .${paraRow}, .${skd.beats} > li`) ?? deps.list();
        host?.append(box.node);
        box.focus();
    }

    function noteOnBeat(row: BeatRowView): void {
        const anchor = deps.list()?.querySelector<HTMLElement>(`.${beatCard}[data-bid="${row.beatId}"] .synv`) ?? null;
        openNoteForm(anchor, { target: 'beat', where: row.beatId, quote: `拍 ${row.beatId} ${row.title}` });
    }

    function noteOnPara(row: ProseRowView): void {
        const anchor =
            deps.list()?.querySelector<HTMLElement>(`.${paraRow}[data-pid="${row.paraId}"] .${paraText}`) ?? null;
        openNoteForm(anchor, { target: 'para', where: row.paraId, quote: row.text.slice(0, 120) });
    }

    /** A：骨架面选中那一行（两栅都算）给这一拍起一张批注表单·落点可改。 */
    function noteOnSkelBeat(beatId: string): void {
        if (beatId === '') {
            return;
        }
        const box = deps.list();
        const anchor = box?.querySelector<HTMLElement>(`.${skd.beats} > li[data-sbbeat="${beatId}"]`) ?? null;
        const quote = anchor?.textContent?.trim().slice(0, 120) ?? `骨架里的 ${beatId}`;
        openNoteForm(anchor, { target: 'beat', where: beatId, quote });
    }

    /** 改梗概（旧 `editSyn()`·`99b-layer.js:2365`）：在 `.synv` 原位开多行框。 */
    function editBeatSyn(row: BeatRowView, original: HTMLElement, button: HTMLElement): void {
        startInlineEdit({
            original,
            value: row.syn,
            multiline: true,
            button,
            onCommit: (value) => {
                if (value.trim() === '') {
                    deps.ctx()?.notify('梗概不得清空', 'warn');
                    return;
                }
                const body: ApiRequestInputOf<'POST /api/design/beat'> = {
                    chapter: deps.chapter(),
                    beatId: row.beatId,
                    fields: { syn: value },
                    rev: row.beatRev,
                    force: false,
                };
                void writeDesignBeat(body, `拍 ${row.beatId} 的梗概`);
            },
        });
    }

    /** 改一句台词（旧 `editDialogue()`·`99b-layer.js:2381`）：在 `.dv[data-dv=字段]` 原位开框
     *  （`line`／`manner` 多行·`speaker`／`to` 单行）。 */
    function editBeatDialogue(
        row: BeatRowView,
        did: string,
        field: DialogueField,
        original: HTMLElement,
        button: HTMLElement
    ): void {
        const line = row.dialogue.find((item) => item.did === did);
        if (line === undefined) {
            deps.ctx()?.notify(`拍 ${row.beatId} 里没有台词句 ${did}（老数据？）`, 'warn');
            return;
        }
        const multiline = field === 'line' || field === 'manner';
        startInlineEdit({
            original,
            value: line[field],
            multiline,
            button,
            onCommit: (value) => {
                if (field === 'line' && value.trim() === '') {
                    deps.ctx()?.notify('台词原句不得清空', 'warn');
                    return;
                }
                const body: ApiRequestInputOf<'POST /api/design/dialogue'> = {
                    chapter: deps.chapter(),
                    beatId: row.beatId,
                    did,
                    fields: dialogueFields(field, value),
                    rev: row.beatRev,
                    force: false,
                };
                void writeDesignDialogue(body, `拍 ${row.beatId} 的 ${did}（${dialogueFieldLabels[field]}）`);
            },
        });
    }

    return {
        exportProse,
        exportBookProse,
        flipBeat,
        flipPara,
        noteOnBeat,
        noteOnPara,
        noteOnSkelBeat,
        editBeatSyn,
        editBeatDialogue,
        dispose(): void {
            closeInlineEdit();
            selNote.destroy();
            form?.node.remove();
            form = null;
        },
    };
}

export type DeskWrites = ReturnType<typeof createDeskWrites>;
