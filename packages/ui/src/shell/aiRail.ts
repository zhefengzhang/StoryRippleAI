/** 右侧常驻 AI 栏＝AI 会话窗口（负责人 2026-11-26：这一栏只做对话——批注上位到顶栏「批注」屏
 *  （`notes/notesPanel.ts`）·绑定会话收进右上角设置面板（`shell/railSettings.ts`）。
 *  使用时机：壳装配时挂进 `#airail`；会话切片失效、绑定变化都调 `refresh()`。
 *  分工：对话区在 `aiRailChat.ts`（四态怎么显示）·投递链在 `aiRailAsk.ts`（闸门／refs／回执状态机）·
 *        设置面板在 `railSettings.ts`（选会话即绑）·这一件管骨架、状态与取数。
 *  引用：芯片那一排由 `quoteChip.ts` 画·清单本身落本机一份（`quoteStore.ts`）——刷新、关标签、重开浏览器都还在；
 *        换书整份不接，接回来之前按数据件剔掉已经不存在的批注（删了的批注不会以芯片身份复活）。
 *  限制：「交给 AI」走 `flow:ask`：这一屏没嵌（没插件桥）或没绑定会话＝不发·钮置灰并在 hint 里写明原因·不做半套假发送。 */
import type { SessionsSlice } from '@contracts';
import type { AskDraft, AskSessionResult, UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/runtime/dom';
import { createAiRailChat } from '@ui/shell/aiRailChat';
import { hostId } from '@ui/shell/scaffold';
import { createAiRailAsk } from '@ui/shell/aiRailAsk';
import { createRailSettings } from '@ui/shell/railSettings';
import { createQuoteChips } from '@ui/shell/quoteChip';
import { quoteBox as quoteBoxClass } from '@ui/shell/quoteChip.css';
// 屏件导出的符号名与本件局部变量多处撞名（grip／head／aiHead／sessRefresh／acts／hint）·统一用 css* 别名。
import {
    acts as cssActs,
    aiBlock,
    aiHead as cssAiHead,
    clr as clrBtn,
    fold as cssFold,
    grip as cssGrip,
    head as cssHead,
    hint as cssHint,
    inputWrap as cssInWrap,
    sessRefresh as cssSessRefresh,
} from '@ui/shell/aiRail.css';
import { railIcon } from '@ui/shell/railIcon';
import { createRailPickers, type RailPickers } from '@ui/shell/railPickers';
import { loadSavedQuotes, restoreQuotes, saveQuotes } from '@ui/shell/quoteStore';
import type { FlowAskItem, FlowEvent } from '@ui/shell/embed';

export interface AiRailDeps {
    /** 收起／展开整栏（壳管 `body[data-rail]`·旧 `setRail` 同义）。 */
    fold(): void;
    /** 把整栏拉开（面板里要点引用时先让栏在）。
     *  不做这一条，在窄屏（开局自动收起）上点「AI」什都不会发生。 */
    reveal(): void;
    /** 「交给 AI」的出口＝嵌页那一层（`embed.ask`·没嵌这一屏就发不出去）。 */
    askOut(item: FlowAskItem): boolean;
    /** 这一屏是不是嵌在会话标签里（`embed.embedded`）。 */
    embedded(): boolean;
    /** 接这一屏的插件报的版本（`embed.bridgeVer()`·没听到握手＝空串）。 */
    bridgeVer(): string;
    /** 要插件现在扫一遍宿主会话目录再上报（栏头那枚刷新＝整份、面板那两枚＝只取区名单／只取选中那一区）。 */
    sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean;
}

export interface AiRail {
    readonly node: HTMLElement;
    refresh(): Promise<void>;
    /** 把一条引用递进会话框（卡上那枚「AI」的落点）。 */
    cite(label: string): void;
    /** 把一条引用从会话框里摘掉（`UiContext.uncite()` 的落点：那条批注被删了）。回「真摘掉了」。 */
    uncite(label: string): boolean;
    /** 这条引用在不在会话框里（批注屏那枚「添加到会话」钮按它显）。 */
    isCited(label: string): boolean;
    /** 面板侧的一笔「交给会话」（`UiContext.askSession` 的落点）：落到 `aiRailAsk` 那条链上·闸门不绕过。 */
    ask(draft: AskDraft): Promise<AskSessionResult>;
    /** 插件的回信（投递回执与会话回话·由壳从 `embed` 转过来）。 */
    onFlow(event: FlowEvent): void;
    destroy(): void;
}

export function createAiRail(ctx: UiContext, deps: AiRailDeps): AiRail {
    let sessions: SessionsSlice | null = null;
    let clearArmed = false;
    let sessPending = false;
    let sessTimer = 0;
    const quotes: string[] = [];
    /** 上一次攒的引用：开局先接回来（`restoreQuotes()` 核完再按数据件剔一遍），改过就落一份。 */
    const savedQuotes = loadSavedQuotes();
    let quoteBook = savedQuotes.book;
    quotes.push(...savedQuotes.quotes);
    /** 引用清单改过就落一次本机存（芯片 × 掉、清空、发出去之后都走这一条）。 */
    function persistQuotes(): void {
        saveQuotes(quoteBook, quotes);
    }

    /* ---------- 四块外壳（照 `railHtml()` 一份的壳·`.ar-note` 批注块已上位到顶栏「批注」屏） ---------- */
    // 旧版直接把 `.ar-rz`/`.ar-h`/`.ar-chat`/`.ar-ai` 填进 `#airail`（`legacy-1.css:96` 定 `#airail` 那一列）：
    // 这里不再套一层自家容器，否则旧样式的 flex 分配找不到子块。
    const host = document.getElementById(hostId.rail);
    const node: HTMLElement = host ?? document.createElement('div');

    const grip = el('div', { class: cssGrip });
    grip.id = 'ar-rz';
    grip.title = '拖这一条改栏宽（双击回默认）';

    const head = el('div', { class: cssHead });
    head.append(el('b', { text: 'AI 会话' }));
    const clr = railIcon(clrBtn, 'ar-clr', '清空这个窗口的对话记录（再点一次确认）', [
        'M3.2 5.2h9.6',
        'M6.2 5.2V3.8h3.6v1.4',
        'M4.6 5.2 5.2 12.4h5.6l.6-7.2',
        'M6.8 7.2v3.4M9.2 7.2v3.4',
    ]);
    clr.classList.add('sh');
    const settings = createRailSettings({
        boundSid: () => sessions?.bound ?? '',
        refresh: () => refresh(),
        notify: (message, level) => ctx.notify(message, level),
        // 写回状态机：让绑定那一笔也走 idle→saving→synced/conflict/error。
        writes: ctx.writes,
        slice: async () => {
            try {
                return (await ctx.store.load('sessions')) as SessionsSlice;
            } catch {
                return null;
            }
        },
        scan: (scope: 'all' | 'ws' | 'wsOnly', ws: string) => {
            scanSessions(scope, ws);
        },
    });
    const foldBtn = railIcon(cssFold, 'ar-fold', '收起批注栏（N）', ['M12.4 3.6v8.8', 'M4.4 4.8 8.4 8l-4 3.2']);
    foldBtn.setAttribute('aria-label', '收起批注栏（N）');
    foldBtn.addEventListener('click', () => {
        deps.fold();
    });
    head.append(clr, settings.button, foldBtn);

    const chat = createAiRailChat({
        retry: (entry) => {
            askChain.retry(entry);
        },
    });
    // 这一栏只剩对话（页签拆了）·`createAiRailChat()` 建出来的 `.ar-chat` 自带 `off`（旧版靠 paintMode 摘），
    // 这里直接摘掉：不摘就是整块 display:none，对话流与空态全不见。
    chat.node.classList.remove('off');

    const ai = el('div', { class: aiBlock });
    const aiHead = el('div', { class: cssAiHead });
    aiHead.append(el('span', { text: '交给' }));
    const bound = el('b', { text: '未绑定' });
    bound.id = 'ar-bound';
    const sessRefresh = railIcon(cssSessRefresh, 'ar-sf', '刷新会话清单（重启宿主后会话会变·这里拉最新的）', [
        'M13 8a5 5 0 1 1-1.6-3.7',
        'M13.2 2.6v3.2H10',
    ]);
    /* 刷新会话清单：这一屏自己重取只能拿到「插件上一次上报的那份」——真源在宿主那份会话目录里，
       只有插件能扫到。所以这一钮先要插件现在扫一遍再上报（`flow:sessions:sync`），它报完回 `flow:sessions`（重取）
       与 `flow:sessions:done`（成／败与条数）。没插件桥、插件不回话、报不上，都说得出原因，不把空转说成刷新过了。 */
    function sessSettle(ok: boolean, why: string, count: number): void {
        if (!sessPending) {
            return;
        }
        sessPending = false;
        if (sessTimer !== 0) {
            window.clearTimeout(sessTimer);
            sessTimer = 0;
        }
        sessRefresh.classList.remove('on');
        settings.scanBusy(false);
        if (!ok) {
            ctx.notify(`会话清单没刷新成：${why}`, 'warn');
            return;
        }
        ctx.notify(
            count === 0 ? '会话清单已重取（这份＝插件上一次上报的）' : `会话清单已刷新 · 插件报了 ${count} 条`,
            'info'
        );
    }

    /* 向宿主拉一次＝这一条链的两个入口共用的那一笔：栏头「交给」那一行的刷新（`#ar-sf`）、
       与设置面板顶部那枚「向宿主拉一次」（负责人天天用的那一屏）。 */
    function scanSessions(scope: 'all' | 'ws' | 'wsOnly', ws: string): void {
        if (sessPending) {
            return;
        }
        sessPending = true;
        sessRefresh.classList.add('on');
        settings.scanBusy(true);
        const asked = deps.sessync(scope, ws);
        void ctx.store
            .load('sessions', { force: true })
            .then(() => refresh())
            .catch((error: unknown) => {
                ctx.notify(`重取会话清单失败：${error instanceof Error ? error.message : String(error)}`, 'error');
            });
        if (!asked) {
            sessSettle(true, '', 0);
            ctx.notify('这一屏没嵌在会话标签里（没有插件桥）：扫不到宿主新会话·只重取了登记里那份', 'warn');
            return;
        }
        sessTimer = window.setTimeout(() => {
            sessSettle(false, '插件 8 秒没回这一笔（接这一屏的插件是旧版或没重载）·只重取了登记里那份', 0);
        }, 8000);
    }
    sessRefresh.addEventListener('click', () => {
        scanSessions('all', '');
    });
    aiHead.append(bound, sessRefresh);

    /* 引用芯片区（§4 O：芯片怎么画、序号详情怎么出都在 `quoteChip.ts`·这一行只是容器 `#ar-quotes`）。 */
    const quoteBox = el('div', { class: quoteBoxClass });
    quoteBox.id = 'ar-quotes';
    quoteBox.setAttribute('aria-label', '会话引用');
    const inWrap = el('div', { class: cssInWrap });
    /* 已引用 skill 的芯片那一行（`.ar-skchip`·`legacy-2.css:203`）：两套弹出层与它一起接（`railPickers.ts`）。 */
    /* 已引用 skill 的芯片那一行（`.ar-skchip`·`legacy-2.css:203`）：class 与 id 由 `skillChip.ts` 自己挂。 */
    const skillChipHost = el('div');
    const input = document.createElement('textarea');
    input.className = 'inl';
    input.id = 'ar-in';
    input.rows = 3;
    input.placeholder = '说一句要做什么、要它改哪几段…（只点引用不写字也能发·Ctrl+Enter 发送）';
    inWrap.append(quoteBox, skillChipHost, input);
    const acts = el('div', { class: cssActs });
    const send = document.createElement('button');
    send.type = 'button';
    send.className = 'act pri';
    send.id = 'ar-send';
    send.textContent = '交给 AI';
    acts.append(send);
    const hint = el('div', { class: cssHint });
    hint.textContent = '取不到会话清单之前「交给 AI」不发·先点右边那枚刷新';
    ai.append(aiHead, inWrap, acts, hint);

    node.append(grip, head, chat.node, ai);
    node.append(settings.pop);

    /* ---------- 行为 ---------- */
    const askChain = createAiRailAsk({
        ctx,
        chat,
        input,
        send,
        hint,
        askOut: (item) => deps.askOut(item),
        embedded: () => deps.embedded(),
        bridgeVer: () => deps.bridgeVer(),
        boundSid: () => sessions?.bound ?? '',
        boundTitle,
        quotes: () => quotes,
        wrapSkill: (text) => pickers.wrap(text),
        clearSkill: () => {
            pickers.clear();
        },
        clearQuotes: () => {
            quotes.length = 0;
            chips.paint();
            persistQuotes();
        },
    });
    /* 引用芯片＋序号详情浮层（§4 O：拆到 `quoteChip.ts`·芯片与浮层的样式都在自家 `quoteChip.css.ts`·
       容器与浮层本体另用 id `#ar-quotes`／`#ar-qpop` 认（id 不换）。 */
    const chips = createQuoteChips({
        host: quoteBox,
        ctx,
        quotes: () => quotes,
        onChange: () => {
            persistQuotes();
            askChain.sync();
        },
    });
    /* 接回来的那一份要跟数据件核一遍：删掉的批注不留成「发出去指空」的芯片。
       只处置开局那一批——核的这段时间里人新加的那几条不能被抹掉。 */
    const opening = [...quotes];
    void restoreQuotes(ctx)
        .then((state) => {
            quoteBook = state.book;
            if (state.otherBook) {
                quotes.length = 0;
                chat.pushSys('换过书：上一本书攒的会话引用没接过来（要引用请重新点）');
            } else {
                for (const gone of opening.filter((label) => !state.quotes.includes(label))) {
                    const at = quotes.indexOf(gone);
                    if (at >= 0) {
                        quotes.splice(at, 1);
                    }
                }
                if (state.dropped > 0) {
                    chat.pushSys(`这几条引用对应的批注已经不在件里了·没接回来（${state.dropped} 条）`);
                }
            }
            chips.paint();
            persistQuotes();
        })
        .catch(() => {
            // 核不成（取数失败）＝就用手上这一份，不把引用清空。
        });
    send.addEventListener('click', () => {
        void askChain.submit();
    });
    /* 两套弹出层（§4 M-b）：`/` 引 skill、`@` 引内容。它们抢同一个输入框的键与光标，所以接线全在 `railPickers.ts`
       ——面板开着时 ↑↓／↵／Tab／Esc 先归面板（这时 ↵ 是「选中」不是「发送」），`Ctrl+Enter` 仍发送。 */
    const pickers: RailPickers = createRailPickers({
        host: inWrap,
        input,
        chipHost: skillChipHost,
        chatNode: chat.node,
        ctx,
    });
    input.addEventListener('keydown', (event) => {
        // 五条抢占规则都在 `railPickers.ts` 里：面板吃着这一下就不往下走（裸 ↵ 不发送、Ctrl+Enter 仍发）。
        if (pickers.onKey(event)) {
            return;
        }
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            void askChain.submit();
        }
    });
    input.addEventListener('input', () => {
        pickers.onInput();
    });
    clr.addEventListener('click', () => {
        if (!clearArmed) {
            clearArmed = true;
            clr.classList.add('arm');
            ctx.notify('再点一次清空这个窗口的对话记录（只清本机记录·不动批注件）', 'warn');
            window.setTimeout(() => {
                clearArmed = false;
                clr.classList.remove('arm');
            }, 4000);
            return;
        }
        clearArmed = false;
        clr.classList.remove('arm');
        quotes.length = 0;
        chips.paint();
        persistQuotes();
        chat.clear();
        ctx.notify('对话记录已清空（本机）', 'info');
    });

    /** 绑定会话的名字（投递那一行要说「已送到哪」）。 */
    function boundTitle(): string {
        const sid = sessions?.bound ?? '';
        if (sid === '') {
            return '';
        }
        return sessions?.rows.find((row) => row.sid === sid)?.title ?? sid;
    }

    function paint(): void {
        const boundSid = sessions?.bound ?? '';
        bound.textContent = boundSid === '' ? '未绑定' : boundTitle();
        askChain.sync();
    }

    async function refresh(): Promise<void> {
        sessions = (await ctx.store.load('sessions').catch(() => null)) as SessionsSlice | null;
        paint();
        // 设置面板开着就跟着重画（清单与「当前」标记都要跟绑定走·关着不浪费这一把）。
        if (!settings.pop.hidden) {
            void settings.paint();
        }
    }

    const onKey = (event: KeyboardEvent): void => {
        if (event.key !== 'n' && event.key !== 'N') {
            return;
        }
        const target = event.target;
        if (target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
            return;
        }
        deps.fold();
    };
    document.addEventListener('keydown', onKey);

    return {
        node,
        refresh,
        cite(label: string): void {
            if (label === '') {
                return;
            }
            deps.reveal();
            if (!quotes.includes(label)) {
                quotes.push(label);
                persistQuotes();
            }
            chips.paint();
            input.focus();
            ctx.notify(`已把 ${label} 引用到会话框（发出去时折成 @ 数据件路径带着走）`, 'info');
        },
        uncite(label: string): boolean {
            const at = quotes.indexOf(label);
            if (at < 0) {
                return false;
            }
            quotes.splice(at, 1);
            chips.paint();
            persistQuotes();
            return true;
        },
        isCited: (label: string): boolean => quotes.includes(label),
        ask(draft: AskDraft): Promise<AskSessionResult> {
            return askChain.ask(draft);
        },
        onFlow(event: FlowEvent): void {
            if (event.type === 'sessions') void refresh();
            else if (event.type === 'sessions:done') {
                // 面板顶部那一行要把上一次上报说出来（成与败都算）；自动那一笔没人点钮·失败也得进状态条。
                settings.setReport(event.ok, event.count, event.touched, event.reason, event.scope);
                if (sessPending) sessSettle(event.ok, event.reason, event.count);
                else if (!event.ok) ctx.notify(`宿主会话清单没上报上来：${event.reason}`, 'warn');
            } else askChain.onFlow(event);
        },
        destroy(): void {
            document.removeEventListener('keydown', onKey);
            pickers.destroy();
            askChain.destroy();
            settings.destroy();
            if (sessTimer !== 0) {
                window.clearTimeout(sessTimer);
                sessTimer = 0;
            }
        },
    };
}
