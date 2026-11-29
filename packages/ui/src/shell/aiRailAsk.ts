/** 「交给 AI」那条投递出口＝页面点名绑定的会话 → `flow:ask` → 插件投进那条会话 → 回执与会话回话落回对话区。
 *  使用时机：`aiRail.ts` 建钮／输入框／hint；这一件管闸门（没嵌／没绑定＝不发）、引用折 refs、投递状态机与「再交一次」。
 *  限制：**没绑定就不许发**——退到「承载这个标签的那个会话」就是「卡上写已送到、绑定会话那头啥也没收到」的根
 *        （插件侧 `apps/plugin/src/flowView.ts` 同样拒没点名的投递·两边各拦一道）；
 *        框里说什么就原样发过去（不加工、不摘要）·引用只折成数据件路径（`<ref path=… kind=…/>`）带着走；
 *        12 秒没回执不判成功也不判失败：把「不知道送没送到」说出来·这一态不给「再交一次」（重发＝同一笔投两遍）；
 *        绑的那条在不在宿主目录里不在这里断言（页面那份清单可能不新鲜）：让插件查完回原因·回信落在这一栏；
 *        每一笔往 `POST /api/delivlog` 落一行（页面侧·`kind` 带 `page-` 前缀·诊断件落不进去不挡正事）；
 *        面板侧的一笔「交给会话」（`ctx.askSession`·新段／新拍这类）走同一道闸门与同一条 `dispatch`·不另开发送链。 */
