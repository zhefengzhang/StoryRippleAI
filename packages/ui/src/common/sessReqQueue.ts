/** 会话请求台账＝旧 `reqAdd()`（进队列）＋`askSend()`（真投递）那一对的新平台版。
 *  使用时机：页面上要请创作会话做事的入口（新段／新拍这类）：先落 `可视化/数据/会话请求.json`，再走 `ctx.askSession`
 *            那条投递出口（`shell/aiRailAsk`·闸门两条＝这一屏没嵌（没插件桥）／没绑定会话·与右栏「交给 AI」钮同一道）。
 *  限制：队列是**整份替换**语义（旧 `POST /api/studio/sessreq` 同口径）→ 先取当前队列再追加，并带上队列指纹（`rev`）防撞车；
 *        条目上限 12·同 `kind+name+title` 的旧条目由这一条顶掉（旧 `reqAdd` 先 `filter` 再 `push` 同口径）；
 *        台账条目带 `askId`＝指回那一笔投递（回执按号落定·不猜最近一条）；
 *        投递被闸门拦下记 `manual`（转人工）、发过了没成记 `failed`（送出失败）·`reason` 写明为什么；
 *        每一处失败都 `ctx.notify` 说出来：不静默、也不谎称已送出。 */
import type { SessReqItem, SessReqKind, SessReqRowView, SessReqState } from '@contracts';
import type { AskDraft, AskSessionResult, UiContext } from '@ui/common/panelSlot';
import { ApiError, requestApi } from '@ui/common/requestApi';

export interface QueueRequest {
    kind: SessReqKind;
    name: string;
    title: string;
    ask: string;
    expect: string;
    /** 交出去时手上的量数（旧 `base`：新段＝当前段数·新拍＝当前拍数）·取不到＝`null`。 */
    base?: number | null;
}

/** 把队列里那一笔落定要改的字段（旧 `askSend` 之后改 `req.state`／`req.reason` 再 `nchSave()`）。 */
export interface SettlePatch {
    state: SessReqState;
    sid: string;
    askId: string;
    reason: string;
}

/** 队列条目上限（旧 `reqAdd` 的 `NCHQ.slice(-12)`·服务端归一同一把尺）。 */
const queueMax = 12;

let idSeq = 0;

/** 新条目的号（旧 `'r' + Date.now().toString(36)`·连点两下同一毫秒带序号不撞车）。 */
function newItemId(): string {
    idSeq += 1;
    return `r${Date.now().toString(36)}${idSeq}`;
}

/** 报错口径（`ApiError` 带状态码与路由键·§11.5 显性报错）。 */
export function errorText(error: unknown): string {
    return error instanceof ApiError || error instanceof Error ? error.message : String(error);
}

/** 台账里的行原样搬回写回入参（整份替换语义·`expectState` 这类派生字段不带回去）。 */
function carried(row: SessReqRowView): SessReqItem {
    return {
        id: row.id,
        kind: row.kind,
        name: row.name,
        title: row.title,
        at: row.at,
        state: row.state,
        base: row.base,
        expect: row.expect,
        expectId: row.expectId,
        sid: row.sid,
        askId: row.askId,
        note: row.note,
        ask: row.ask,
        reason: row.reason,
        who: row.who,
    };
}

/** 投递出口没接上时给的回话（壳那一侧也用这一份·不谎称已送出）。 */
export function askRefused(reason: string = '右栏没起来（这一屏还没接上会话投递出口）'): AskSessionResult {
    return { ok: false, askId: '', sid: '', reason, gated: true };
}

/** 走壳给的那条投递出口（`ctx.askSession`·面板不自己发 postMessage）。 */
async function askNow(ctx: UiContext, draft: AskDraft): Promise<AskSessionResult> {
    if (ctx.askSession === undefined) {
        return askRefused();
    }
    return ctx.askSession(draft);
}

