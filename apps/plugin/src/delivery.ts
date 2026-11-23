/** 发送与投递＝「随消息发出」那一段事务与「点名投给某条会话」那两条路（旧 `client.js:733-833`＋`:3010-3157`）。
 *  提交拦截口径（照 dsh-sidenote 的 `submitNativeWithContext` ＋ `send.ts` 事务）：
 *    1. 清掉上次失败留在草稿开头的协议块（防叠加）；2. 前插本次前缀（宿主 CAS）→ 等一拍回读确认；
 *    3. 确认不过就**回滚**并报错（不掺入、留下这批）；4. 过了才走原生 submit ＋ `markSent`。
 *  直投那条（草稿空但这批有批注）只走能唤醒会话的那条路：网关 RPC 或把那条会话装载后用它的 `prompt`；
 *  取不到面就如实报错，不悄悄改道，也不让抛错把回执吞掉。
 *  限制：`try` 只包 `await`（§陷阱 8）；投递现场日志走代发（`writes.delivLog`）。 */
import { postToPage } from './bridge';
import { currentSessionId, gatewayPrompt, inputForSession, retainSession, snap, usingSession } from './host';
import { delivLog } from './writes';
import { activeRows, markSent } from './pending';
import { computePrefix, hasReferences, parseProtocolPrefix, protocolBlock } from './protocol';
import { flowFrame, notifyClear, notifyFail } from './state';
import type { ComposerInput, SessionReference } from './types';

/** 上一条还在确认入列中＝本次不重复发。 */
export const submitGate = { pending: false };

function tick(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms || 0));
}

/** 把开头的 `len` 个字符删掉（宿主 CAS；失败不退 `setDraft` 以免丢引用节点）。 */
export function stripPrefix(input: ComposerInput, len: number): boolean {
    if (!len) {
        return false;
    }
    const state = snap(input);
    if (state === null || state.phase !== 'plain') {
        return false;
    }
    try {
        return input.insertText?.('', { start: 0, end: len, draftRev: state.draftRev }) === true;
    } catch {
        return false;
    }
}

/** 原生 submit 之后确认这条真出去了：草稿被清空，或块已不在草稿里（宿主把它取走了）。 */
export async function confirmAdmission(input: ComposerInput, block: string): Promise<boolean> {
    const marks = [200, 600, 1200, 2000];
    for (const wait of marks) {
        await tick(wait);
        const state = snap(input);
        const draft = state === null ? '' : state.draft;
        if (draft.trim() === '') {
            return true;
        }
        if (block !== '' && draft.indexOf(block) < 0 && !parseProtocolPrefix(draft)) {
            return true;
        }
    }
    return false;
}

/** 回滚：把草稿开头那个协议块（连同紧跟的换行）删掉；不按长度瞎切，避免删到用户的字。 */
export function rollbackPrepend(input: ComposerInput): boolean {
    const state = snap(input);
    if (state === null || state.phase !== 'plain') {
        return false;
    }
    const prefix = parseProtocolPrefix(state.draft);
    if (prefix === null) {
        return false;
    }
    let len = prefix.length;
    while (len < state.draft.length && state.draft.charAt(len) === '\n') {
        len += 1;
    }
    return stripPrefix(input, len);
}