import type { DataFileEntry } from '@contracts';
import type { AskDraft, AskSessionResult, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import type { AiRailChat, ChatEntry, ChatRef } from '@ui/shell/aiRailChat';
import type { FlowAskItem, FlowAskRef, FlowEvent } from '@ui/shell/embed';

/** 到点没回执就把它说出来（旧 `askSend()` 那条 12 秒同尺）。 */
const noAckMs = 12000;

/* 一笔带走的引用条数不设上限（负责人 2026-11-28 定：预期是不限制——想引多少条批注就带走多少条）：
 *  只按「能不能折成数据件路径」剔，不按条数截；插件那一侧同样不截。 */

/** 折好的一条引用：`path` 交给插件·`label` 与 `kind` 给对话区显示与重发。 */
interface Folded {
    path: string;
    label: string;
    kind: string;
}

export interface AiRailAskDeps {
    readonly ctx: UiContext;
    readonly chat: AiRailChat;
    readonly input: HTMLTextAreaElement;
    readonly send: HTMLButtonElement;
    readonly hint: HTMLElement;
    /** 出口＝嵌页那一层（`embed.ask`·没嵌这一屏就发不出去）。 */
    askOut(item: FlowAskItem): boolean;
    /** 这一屏是不是嵌在会话标签里（没嵌＝没有插件桥）。 */
    embedded(): boolean;
    /** 接这一屏的插件报的版本（没听到握手＝空串·没回执时要把它说出来）。 */
    bridgeVer(): string;
    /** 右栏「交给」绑定的那一条（空串＝没绑定·这一笔就不发）。 */
    boundSid(): string;
    boundTitle(): string;
    /** 这一屏攒着的引用标签（`第18章·拍3.2`／`第18章#7`）。 */
    quotes(): readonly string[];
    /** 发出去就把引用芯片清掉（下一次要重新点·不把上一笔的引用默默带走）。 */
    clearQuotes(): void;
    /** 已引用的 skill 拼成话头（旧 `99b-layer.js:4635` 口径：`引用 skill：/目录名（简名）· 原话`）。可选＝那一栏没接。 */
    wrapSkill?(text: string): string;
    /** 发出去之后把 skill 引用也清掉（与引用芯片同一次清）。可选＝那一栏没接。 */
    clearSkill?(): void;
}

export interface AiRailAsk {
    /** 重算钮的可用性与 hint（每次画完调·绑定与清单换了都走这一条）。 */
    sync(): void;
    /** 点「交给 AI」／Ctrl+Enter。 */
    submit(): Promise<void>;
    /** 「再交一次」：原文与引用照带·换个号重新投。 */
    retry(entry: ChatEntry): void;
    /** 面板侧的一笔「交给会话」（`ctx.askSession` 的落点）：闸门与「交给 AI」钮那两道一模一样·不许绕过。 */
    ask(draft: AskDraft): Promise<AskSessionResult>;
    /** 插件的回信（由 `embed` 转过来）。 */
    onFlow(event: FlowEvent): void;
    destroy(): void;
}

/** 引用标签里认章号：`第18章·拍3.2`／`第18章#7` 去掉尾巴就是章（旧 `99b-layer.js:1719` 那个拼法的来源）。 */
export function chapterOfLabel(label: string): string {
    return label
        .replace(/·拍\S+$/, '')
        .replace(/#\d+$/, '')
        .trim();
}

export function beatOfLabel(label: string): string {
    return /·拍(\S+)$/.exec(label)?.[1] ?? '';
}

export function noteIdOfLabel(label: string): string {
    return /#(\d+)$/.exec(label)?.[1] ?? '';
}

export function createAiRailAsk(deps: AiRailAskDeps): AiRailAsk {
    const { ctx } = deps;
    let seq = 0;
    const timers = new Map<string, number>();

    /** 发不出去的原因（空串＝能发）：闸门只认这两条·不猜别的。 */
    function blockReason(): string {
        if (!deps.embedded()) {
            return '这一屏不是从会话标签里打开的（没有插件桥）·在 DSH 里把这一页开在会话标签下才发得出去';
        }
        if (deps.boundSid() === '') {
            return '先在右侧「交给」里选一条会话再绑定（不绑定就不知道交给谁·这一笔不发到别的会话）';
        }
        return '';
    }

    function logDeliv(rec: {
        kind: string;
        askId: string;
        sid: string;
        ok?: boolean;
        reason?: string;
        words?: number;
        note?: string;
    }): void {
        void requestApi('POST /api/delivlog', rec).catch(() => {
            // 诊断件（`可视化/事件/投递.jsonl`）落不进去不挡正事·插件那一侧另有自己的留痕。
        });
    }

    /** 按项目登记把章号折成那一章的数据件路径（剧情引用吃剧情件·带 `#` 的批注引用吃批注件）。 */
    function filePathOf(
        entries: readonly DataFileEntry[],
        kind: 'design' | 'note',
        chapter: string,
        bookDir: string
    ): string {
        const entry = entries.find((row) => row.kind === kind && row.file.includes('{chapter}'));
        if (entry === undefined) {
            return '';
        }
        const prefix = bookDir === '' || bookDir === '.' ? '' : `${bookDir.replace(/\/+$/, '')}/`;
        return `${prefix}${entry.dir}/${entry.file.replace('{chapter}', chapter)}`;
    }

    async function foldRefs(quotes: readonly string[]): Promise<Folded[]> {
        if (quotes.length === 0) {
            return [];
        }
        let entries: readonly DataFileEntry[] = [];
        let bookDir = '';
        try {
            const project = await ctx.store.loadAs('project');
            const books = await ctx.store.loadAs('books');
            entries = project.dataFiles;
            bookDir = books.rows.find((row) => row.cur)?.dir ?? '';
        } catch (error) {
            deps.chat.pushSys(
                `引用没折成数据件路径（取不到项目登记：${error instanceof Error ? error.message : String(error)}）·这一笔只把话带过去了`
            );
            return [];
        }
        const current = ctx.chapter.current();
        const folded: Folded[] = [];
        const seen = new Set<string>();
        const lost: string[] = [];
        for (const label of quotes) {
            const chapter = chapterOfLabel(label) || current;
            const beat = beatOfLabel(label);
            const noteId = noteIdOfLabel(label);
            const path = filePathOf(entries, noteId === '' ? 'design' : 'note', chapter, bookDir);
            if (chapter === '' || path === '') {
                lost.push(label);
                continue;
            }
            let kind = '剧情';
            if (noteId !== '') {
                kind = `批注#${noteId}`;
            } else if (beat !== '') {
                kind = `剧情·拍${beat}`;
            }
            const key = `${path}|${kind}`;
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            folded.push({ path, label, kind });
        }
        if (lost.length > 0) {
            deps.chat.pushSys(`这几条引用认不出是哪一章的数据件·没带走：${lost.join('、')}`);
        }
        return folded;
    }

    function clearTimer(askId: string): void {
        const timer = timers.get(askId);
        if (timer !== undefined) {
            window.clearTimeout(timer);
            timers.delete(askId);
        }
    }

    /** 到点没回执：不判成功也不判失败·把「不知道送没送到」说出来。 */
    function noteNoAck(askId: string, sid: string): void {
        clearTimer(askId);
        const ver = deps.bridgeVer();
        const why =
            ver === ''
                ? '12 秒没收到插件回执，也没听到插件握手（接这一屏的插件是旧版或没重载）·这一笔不知道送没送到'
                : `12 秒没收到插件回执（插件 ${ver}）·这一笔不知道送没送到`;
        const out = deps.chat.markNoAck(askId, why);
        if (out === 'unknown') {
            deps.chat.pushSys(`这一笔对不上号（${askId}）：这一屏没它·不猜`);
        }
        logDeliv({ kind: 'page-noack', askId, sid, reason: why });
    }

    /** 交出去那一笔的号（空串＝没交出去）：回执按它落定·调用侧把它记进会话请求台账。 */
    function dispatch(sid: string, text: string, folded: Folded[]): string {
        seq += 1;
        const askId = `a${Date.now().toString(36)}-${seq}`;
        const refs: FlowAskRef[] = folded.map((row) => ({ path: row.path, words: 0, kind: row.kind }));
        const shown: ChatRef[] = folded.map((row) => ({ path: row.path, label: row.label, kind: row.kind }));
        deps.chat.pushAsk(askId, sid, deps.boundTitle(), text, shown);
        if (!deps.askOut({ askId, sid, refs, text })) {
            deps.chat.markAsk(askId, false, '嵌页那一层没起来（这一屏没插件桥）');
            logDeliv({ kind: 'page-refuse', askId, sid, reason: '嵌页没起来', words: text.length });
            return '';
        }
        timers.set(
            askId,
            window.setTimeout(() => noteNoAck(askId, sid), noAckMs)
        );
        logDeliv({ kind: 'page-send', askId, sid, words: text.length, note: `refs ${refs.length}` });
        return askId;
    }

    /** 面板侧的一笔「交给会话」（`ctx.askSession` 的落点）：闸门两条与「交给 AI」钮那两道一模一样·复用同一条 `dispatch`。 */
    function askDraft(draft: AskDraft): AskSessionResult {
        const text = draft.text.trim();
        if (text === '') {
            return { ok: false, askId: '', sid: '', reason: '这一笔没写要交给会话做什么', gated: true };
        }
        const why = blockReason();
        if (why !== '') {
            return { ok: false, askId: '', sid: '', reason: why, gated: true };
        }
        const sid = deps.boundSid();
        const folded: Folded[] = (draft.refs ?? []).map((ref) => ({
            path: ref.path,
            label: ref.label,
            kind: ref.kind,
        }));
        const askId = dispatch(sid, text, folded);
        if (askId !== '') {
            return { ok: true, askId, sid, reason: '', gated: false };
        }
        return { ok: false, askId: '', sid, reason: '嵌页那一层没起来（这一屏没插件桥）', gated: false };
    }

    return {
        sync(): void {
            const why = blockReason();
            deps.send.disabled = why !== '';
            deps.send.title =
                why === '' ? '把框里那句话交给绑定的会话（点名投·引用折成数据件路径带着走·Ctrl+Enter 同）' : why;
            if (why !== '') {
                deps.hint.textContent = why;
                return;
            }
            const ver = deps.bridgeVer();
            deps.hint.textContent =
                ver === ''
                    ? '框里说什么就原样发过去·引用折成 @ 数据件路径带着走·它回话落回这一栏（还没听到插件握手·插件旧版或没重载就停在「投递中」）'
                    : '框里说什么就原样发过去·引用折成 @ 数据件路径带着走·它回话落回这一栏';
        },
        async submit(): Promise<void> {
            const raw = deps.input.value.trim();
            const text = deps.wrapSkill === undefined ? raw : deps.wrapSkill(raw);
            const quotes = [...deps.quotes()];
            if (text === '' && quotes.length === 0) {
                ctx.notify('先写一句要做什么（或点一条引用）·只点引用不写字也能发', 'warn');
                return;
            }
            const why = blockReason();
            if (why !== '') {
                ctx.notify(why, 'warn');
                return;
            }
            const folded = await foldRefs(quotes);
            if (dispatch(deps.boundSid(), text, folded) === '') {
                return;
            }
            if (deps.input.value.trim() === raw) {
                // 发出去就把框清掉：只清「框里就是这一笔」的情况·不覆盖新写的话。
                deps.input.value = '';
            }
            deps.clearQuotes();
            if (deps.clearSkill !== undefined) {
                deps.clearSkill();
            }
        },
        retry(entry: ChatEntry): void {
            if (entry.text === '' && entry.refs.length === 0) {
                return;
            }
            const why = blockReason();
            if (why !== '') {
                ctx.notify(why, 'warn');
                return;
            }
            const folded: Folded[] = entry.refs.map((ref) => ({ path: ref.path, label: ref.label, kind: ref.kind }));
            dispatch(entry.sid, entry.text, folded);
        },
        ask: (draft: AskDraft) => Promise.resolve(askDraft(draft)),
        onFlow(event: FlowEvent): void {
            if (event.type === 'ask:sent' || event.type === 'ask:fail') {
                clearTimer(event.askId);
                const bad = event.type === 'ask:fail';
                const reason = bad ? event.reason : '';
                const out = deps.chat.markAsk(event.askId, !bad, reason);
                if (out === 'unknown') {
                    deps.chat.pushSys(`投递回执对不上号（${event.askId}）：这一屏没这一笔·不猜`);
                }
                logDeliv({ kind: 'page-receipt', askId: event.askId, sid: event.sid, ok: !bad, reason });
                if (bad) {
                    ctx.notify(`交给会话没成：${reason === '' ? '插件没给原因' : reason}`, 'error');
                }
                return;
            }
            if (event.type === 'reply') {
                deps.chat.pushReply(event.sid, event.text, event.at);
                logDeliv({ kind: 'page-got', askId: '', sid: event.sid, words: event.text.length });
                return;
            }
            if (event.type === 'replyEnd') {
                deps.chat.noteTurnEnd(event.sid, event.got, event.reason, event.why);
                return;
            }
            if (event.type === 'live') {
                // 现场指示：不进对话流那一份存（瞬态）·也不往投递日志刷行（一步好几条）。
                deps.chat.setLive(event.sid, event.state, event.turn, event.step, event.name);
            }
        },
        destroy(): void {
            for (const timer of timers.values()) {
                window.clearTimeout(timer);
            }
            timers.clear();
        },
    };
}