/** 追加一条请求进队列（旧 `reqAdd`）：成功回这一笔的 `id`（投递落定后按它回填）·写不回＝自己报错回空串。
 *  状态先按「转人工」落·走没走投递都看得见；接上投递出口的入口随后由 `settleSessionRequest` 改成实际结果。 */
async function enqueue(ctx: UiContext, item: QueueRequest): Promise<string> {
    const id = newItemId();
    try {
        const slice = await ctx.store.loadAs('sessreq');
        const rest = slice.rows
            .filter((row) => !(row.kind === item.kind && row.name === item.name && row.title === item.title))
            .map(carried);
        const fresh: SessReqItem = {
            id,
            kind: item.kind,
            name: item.name,
            title: item.title,
            at: Math.floor(Date.now() / 1000),
            state: 'manual',
            base: item.base ?? null,
            expect: item.expect,
            expectId: '',
            sid: '',
            askId: '',
            note: '',
            ask: item.ask,
            reason: '',
            who: '',
        };
        await requestApi('POST /api/sessreq', { items: [...rest, fresh].slice(-queueMax), rev: slice.rev });
        ctx.store.invalidate(['sessreq']);
    } catch (error) {
        ctx.notify(`请求没进队列：${errorText(error)}`, 'warn');
        return '';
    }
    return id;
}

/** 把队列里那一笔落定（按 `id` 找·整份替换写回）：找不到那一笔或写不成都明说。 */
async function settleSessionRequest(ctx: UiContext, id: string, patch: SettlePatch): Promise<void> {
    try {
        const slice = await ctx.store.loadAs('sessreq');
        if (!slice.rows.some((row) => row.id === id)) {
            ctx.notify(`台账里找不到这一笔（${id}）·状态没回填·这一笔的投递结果只在右栏对话流里看得到`, 'warn');
            return;
        }
        const items = slice.rows.map((row) => {
            const base = carried(row);
            if (row.id !== id) {
                return base;
            }
            return { ...base, state: patch.state, sid: patch.sid, askId: patch.askId, reason: patch.reason };
        });
        await requestApi('POST /api/sessreq', { items, rev: slice.rev });
        ctx.store.invalidate(['sessreq']);
    } catch (error) {
        ctx.notify(`这一笔的台账状态没回填成：${errorText(error)}·投递本身的结果照旧`, 'warn');
    }
}

/** 只进队列（还没接投递出口的入口·请落骨架候选／补拍这类）：状态记「转人工」。 */
export async function queueSessionRequest(ctx: UiContext, item: QueueRequest): Promise<boolean> {
    const id = await enqueue(ctx, item);
    if (id === '') {
        return false;
    }
    ctx.notify(`这条请求已进会话请求队列（${item.title}）·这一条没接投递出口·先记「转人工」`);
    return true;
}

/** 进队列 ＋ 真投递两件一起做（旧 `reqAdd()` 加 `askSend()` 同口径）。
 *  投递成功 → 台账记 `sent` 并带上 `sid` 与 `askId`；被闸门拦下 → `manual`；发过了没成 → `failed`；
 *  后两种都把原因写进 `reason` 并当场说出来。 */
export async function queueAndAskSession(ctx: UiContext, item: QueueRequest, draft: AskDraft): Promise<boolean> {
    const id = await enqueue(ctx, item);
    if (id === '') {
        return false;
    }
    const out = await askNow(ctx, draft);
    if (out.ok) {
        ctx.notify(`已把这一笔交给会话（${item.title}）·台账记「已送出」·回执按 ${out.askId} 落定`, 'info');
        await settleSessionRequest(ctx, id, { state: 'sent', sid: out.sid, askId: out.askId, reason: '' });
        return true;
    }
    const stateWord = out.gated ? '转人工' : '送出失败';
    ctx.notify(`这一笔没发出去（${stateWord}）：${out.reason} · 台账里可复制原文粘到会话里发`, 'warn');
    await settleSessionRequest(ctx, id, {
        state: out.gated ? 'manual' : 'failed',
        sid: out.sid,
        askId: out.askId,
        reason: out.reason,
    });
    return false;
}