/** 把这一批批注拼进草稿再发（两条路都失败时必须给出可见原因·不再静默）。 */
export async function submitWithContext(
    native: (mode?: unknown, source?: unknown) => void,
    sid: string,
    mode: unknown,
    source: unknown
): Promise<boolean> {
    if (submitGate.pending) {
        try {
            console.log('[novel-creator] 上一条还在确认入列中·本次不重复发');
        } catch {
            /* 没有 console 环境就算了 */
        }
        return false;
    }
    const rows = activeRows(sid);
    if (rows.length === 0) {
        native(mode, source);
        return true;
    }
    const input = inputForSession(sid);
    if (input === null) {
        notifyFail(null, '批注没发出去：拿不到这个会话的输入框句柄（批注仍留在右侧批注栏里）');
        return false;
    }
    const state = snap(input);
    if (state === null || state.phase !== 'plain' || state.draft.trimStart().startsWith('/')) {
        native(mode, source);
        return true;
    }
    const block = protocolBlock(rows);
    const lead = parseProtocolPrefix(state.draft);
    if (lead !== null) {
        const ok = stripPrefix(input, lead.length);
        try {
            console.log('[novel-creator] 清掉上次留下的协议块 ' + lead.length + ' 字符：' + ok);
        } catch {
            /* 没有 console 环境就算了 */
        }
        if (!ok) {
            notifyFail(input, '草稿里上次留下的协议块清不掉·请手动删掉开头那段');
            return false;
        }
    }
    const base = snap(input);
    if (base === null) {
        native(mode, source);
        return true;
    }
    const prefix = computePrefix(block, base.draft.trim() === '');
    let applied = false;
    try {
        applied = input.insertText?.(prefix, { start: 0, end: 0, draftRev: base.draftRev }) === true;
    } catch {
        applied = false;
    }
    if (!applied && !hasReferences(base) && typeof input.setDraft === 'function') {
        try {
            input.setDraft(prefix + base.draft);
            applied = true;
        } catch {
            applied = false;
        }
    }
    if (!applied) {
        notifyFail(input, '批注没能拼进这条消息（草稿被占用）·批注仍留在右侧批注栏里');
        return false;
    }
    await tick(60);
    const after = snap(input);
    const want = prefix + base.draft;
    const afterDraft = after === null ? '' : after.draft;
    const norm = (text: string): string => text.replace(/\s+$/g, '');
    const okDraft = afterDraft === want || norm(afterDraft) === norm(want) || afterDraft.startsWith(prefix.trimEnd());
    if (!okDraft) {
        // 宿主把插入规范化了或插进了别处：按「草稿开头真正的协议块」精确回滚（不按长度瞎切）。
        rollbackPrepend(input);
        notifyFail(
            input,
            '宿主的输入框没有接住这批前缀（已回滚·草稿未改动）· 请把 console 里以 [novel-creator] 开头的几行发给开发者'
        );
        return false;
    }
    const numbers = rows.map((row) => Number(row.number) || 0);
    submitGate.pending = true;
    let admitted = false;
    try {
        native(mode, source);
        admitted = await confirmAdmission(input, block);
    } catch (error) {
        try {
            console.log('[novel-creator] 发送调用抛错：' + (error instanceof Error ? error.message : String(error)));
        } catch {
            /* 没有 console 环境就算了 */
        }
        admitted = false;
    } finally {
        submitGate.pending = false;
    }
    if (admitted) {
        markSent(sid, numbers);
        try {
            console.log('[novel-creator] 随消息发出 ' + rows.length + ' 条批注（已确认这条发出去了）');
        } catch {
            /* 没有 console 环境就算了 */
        }
        return true;
    }
    // 没入列：把拼进去的块精确撤掉，批注原样留在上方这批，用户自己写的正文不动。
    const again = snap(input);
    const lead2 = again === null ? null : parseProtocolPrefix(again.draft);
    if (lead2 !== null) {
        try {
            stripPrefix(input, lead2.length);
        } catch {
            /* 撤不掉就把红字留给用户 */
        }
    }
    notifyFail(input, '这条没有发出去（宿主没接收）·已把批注从草稿里撤掉·批注仍在右侧批注栏里');
    return false;
}

export interface DeliveryResult {
    ok: boolean;
    via: string;
    reason: string;
}

/** 直接投递给绑定的那条会话：只走能唤醒它的那条路（界面那条 `conversation.send` 只把消息塞进收件箱等下一轮，冷会话永远不动）。 */
export async function sendAsMessage(sid: string, text: string): Promise<DeliveryResult> {
    if (sid === '' || text === '') {
        return { ok: false, via: '', reason: '没有目标会话，或这一笔没有内容' };
    }
    const why: string[] = [];
    // 一、网关那条 RPC（跨会话插件 `session_send` 用的就是它·会把没在跑的会话唤醒）。
    const prompt = gatewayPrompt();
    if (prompt !== null) {
        try {
            const reply = await prompt({
                requestId: 'ncp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
                sessionId: sid,
                mode: 'queue',
                content: [{ type: 'text', text }],
                clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            });
            if (reply && reply.ok) {
                return { ok: true, via: 'gateway', reason: '' };
            }
            why.push(
                '网关：' + String((reply && reply.error && (reply.error.message || reply.error.code)) || '没收下')
            );
        } catch (error) {
            why.push('网关取用失败：' + String(error instanceof Error ? error.message : error));
        }
    } else {
        why.push('网关：remote.session.prompt 不在');
    }
    // 二、按 sid 把那条会话装载起来·用它自己的 prompt（界面上发消息走的就是它·空闲会话会开始一轮）。
    const using = usingSession(sid, async (reference: SessionReference) => {
        const session = reference && reference.binding ? reference.binding.session : null;
        if (!session || typeof session.prompt !== 'function') {
            return { ok: false, via: '', reason: '那条会话没给出发消息的面' };
        }
        const res = await session.prompt([{ type: 'text', text }], 'queue');
        return res && res.ok
            ? { ok: true, via: 'session.prompt', reason: '' }
            : {
                  ok: false,
                  via: '',
                  reason: String((res && res.error && (res.error.message || res.error.code)) || '宿主没收下'),
              };
    });
    if (using === null) {
        why.push('装载投递：sessions.using 不在');
    } else {
        try {
            const out = (await using) as DeliveryResult | null;
            if (out && out.ok) {
                return { ok: true, via: out.via ?? '', reason: '' };
            }
            why.push('装载投递：' + String((out && out.reason) || '没成'));
        } catch (error) {
            why.push('装载投递失败：' + String(error instanceof Error ? error.message : error));
        }
    }
    return { ok: false, via: '', reason: why.join(' ｜ ') };
}

