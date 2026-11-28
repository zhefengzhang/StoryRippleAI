/** 投递＝嵌页「点名投给某条会话」那一条路（旧 `client.js:3010-3157`）。
 *  只走能唤醒会话的那两条：网关 RPC 或把那条会话装载后用它的 `prompt`（界面那条 `conversation.send` 只把消息塞进
 *  收件箱等下一轮·冷会话永远不动）；取不到面就如实报错，不悄悄改道，也不让抛错把回执吞掉。
 *  「随消息发出」那一段事务（草稿前插协议块→确认入列→原生 submit）已随会话侧批注剥到独立插件·这里不再留。
 *  限制：`try` 只包 `await`（§陷阱 8）；插件这一侧的投递现场日志随剥离删净——
 *        页面自己那一笔仍落 `可视化/事件/投递.jsonl`（`packages/ui/src/shell/aiRailAsk.ts`）。 */
import { postToPage } from './bridge';
import { gatewayPrompt, retainSession, usingSession } from './host';
import { flowFrame } from './state';
import type { SessionReference } from './types';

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
                        post({ type: 'flow:reply', text, at });
                        arm(90000);
                    }
                } else if (event.type === 'turn/end') {
                    // 这一轮跑完＝自然终点：已回过话当场收；没回过话只再等 10 秒（不把「一刻钟」当默认口径）。
                    const last = replyLast.get(sid) ?? { text: '', at: Date.now(), ended: 0, got: 0 };
                    last.ended = 1;
                    last.got = gotText ? 1 : 0;
                    replyLast.set(sid, last);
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

/** 嵌页在不在（点名投递的回执要落回它）。 */
export function pageAttached(): boolean {
    const frame = flowFrame();
    return Boolean(frame && frame.contentWindow);
}
