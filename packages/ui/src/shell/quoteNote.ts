/** 会话引用芯片背后那一条批注的「读」与「写」（§4 O 查详情 ＋ §4 O2 改正文、摘掉这条）。
 *  使用时机：`shell/quotePop.ts` 按标签串（`第18章#7` 这类）认章号与序号，读出来给浮层演；改回去走 `POST /api/note/edit`、
 *            摘掉走 `POST /api/note/delete`（两道都带条目指纹做锁·写前备份·两下确认在浮层那一侧做）。
 *  限制：章号一律取标签串里那一章——不是工作区当前章（引用可以指别章的批注，写错章＝写到别一章的批注件上去）；
 *        没查到／是位置引用都不报错，只回一个「这一条不是批注」的形状，由浮层决定怎么说、给不给「修改」钮；
 *        写回的锁＝这条批注存进件里那份的内容指纹（读侧 `h`·判 2），与批注屏 `notes/noteWrites.ts` 同一把尺；
 *        写成与「先重取」都要带 `force` 重取这一片——切片缓存不 `force` 就是上一轮的读数，
 *        下一次改还拿旧指纹写＝必撞 409（§8 第 5 条）；正文不得清空由调用侧先拦（服务端那句「要移除走删除」同一口径）。 */
import type { NoteRowView } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { writeViaClassified } from '@ui/common/writeButton';
import { requestApi } from '@ui/common/requestApi';
import { beatOfLabel, chapterOfLabel, noteIdOfLabel } from '@ui/shell/aiRailAsk';

/** 浮层里要说的那几段（查不到就只带标签串本身）。 */
export interface QuoteNoteDetail {
    /** 芯片上那个标签串（`第18章#7` 这类）。 */
    label: string;
    /** 批注序号（空串＝这一条不是批注·是位置引用）。 */
    id: string;
    chapter: string;
    where: string;
    quote: string;
    comment: string;
    status: string;
    /** 这一条算哪种：查到批注／位置引用／没查到（只有 `note` 这一种能就地改正文）。 */
    kind: 'note' | 'pos' | 'none';
    /** 这条批注存进件里那份的内容指纹（写回守卫·没查到＝空串）。 */
    hash: string;
}

/** 正文那一格空着时怎么说（三种情况三种说法·不替负责人编内容·顺带说清为什么没有「修改」「删除」）。 */
export function emptyWord(kind: QuoteNoteDetail['kind']): string {
    if (kind === 'pos') return '（这一条是位置引用·没有批注正文可改）';
    if (kind === 'none') return '（没查到这一条·只给标签串·改不了）';
    return '（这条批注没有正文）';
}

/** 这一条挂在哪儿（说法与 `notes/noteRows.ts` 的 `targetLabel()` 一致·那边是批注面板私有的，跨面板不引）。 */
function whereOf(row: NoteRowView): string {
    const kind = row.target ?? 'para';
    if (kind === 'beat') return `拍 ${row.beatId ?? '?'}`;
    if (kind === 'scene') return `批 ${row.sceneId ?? '?'}`;
    if (kind === 'chapter') return '整章';
    if (kind === 'skel') return `骨架候选 ${row.optionId ?? '?'}`;
    if (kind === 'asset') {
        const name = (row.path ?? '').split('/').pop() ?? '';
        return `资产 ${name === '' ? '?' : name}`;
    }
    return row.pid !== undefined ? `段 ${row.pid}` : `第${row.paraId ?? '?'}段`;
}

/** 去批注切片里查这一条（`force`＝重取这一片·写完必须来一次）。取不到／没查到＝只给标签串，不猜、不报错。 */
export async function noteDetailOf(label: string, ctx: UiContext, force: boolean): Promise<QuoteNoteDetail> {
    const chapter = chapterOfLabel(label) || ctx.chapter.current();
    const id = noteIdOfLabel(label);
    const beat = beatOfLabel(label);
    const bare = (kind: QuoteNoteDetail['kind'], where: string): QuoteNoteDetail => ({
        label,
        id,
        chapter,
        where,
        quote: '',
        comment: '',
        status: '',
        kind,
        hash: '',
    });
    if (id === '') return bare('pos', beat === '' ? '' : `拍 ${beat}`);
    if (chapter === '') return bare('none', '');
    try {
        const rows = (await ctx.store.loadAs('notes', { chapter, ...(force ? { force: true } : {}) })).rows;
        const row = rows.find((item) => String(item.id) === id);
        if (row === undefined) return bare('none', '');
        return {
            label,
            id,
            chapter,
            where: whereOf(row),
            quote: row.quote,
            comment: row.comment,
            status: row.status.trim(),
            kind: 'note',
            hash: row.h,
        };
    } catch {
        return bare('none', '');
    }
}