interface ReplyEntry {
    text: string;
    at: number;
    ended: number;
    got: number;
}

interface WatchState {
    offs: (() => void)[];
    timer: ReturnType<typeof setTimeout> | 0;
}

/** 回件盯梢：投递成功后盯住那条会话的事件窗口，它一回话就把原文送回页面（多个请求共用一个盯梢）。
 *  回完一个回合后闲置 90 秒就放手，最长盯一刻钟，不长期占着那条会话。 */
const replyWatch = new Map<string, WatchState>();
/** 你离开这个标签再回来＝页面是个新实例：这一份里存着最近一次回件，页面一就绪就补投一次。 */
const replyLast = new Map<string, ReplyEntry>();

export function replayReplies(): void {
    replyLast.forEach((entry, sid) => {
        if (entry.text !== '') {
            postToPage({ type: 'flow:reply', sid, text: entry.text, at: entry.at });
        }
        if (entry.ended) {
            postToPage({ type: 'flow:reply:end', sid, got: entry.got ? 1 : 0 });
        }
    });
}

export function watchReplies(sid: string): void {
    if (sid === '' || replyWatch.has(sid)) {
        return;
    }
    const ref = retainSession(sid);
    if (ref === null) {
        return;
    }
    const state: WatchState = { offs: [], timer: 0 };
    replyWatch.set(sid, state);
    const post = (payload: Record<string, unknown>): void => {
        postToPage({ ...payload, sid });
    };
    const release = (why: string): void => {
        if (replyWatch.get(sid) !== state) {
            return;
        }
        replyWatch.delete(sid);
        for (const off of state.offs) {
            try {
                off();
            } catch {
                /* 注销失败不影响收摊 */
            }
        }
        try {
            ref.release();
        } catch {
            /* 已释放 */
        }
        if (state.timer) {
            clearTimeout(state.timer);
        }
        try {
            console.log('[novel-creator] 回件盯梢收：' + String(sid).slice(0, 8) + ' ' + String(why ?? ''));
        } catch {
            /* 没有 console 环境就算了 */
        }
    };
    const arm = (ms: number): void => {
        if (state.timer) {
            clearTimeout(state.timer);
        }
        state.timer = setTimeout(() => release('到点'), ms);
    };
    void (async () => {
        try {
            await ref.ready;
        } catch {
            release('那条会话没开起来');
            return;
        }
        const events = ref.binding ? ref.binding.eventSource : null;
        if (!events || typeof events.getSnapshot !== 'function' || typeof events.subscribe !== 'function') {
            release('那条会话没给事件窗口');
            return;
        }
        let gotText = false;
        const seen = new Set<number>();
        try {
            for (const entry of events.getSnapshot().entries ?? []) {
                const seq = entry && entry.event ? entry.event.seq : undefined;
                if (typeof seq === 'number') {
                    seen.add(seq);
                }
            }
        } catch {
            /* 取不到快照就从下一笔开始看 */
        }
        const scan = (): void => {
            let window: { entries?: { event?: { seq?: number; type?: string; time?: number; data?: unknown } }[] };
            try {
                window = events.getSnapshot();
            } catch {
                return;
            }
            for (const entry of window.entries ?? []) {
                const event = entry && entry.event;
                if (!event || typeof event.seq !== 'number' || seen.has(event.seq)) {
                    continue;
                }
                seen.add(event.seq);
                if (event.type === 'assistant/message') {
                    const message = (event.data as { message?: { content?: unknown } } | undefined)?.message;
                    const parts = Array.isArray(message?.content) ? message.content : [];
                    const text = parts
                        .filter((part) => {
                            const item = part as { type?: unknown; text?: unknown };
                            return item && item.type === 'text' && typeof item.text === 'string';
                        })
                        .map((part) => String((part as { text: string }).text))
                        .join('\n')
                        .trim();
                    if (text !== '') {
                        gotText = true;
                        const at = Number(event.time) || Date.now();
                        replyLast.set(sid, { text, at, ended: 0, got: 1 });
                        delivLog({ kind: 'reply', sid, words: text.length, at });
                        post({ type: 'flow:reply', text, at });
                        arm(90000);
                    }
                } else if (event.type === 'turn/end') {
                    // 这一轮跑完＝自然终点：已回过话当场收；没回过话只再等 10 秒（不把「一刻钟」当默认口径）。
                    const last = replyLast.get(sid) ?? { text: '', at: Date.now(), ended: 0, got: 0 };
                    last.ended = 1;
                    last.got = gotText ? 1 : 0;
                    replyLast.set(sid, last);
                    delivLog({ kind: 'replyend', sid, got: gotText ? 1 : 0 });
                    post({ type: 'flow:reply:end', got: gotText ? 1 : 0 });
                    if (gotText) {
                        release('这一轮已回话·收');
                    } else {
                        arm(10000);
                    }
                }
            }
        };
        state.offs.push(events.subscribe(scan));
        arm(900000);
    })();
}

