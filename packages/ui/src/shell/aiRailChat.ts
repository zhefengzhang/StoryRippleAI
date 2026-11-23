/** 右栏「对话」区＝交给会话的每一笔与它的回话（旧平台 `paintChat()`＋`chatItem()` 那一份·类名照旧不改）。
 *  使用时机：`aiRail.ts` 建这一块的 DOM；一笔投递由 `aiRailAsk.ts` 落四态（`pushAsk` → `markAsk`／`markNoAck`），
 *            会话回话走 `pushReply`／`noteTurnEnd`（插件盯住那条会话的事件窗口·一回话就送回来）。
 *  限制：只在本机内存里——会话历史不在平台这一侧存（插件在页面重连时补投最近回件·这里按 `sid|at|头 80 字` 去重·不重复落）；
 *        回执对不上号就明说对不上号，绝不落到「最近一条」；
 *        样式全吃逐字节件：`.ch-it`／`.ch-me`／`.ch-ai`／`.ch-who`／`.ch-tx`／`.ch-rf`／`.ch-card-s`／`.ch-card-a`／`.ch-empty`
 *        （`legacy-2.css:176-201`、`:257-261`·不新写一条规则）。 */
import { el } from '@ui/common/cells';

/** 一笔投递在对话流里的态：投递中／已送到／没发出去／它已回话，外加两种说不清的（没回执·那一轮没出文本）。 */
export type AskState = 'sending' | 'sent' | 'failed' | 'replied' | 'noack' | 'silent';

/** 一条随话带走的引用（`label`＝右栏那枚引用标签·`path`＝折出来的数据件路径·`kind`＝那一行怎么读）。 */
export interface ChatRef {
    path: string;
    label: string;
    kind: string;
}

/** 对话流里的一条。 */
export interface ChatEntry {
    by: 'me' | 'ai' | 'sys';
    who: string;
    at: string;
    text: string;
    refs: ChatRef[];
    askId: string;
    sid: string;
    /** 这一笔交给谁（绑定的那条会话的名字）。 */
    to: string;
    state: AskState;
    reason: string;
}

/** 回执落定的三种结果（调用侧据此决定要不要再说一句）。 */
export type MarkResult = 'settled' | 'unknown' | 'stale';

export interface AiRailChatDeps {
    /** 「再交一次」＝把这一笔原文交回投递出口（怎么重发归 `aiRailAsk.ts`）。 */
    retry(entry: ChatEntry): void;
}

export interface AiRailChat {
    readonly node: HTMLElement;
    /** 一笔投递进对话流（先落「投递中」·后续按 `askId` 只改它自己那一条）。 */
    pushAsk(askId: string, sid: string, to: string, text: string, refs: ChatRef[]): ChatEntry;
    /** 投递回执（成／败）。`unknown`＝这一屏没这一笔（页面重开过）·`stale`＝这一笔早落定过。 */
    markAsk(askId: string, ok: boolean, reason: string): MarkResult;
    /** 到点没回执：这一笔改成「说不清」并把原因说出来（不判成功也不判失败）。 */
    markNoAck(askId: string, why: string): MarkResult;
    /** 会话回话：原文照录进对话流·并把这一会话在等的那一笔改成「它已回话」。`false`＝这一条已经落过。 */
    pushReply(sid: string, text: string, at: number): boolean;
    /** 那一轮跑完（`got`＝0＝这一轮没出文本：把「说不清」说出来）。 */
    noteTurnEnd(sid: string, got: number): void;
    /** 一行系统记录（对不上号、引用被裁这类要说出口的事）。 */
    pushSys(text: string): void;
    /** 清空这一栏（只清本机·不动批注件）。 */
    clear(): void;
    paint(): void;
}

function pad(value: number): string {
    return value < 10 ? `0${value}` : String(value);
}

