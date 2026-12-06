/** 右栏「对话」区＝交给会话的每一笔与它的回话（旧平台 `paintChat()`＋`chatItem()` 那一份·类名照旧不改）。
 *  使用时机：`aiRail.ts` 建这一块的 DOM；一笔投递由 `aiRailAsk.ts` 落四态（`pushAsk` → `markAsk`／`markNoAck`），
 *            会话回话走 `pushReply`／`noteTurnEnd`（插件盯住那条会话的事件窗口·一回话就送回来）。
 *  口径：这一份流存本机（`chatStore.ts`·与引用芯片清单同一套）——刷新、关标签、重开浏览器都接得回来；
 *        插件在页面重连时仍补投最近回件·这里按 `sid|atMs|头 80 字` 去重·接回来的那一份也种进表·不重复落；
 *        接收方现场状态（插件 `flow:live`·v3.2 起）在对话流末尾挂一行（`.ch-live`·瞬态·不进本机存·文案在 `./aiRailLive`）；
 *        回执对不上号就明说对不上号，绝不落到「最近一条」；
 *        样式全吃逐字节件：`.ch-it`／`.ch-me`／`.ch-ai`／`.ch-who`／`.ch-tx`／`.ch-rf`／`.ch-card-s`／`.ch-card-a`／`.ch-empty`
 *        （`legacy-2.css:176-201`、`:257-261`·不新写一条规则）。 */
import { el } from '@ui/runtime/dom';
import { keepMax, loadSavedChat, saveChat } from '@ui/shell/chatStore';
import { liveWord, turnEndWord, type LiveInfo } from '@ui/shell/aiRailLive';
import * as ch from '@ui/shell/aiRailChat.css';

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
    /** 原毫秒时刻（AI 回件＝插件报的那一拍·接回来时按它重建去重键）。 */
    atMs: number;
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
    /** 投递回执（成／败）。`unknown`＝这一份流里没这一笔（清空过）·`stale`＝这一笔早落定过。 */
    markAsk(askId: string, ok: boolean, reason: string): MarkResult;
    /** 到点没回执：这一笔改成「说不清」并把原因说出来（不判成功也不判失败）。 */
    markNoAck(askId: string, why: string): MarkResult;
    /** 会话回话：原文照录进对话流·并把这一会话在等的那一笔改成「它已回话」。`false`＝这一条已经落过。 */
    pushReply(sid: string, text: string, at: number): boolean;
    /** 那一轮跑完（`got`＝0＝这一轮没出文本：把「说不清」按 `reason`／`why` 说出来）。 */
    noteTurnEnd(sid: string, got: number, reason: string, why: string): void;
    /** 接收方现场（插件 `flow:live`）：`state`＝start／thinking／tool／writing 挂一行·`idle` 清掉。瞬态·不进本机存。 */
    setLive(sid: string, state: string, turn: number, step: number, name: string): void;
    /** 一行系统记录（对不上号、引用被裁这类要说出口的事）。 */
    pushSys(text: string): void;
    /** 清空这一栏（连本机存的那一份一起清·不动批注件）。 */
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