/** 发送位与 Enter 的共同入口：草稿空→直投一条消息；草稿有字→拼进正文那条事务。 */
export async function sendRows(sid: string): Promise<boolean> {
    if (sid === '' || submitGate.pending) {
        return false;
    }
    const rows = activeRows(sid);
    if (rows.length === 0) {
        return false;
    }
    const numbers = rows.map((row) => Number(row.number) || 0);
    const block = protocolBlock(rows);
    const input = inputForSession(sid);
    const state = input === null ? null : snap(input);
    const draft = state === null ? '' : state.draft;
    const attachments = state && Array.isArray(state.attachmentIds) ? state.attachmentIds.length : 0;
    notifyClear();
    if (draft.trim() === '' && attachments === 0) {
        const out = await sendAsMessage(sid, block);
        if (out.ok) {
            markSent(sid, numbers);
            try {
                console.log('[novel-creator] 这批 ' + rows.length + ' 条批注已作为一条消息发出');
            } catch {
                /* 没有 console 环境就算了 */
            }
            return true;
        }
        if (input === null) {
            notifyFail(null, '批注没发出去：' + out.reason + '（批注仍留在右侧批注栏里）');
            return false;
        }
        try {
            console.log('[novel-creator] 直投没成，退回草稿事务：' + out.reason);
        } catch {
            /* 没有 console 环境就算了 */
        }
    }
    if (input === null) {
        notifyFail(null, '批注没发出去：拿不到这个会话的输入框句柄（批注仍留在右侧批注栏里）');
        return false;
    }
    return await submitWithContext(
        (mode?: unknown) => {
            if (typeof input.submit === 'function') {
                input.submit(mode);
            }
        },
        sid,
        undefined,
        'seat'
    );
}

/** 页面点名投递：把一条处理请求投给绑定的那条会话（不拦「正在回复」·网关那条 RPC 用 `mode:'queue'` 会排到它那一轮之后）。 */
export async function deliverAsk(sid: string, block: string): Promise<DeliveryResult> {
    let out: DeliveryResult;
    try {
        out = await sendAsMessage(sid, block);
    } catch (error) {
        out = { ok: false, via: '', reason: '投递抛错：' + String(error instanceof Error ? error.message : error) };
    }
    if (out.ok) {
        watchReplies(sid);
    }
    return out;
}

/** 当前会话的输入框句柄（发提示用；宿主句柄拿不到时还有 dock 那行红字）。 */
export function noticeTargetForCurrent(): ComposerInput | null {
    const sid = currentSessionId();
    return sid === '' ? null : inputForSession(sid);
}

/** 嵌页在不在（点名投递的回执要落回它）。 */
export function pageAttached(): boolean {
    const frame = flowFrame();
    return Boolean(frame && frame.contentWindow);
}