function stampOf(ms: number): string {
    const d = new Date(ms);
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 对话流最多留这么多条（旧 `CHAT.length > 200` 同尺）。 */
const keepMax = 200;

export function createAiRailChat(deps: AiRailChatDeps): AiRailChat {
    const box = el('div', 'ar-chat off');
    box.id = 'ar-chat';
    box.setAttribute('aria-label', 'AI 创作对话');
    const entries: ChatEntry[] = [];
    const seenReply = new Set<string>();

    function stateWord(entry: ChatEntry): string {
        if (entry.state === 'sending') {
            return '投递中…';
        }
        if (entry.state === 'sent') {
            return entry.to === '' ? '已送到' : `已送到「${entry.to}」`;
        }
        if (entry.state === 'failed') {
            return `没发出去：${entry.reason}`;
        }
        if (entry.state === 'replied') {
            return '它已回话';
        }
        return entry.reason;
    }

    /** 找这一会话还在等的那一笔（最老的一条·回件按投递顺序落）。 */
    function pendingFor(sid: string): ChatEntry | null {
        for (const entry of entries) {
            if (
                entry.by === 'me' &&
                entry.sid === sid &&
                (entry.state === 'sending' || entry.state === 'sent' || entry.state === 'noack')
            ) {
                return entry;
            }
        }
        return null;
    }

    function entryByAsk(askId: string): ChatEntry | null {
        for (const entry of entries) {
            if (entry.by === 'me' && entry.askId === askId) {
                return entry;
            }
        }
        return null;
    }

    function settle(askId: string, state: AskState, reason: string): MarkResult {
        const entry = entryByAsk(askId);
        if (entry === null) {
            return 'unknown';
        }
        if (entry.state !== 'sending' && entry.state !== 'noack') {
            return 'stale';
        }
        entry.state = state;
        entry.reason = reason;
        paint();
        return 'settled';
    }

    function refChip(ref: ChatRef): HTMLElement {
        const chip = el('div', 'ch-rf');
        chip.append(el('i', null, '@'));
        chip.append(document.createTextNode(ref.label));
        chip.title = ref.path;
        return chip;
    }

    function renderEntry(entry: ChatEntry): HTMLElement {
        if (entry.by === 'sys') {
            const line = el('div', 'ch-sys');
            line.append(document.createTextNode(entry.text));
            line.append(el('span', null, entry.at));
            return line;
        }
        const wrap = el('div', 'ch-it');
        const bubble = el('div', entry.by === 'ai' ? 'ch-ai' : 'ch-me');
        bubble.append(el('div', 'ch-who', `${entry.who} · ${entry.at}`));
        for (const ref of entry.refs) {
            bubble.append(refChip(ref));
        }
        bubble.append(el('div', 'ch-tx', entry.text));
        // 四态只长在「交出去的那一笔」上：回话与系统记录不跟着报状态。
        const word = entry.by === 'me' ? stateWord(entry) : '';
        if (word !== '') {
            bubble.append(el('div', 'ch-card-s', word));
        }
        if (entry.by === 'me' && entry.state === 'failed') {
            // 明确没发出去才给「再交一次」；没回执那一态不给（重发就是把同一笔投两遍）。
            const acts = el('div', 'ch-card-a');
            const again = document.createElement('button');
            again.type = 'button';
            again.className = 'act';
            again.textContent = '再交一次';
            again.title = '把这一笔原文再交一次（换个号·引用照带）';
            again.addEventListener('click', () => {
                deps.retry(entry);
            });
            acts.append(again);
            bubble.append(acts);
        }
        wrap.append(bubble);
        return wrap;
    }

    function paint(): void {
        box.replaceChildren();
        if (entries.length === 0) {
            const empty = el('div', 'ch-empty');
            empty.append(el('b', null, '说一句要做什么，就交给绑定的那条会话'));
            empty.append(el('span', null, '框里说什么就原样发过去·点过的引用折成 @ 数据件路径一起带走'));
            empty.append(el('b', null, '它回话会落回这一栏'));
            empty.append(el('span', null, '投递中／已送到／没发出去／它已回话·都在这一栏里·没落地就不写「已送到」'));
            box.append(empty);
            return;
        }
        for (const entry of entries) {
            box.append(renderEntry(entry));
        }
        box.scrollTop = box.scrollHeight;
    }

    // 空态也要先画出来：不然刚进来的那一屏这一栏是白的·看不出它能干什么。
    paint();

    return {
        node: box,
        pushAsk(askId, sid, to, text, refs): ChatEntry {
            const entry: ChatEntry = {
                by: 'me',
                who: '负责人',
                at: stampOf(Date.now()),
                text,
                refs,
                askId,
                sid,
                to,
                state: 'sending',
                reason: '',
            };
            entries.push(entry);
            if (entries.length > keepMax) {
                entries.splice(0, entries.length - keepMax);
            }
            paint();
            return entry;
        },
        markAsk(askId, ok, reason): MarkResult {
            return settle(askId, ok ? 'sent' : 'failed', ok ? '' : reason);
        },
        markNoAck(askId, why): MarkResult {
            return settle(askId, 'noack', why);
        },
        pushReply(sid, text, at): boolean {
            if (text === '') {
                return false;
            }
            const key = `${sid}|${at}|${text.slice(0, 80)}`;
            if (seenReply.has(key)) {
                return false;
            }
            seenReply.add(key);
            entries.push({
                by: 'ai',
                who: 'AI',
                at: stampOf(at),
                text,
                refs: [],
                askId: '',
                sid,
                to: '',
                state: 'sending',
                reason: '',
            });
            const waiting = pendingFor(sid);
            if (waiting !== null) {
                waiting.state = 'replied';
                waiting.reason = '';
            }
            if (entries.length > keepMax) {
                entries.splice(0, entries.length - keepMax);
            }
            paint();
            return true;
        },
        noteTurnEnd(sid, got): void {
            if (got !== 0) {
                return;
            }
            const waiting = pendingFor(sid);
            if (waiting === null) {
                return;
            }
            waiting.state = 'silent';
            paint();
        },
        pushSys(text): void {
            entries.push({
                by: 'sys',
                who: '',
                at: stampOf(Date.now()),
                text,
                refs: [],
                askId: '',
                sid: '',
                to: '',
                state: 'sending',
                reason: '',
            });
            if (entries.length > keepMax) {
                entries.splice(0, entries.length - keepMax);
            }
            paint();
        },
        clear(): void {
            entries.length = 0;
            seenReply.clear();
            paint();
        },
        paint,
    };
}