export interface NoteCommentWriteInput {
    ctx: UiContext;
    /** 浮层现在这一条（章号／序号／内容指纹都从它取）。 */
    detail: QuoteNoteDetail;
    /** 要写进去的正文（已裁过·非空）。 */
    text: string;
    /** 409 之后「已提醒过·仍要写入」。 */
    force: boolean;
    /** 写成（调用侧据此按新指纹重取重画）。 */
    onDone(): Promise<void> | void;
    /** 冲突条上「先重取」：丢掉这一笔、按盘上现值重取这一条。 */
    onReload(): void;
    /** 冲突条插到哪儿（会话引用浮层里就插在浮层自己身上·别插到屏底去）。 */
    anchor(): Element | null;
    /** 不是指纹冲突的失败（网络／这一条不在件里）：调用侧就地写一句，不只在屏底状态条一闪。 */
    onFail(message: string): void;
}

/** 发这一笔批注正文写回。失败已交给冲突条与状态条，不往上抛（浮层自己只管重画）。 */
export async function writeNoteComment(input: NoteCommentWriteInput): Promise<void> {
    const { ctx, detail } = input;
    const out = await writeViaClassified(
        ctx,
        'note-edit',
        () =>
            requestApi('POST /api/note/edit', {
                chapter: detail.chapter,
                id: Number(detail.id),
                text: input.text,
                rev: detail.hash,
                ...(input.force ? { force: true } : {}),
            }),
        {
            notify: (line, level) => ctx.notify(line, level),
            forceRetry: () => void writeNoteComment({ ...input, force: true }),
            reload: () => input.onReload(),
            anchor: () => input.anchor(),
        }
    );
    if (!out.ok) {
        // 409 由冲突条接（它已插好）；其余错误再就地写一句，不只在屏底状态条一闪。
        if (!out.conflict) {
            input.onFail(out.error instanceof Error ? out.error.message : String(out.error));
        }
        return;
    }
    ctx.notify(
        `批注 #${detail.id} 的正文已写回（正文只由负责人改·改前已备份 ${out.value.backupRel === '' ? '无' : out.value.backupRel}）`
    );
    await input.onDone();
}

export interface NoteDeleteInput {
    ctx: UiContext;
    /** 浮层现在这一条（章号／序号／内容指纹都从它取）。 */
    detail: QuoteNoteDetail;
    /** 409 之后「已提醒过·仍要摘掉」。 */
    force: boolean;
    /** 删成（调用侧据此收浮层、把会话框里那条引用摘掉）。回「这一章还剩几条」。 */
    onDone(left: number): void;
    /** 冲突条上「先重取」：丢掉这一笔、按盘上现值重取这一条。 */
    onReload(): void;
    /** 冲突条插到哪儿（会话引用浮层里就插在浮层自己身上）。 */
    anchor(): Element | null;
    /** 不是指纹冲突的失败：调用侧就地写一句，不只在屏底状态条一闪。 */
    onFail(message: string): void;
}

/** 摘掉这一条批注（旧基线同口径：写前备份、原件可从 `tmp/备份` 拿回）。失败已交给冲突条与状态条，不往上抛。 */
export async function deleteQuoteNote(input: NoteDeleteInput): Promise<void> {
    const { ctx, detail } = input;
    const out = await writeViaClassified(
        ctx,
        'note-delete',
        () =>
            requestApi('POST /api/note/delete', {
                chapter: detail.chapter,
                id: Number(detail.id),
                rev: detail.hash,
                ...(input.force ? { force: true } : {}),
            }),
        {
            notify: (line, level) => ctx.notify(line, level),
            forceRetry: () => void deleteQuoteNote({ ...input, force: true }),
            reload: () => input.onReload(),
            anchor: () => input.anchor(),
        }
    );
    if (!out.ok) {
        if (!out.conflict) {
            input.onFail(out.error instanceof Error ? out.error.message : String(out.error));
        }
        return;
    }
    ctx.notify(`批注 #${detail.id} 已从件里摘掉（这一章还剩 ${out.value.left} 条·写前已备份）`);
    input.onDone(out.value.left);
}