export function createAiRailChat(deps: AiRailChatDeps): AiRailChat {
    const box = el('div', { class: `${ch.chatBox} off` });
    box.id = 'ar-chat';
    box.setAttribute('aria-label', 'AI 创作对话');
    /** 接回上一次那份流：存时还在「投递中」的那一笔，它的回执定时器随刷新没了——接回来改成「说不清」
     *  （回执后到仍由 `settle` 覆盖落定）；AI 回件按 `atMs` 种进去重表——插件补投的同一回件不重复落。 */
    const entries: ChatEntry[] = loadSavedChat();
    const seenReply = new Set<string>();
    /** 接收方现场（按 sid 一份·插件 `flow:live` 驱动·瞬态）。 */
    const liveBySid = new Map<string, LiveInfo>();
    for (const entry of entries) {
        if (entry.by === 'me' && entry.state === 'sending') {
            entry.state = 'noack';
            entry.reason = '页面刷新过·这一笔的回执没落到新页上·不知道送没送到';
        }
        if (entry.by === 'ai' && entry.atMs > 0) {
            seenReply.add(`${entry.sid}|${entry.atMs}|${entry.text.slice(0, 80)}`);
        }
    }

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
        const chip = el('div', { class: ch.refBadge });
        chip.append(el('i', { text: '@' }));
        chip.append(document.createTextNode(ref.label));
        chip.title = ref.path;
        return chip;
    }

    function renderEntry(entry: ChatEntry): HTMLElement {
        if (entry.by === 'sys') {
            const line = el('div', { class: ch.sysLine });
            line.append(document.createTextNode(entry.text));
            line.append(el('span', { text: entry.at }));
            return line;
        }
        const wrap = el('div', { class: ch.item });
        const bubble = el('div', { class: entry.by === 'ai' ? ch.ai : ch.mine });
        bubble.append(el('div', { class: ch.who, text: `${entry.who} · ${entry.at}` }));
        for (const ref of entry.refs) {
            bubble.append(refChip(ref));
        }
        bubble.append(el('div', { class: ch.text, text: entry.text }));
        // 四态只长在「交出去的那一笔」上：回话与系统记录不跟着报状态。
        const word = entry.by === 'me' ? stateWord(entry) : '';
        if (word !== '') {
            bubble.append(el('div', { class: ch.state, text: word }));
        }
        if (entry.by === 'me' && entry.state === 'failed') {
            // 明确没发出去才给「再交一次」；没回执那一态不给（重发就是把同一笔投两遍）。
            const acts = el('div', { class: 'ch-card-a' });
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

    /** 对话流末尾那一行现场指示（空串态也挂：刚清空但它还在跑）。 */
    function appendLive(): void {
        for (const info of liveBySid.values()) {
            const word = liveWord(info);
            if (word === '') {
                continue;
            }
            const line = el('div', { class: 'ch-live' });
            line.append(el('i', { class: 'ch-live-dot' }));
            line.append(document.createTextNode(word));
            box.append(line);
        }
    }

    function paint(): void {
        // 流每改一次就落一份本机存（投递／回执／回话／系统行／清空都过这一笔画·现场指示是瞬态·不进这一份）。
        saveChat(entries);
        box.replaceChildren();
        if (entries.length === 0) {
            const empty = el('div', { class: ch.empty });
            empty.append(el('b', { text: '说一句要做什么，就交给绑定的那条会话' }));
            empty.append(el('span', { text: '点过的引用折成 @ 数据件路径一起带走（只点引用不写字也能发）' }));
            empty.append(el('b', { text: '它回话会落回这一栏' }));
            empty.append(el('span', { text: '投递中／已送到／没发出去／它已回话·没落地就不写「已送到」' }));
            box.append(empty);
            appendLive();
            return;
        }
        for (const entry of entries) {
            box.append(renderEntry(entry));
        }
        appendLive();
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
                atMs: Date.now(),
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
                atMs: at,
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
        noteTurnEnd(sid, got, reason, why): void {
            const hadLive = liveBySid.delete(sid);
            if (got !== 0) {
                if (hadLive) {
                    paint();
                }
                return;
            }
            const waiting = pendingFor(sid);
            if (waiting === null) {
                if (hadLive) {
                    paint();
                }
                return;
            }
            waiting.state = 'silent';
            waiting.reason = turnEndWord(reason, why);
            paint();
        },
        setLive(sid, state, turn, step, name): void {
            if (sid === '') {
                return;
            }
            if (state === 'idle') {
                if (!liveBySid.delete(sid)) {
                    return;
                }
            } else {
                liveBySid.set(sid, { state, turn, step, name });
            }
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
                atMs: Date.now(),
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
