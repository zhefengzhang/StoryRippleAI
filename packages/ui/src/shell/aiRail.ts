/** 右侧常驻 AI 栏＝旧平台的 `railHtml()`＋`paintRail()`（真源 `tools/web/99b-layer.js:538-581`、`:766-825`·类名与结构照它一份不改）。
 *  使用时机：壳装配时挂进 `#airail`；换章、批注／会话切片失效、绑定变化都调 `refresh()`。
 *  分工：卡片与芯片在 `aiRailNotes.ts`（只管画与把动作交出去）·写回在 `aiRailWrites.ts`（带条目锁与 409 收口）·
 *        对话区在 `aiRailChat.ts`（四态怎么显示）·投递链在 `aiRailAsk.ts`（闸门／refs／回执状态机）·这一件管骨架、状态与取数。
 *  限制：「交给 AI」走 `flow:ask`：这一屏没嵌（没插件桥）或没绑定会话＝不发·钮置灰并在 hint 里写明原因·不做半套假发送；
 *        「暂不处理」照旧版＝只记在本机（不写进批注件）→ 落 localStorage；
 *        取数一律走切片（本章用 `notes` 切片·全书按章清单逐章取·store 已按维度缓存）。 */
import type { NoteRowView, SessionsSlice } from '@contracts';
import type { AskDraft, AskSessionResult, UiContext } from '@ui/common/panelSlot';
import { el } from '@ui/common/cells';
import { createAiRailChat } from '@ui/shell/aiRailChat';
import { createAiRailAsk } from '@ui/shell/aiRailAsk';
import { countChip, noteCard, railIcon, type RailGroup } from '@ui/shell/aiRailNotes';
import { createRailWriter } from '@ui/shell/aiRailWrites';
import type { FlowAskItem, FlowEvent } from '@ui/shell/embed';

type RailMode = 'note' | 'create';
type RailScope = 'ch' | 'beat' | 'all';

const holdLsKey = 'novel-platform:hold';

/** 旧版分组默认：待处理与处理中摊开、已收口收起（几十条收口的不把待处理顶下去）。 */
const defaultShow: Record<RailGroup, boolean> = { todo: true, proc: true, hold: true, done: false };

export interface AiRailDeps {
    /** 收起／展开整栏（壳管 `body[data-rail]`·旧 `setRail` 同义）。 */
    fold(): void;
    /** 把整栏拉开（面板里要点引用时先让栏在）。
     *  不做这一条，在窄屏（开局自动收起）上点「AI」什都不会发生。 */
    reveal(): void;
    /** 「定位」＝跳到那条批注所在的章与那一拍（壳换章＋挂工作台剧情面）。 */
    locate(chapter: string, beatId: string): void;
    /** 「交给 AI」的出口＝嵌页那一层（`embed.ask`·没嵌这一屏就发不出去）。 */
    askOut(item: FlowAskItem): boolean;
    /** 这一屏是不是嵌在会话标签里（`embed.embedded`）。 */
    embedded(): boolean;
    /** 接这一屏的插件报的版本（`embed.bridgeVer()`·没听到握手＝空串）。 */
    bridgeVer(): string;
    /** 要插件现在扫一遍宿主会话目录再上报（那枚刷新钮·`false`＝这一屏没插件桥）。 */
    sessync(): boolean;
}

export interface AiRail {
    readonly node: HTMLElement;
    refresh(): Promise<void>;
    /** 把一条引用递进会话框（卡上那枚「AI」的落点）。 */
    cite(label: string): void;
    /** 面板侧的一笔「交给会话」（`UiContext.askSession` 的落点）：落到 `aiRailAsk` 那条链上·闸门不绕过。 */
    ask(draft: AskDraft): Promise<AskSessionResult>;
    /** 插件的回信（投递回执与会话回话·由壳从 `embed` 转过来）。 */
    onFlow(event: FlowEvent): void;
    destroy(): void;
}

export function createAiRail(ctx: UiContext, deps: AiRailDeps): AiRail {
    // 负责人 m11298：进平台时右栏默认停在「对话」（不是批注列表）；批注页签随时可切。
    let mode: RailMode = 'create';
    let scope: RailScope = 'ch';
    let sessions: SessionsSlice | null = null;
    let rows: NoteRowView[] = [];
    let editingId: number | null = null;
    let clearArmed = false;
    const show: Record<RailGroup, boolean> = { ...defaultShow };
    const quotes: string[] = [];
    const openThreads = new Set<string>();
    let held = new Set<string>();

    try {
        const raw = window.localStorage.getItem(holdLsKey);
        if (raw !== null) {
            held = new Set(JSON.parse(raw) as string[]);
        }
    } catch {
        held = new Set();
    }

    const holdKey = (note: NoteRowView): string => `${note.chapter}#${note.id}`;
    const isHold = (note: NoteRowView): boolean => held.has(holdKey(note));

    function saveHeld(): void {
        try {
            window.localStorage.setItem(holdLsKey, JSON.stringify([...held]));
        } catch {
            // 记不进去只影响这一机的「暂不处理」清单·不动批注件。
        }
    }

    /* ---------- 五块外壳（照 `railHtml()` 一份） ---------- */
    // 旧版直接把 `.ar-rz`/`.ar-h`/`.ar-note`/`.ar-chat`/`.ar-ai` 五块填进 `#airail`（`legacy-1.css:96` 定 `#airail` 那一列）：
    // 这里不再套一层自家容器，否则旧样式的 flex 分配找不到子块。
    const host = document.getElementById('airail');
    const node: HTMLElement = host ?? document.createElement('div');

    const grip = el('div', 'ar-rz');
    grip.id = 'ar-rz';
    grip.title = '拖这一条改栏宽';

    const head = el('div', 'ar-h');
    head.append(el('b', null, 'AI 会话'));
    const tabs = el('span', 'ar-tabs');
    tabs.id = 'ar-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '批注栏模式');
    const tabNote = document.createElement('button');
    tabNote.type = 'button';
    tabNote.className = 'ar-tab-b on';
    tabNote.dataset.artab = 'note';
    tabNote.textContent = '批注';
    const tabCreate = document.createElement('button');
    tabCreate.type = 'button';
    tabCreate.className = 'ar-tab-b';
    tabCreate.dataset.artab = 'create';
    tabCreate.textContent = '对话';
    tabs.append(tabNote, tabCreate);
    const clr = railIcon('ar-clr', 'ar-clr', '清空这个窗口的对话记录（再点一次确认）', [
        'M3.2 5.2h9.6',
        'M6.2 5.2V3.8h3.6v1.4',
        'M4.6 5.2 5.2 12.4h5.6l.6-7.2',
        'M6.8 7.2v3.4M9.2 7.2v3.4',
    ]);
    clr.hidden = true;
    const foldBtn = railIcon('ar-fold', 'ar-fold', '收起批注栏（N）', ['M12.4 3.6v8.8', 'M4.4 4.8 8.4 8l-4 3.2']);
    foldBtn.setAttribute('aria-label', '收起批注栏（N）');
    foldBtn.addEventListener('click', () => {
        deps.fold();
    });
    head.append(tabs, clr, foldBtn);

    const noteBox = el('div', 'ar-note');
    noteBox.id = 'ar-note';
    const metaLine = el('div', 'ar-metaline');
    const meta = el('div', 'ar-meta');
    meta.id = 'ar-meta';
    const scopeBox = el('span', 'ar-scope');
    scopeBox.id = 'ar-scope';
    const scopeBtns = new Map<RailScope, HTMLButtonElement>();
    for (const row of [
        { sc: 'ch', label: '本章' },
        { sc: 'beat', label: '这一拍' },
        { sc: 'all', label: '全书' },
    ] as const) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sbtn${row.sc === scope ? ' on' : ''}`;
        btn.dataset.sc = row.sc;
        btn.textContent = row.label;
        btn.addEventListener('click', () => {
            scope = row.sc;
            void refresh();
        });
        scopeBtns.set(row.sc, btn);
        scopeBox.append(btn);
    }
    metaLine.append(meta, scopeBox);
    const list = el('div', 'ar-list');
    list.id = 'ar-list';
    noteBox.append(metaLine, list);

    const chat = createAiRailChat({
        retry: (entry) => {
            askChain.retry(entry);
        },
    });

    const ai = el('div', 'ar-ai');
    const aiHead = el('div', 'ar-ai-h');
    aiHead.append(el('span', null, '交给'));
    const bound = el('b', null, '未绑定');
    bound.id = 'ar-bound';
    const sessRefresh = railIcon('ar-sf', 'ar-sf', '刷新会话清单（重启宿主后会话会变·这里拉最新的）', [
        'M13 8a5 5 0 1 1-1.6-3.7',
        'M13.2 2.6v3.2H10',
    ]);
    /* 刷新会话清单：这一屏自己重取只能拿到「插件上一次上报的那份」——真源在宿主那份会话目录里，
       只有插件能扫到。所以这一钮先要插件现在扫一遍再上报（`flow:sessions:sync`），它报完回 `flow:sessions`（重取）
       与 `flow:sessions:done`（成／败与条数）。没插件桥、插件不回话、报不上，都说得出原因，不把空转说成刷新过了。 */
    let sessPending = false;
    let sessTimer = 0;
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
        if (!ok) {
            ctx.notify(`会话清单没刷新成：${why}`, 'warn');
            return;
        }
        ctx.notify(
            count === 0 ? '会话清单已重取（这份＝插件上一次上报的）' : `会话清单已刷新 · 插件报了 ${count} 条`,
            'info'
        );
    }
    sessRefresh.addEventListener('click', () => {
        if (sessPending) {
            return;
        }
        sessPending = true;
        sessRefresh.classList.add('on');
        const asked = deps.sessync();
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
    });
    aiHead.append(bound, sessRefresh);
    const sessRow = el('div', 'ar-sess');
    const sessSelect = document.createElement('select');
    sessSelect.id = 'ar-sess';
    sessSelect.className = 'inl';
    sessSelect.title = '选一个会话，再点绑定（绑定即改绑：旧的自然解掉）';
    const bindBtn = document.createElement('button');
    bindBtn.type = 'button';
    bindBtn.className = 'act pri';
    bindBtn.id = 'ar-sessbind';
    bindBtn.title = '绑到选中的会话：旧的绑定直接被顶掉·这一屏只算它的批注·新建批注默认交给它';
    bindBtn.textContent = '绑定';
    sessRow.append(sessSelect, bindBtn);
    const quoteBox = el('div', 'ar-quotes');
    quoteBox.id = 'ar-quotes';
    quoteBox.setAttribute('aria-label', '会话引用');
    const inWrap = el('div', 'ar-inwrap');
    const input = document.createElement('textarea');
    input.className = 'inl';
    input.id = 'ar-in';
    input.rows = 3;
    input.placeholder = '说一句要做什么、要它改哪几段…（只点引用不写字也能发·Ctrl+Enter 发送）';
    inWrap.append(input);
    const acts = el('div', 'ar-acts');
    const send = document.createElement('button');
    send.type = 'button';
    send.className = 'act pri';
    send.id = 'ar-send';
    send.textContent = '交给 AI';
    acts.append(send);
    const hint = el('div', 'ar-hint');
    hint.textContent = '取不到会话清单之前「交给 AI」不发·先点右边那枚刷新';
    ai.append(aiHead, sessRow, quoteBox, inWrap, acts, hint);

    node.append(grip, head, noteBox, chat.node, ai);

    /* ---------- 行为 ---------- */
    const writer = createRailWriter(
        ctx,
        (note) => node.querySelector<HTMLElement>(`[data-nkey="${holdKey(note)}"]`),
        async () => {
            await refresh();
        }
    );

    /** 绑定会话的名字（投递那一行要说「已送到哪」）。 */
    function boundTitle(): string {
        const sid = sessions?.bound ?? '';
        if (sid === '') {
            return '';
        }
        return sessions?.rows.find((row) => row.sid === sid)?.title ?? sid;
    }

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
        clearQuotes: () => {
            quotes.length = 0;
            paintQuotes();
        },
    });
    send.addEventListener('click', () => {
        void askChain.submit();
    });

    function paintMode(): void {
        tabNote.classList.toggle('on', mode === 'note');
        tabCreate.classList.toggle('on', mode === 'create');
        noteBox.classList.toggle('off', mode !== 'note');
        chat.node.classList.toggle('off', mode !== 'create');
        clr.classList.toggle('sh', mode === 'create');
    }

    function paintQuotes(): void {
        quoteBox.replaceChildren();
        for (const key of quotes) {
            const chip = el('span', 'arq');
            chip.append(el('b', null, key));
            const off = document.createElement('button');
            off.type = 'button';
            off.className = 'arq-x';
            off.textContent = '×';
            off.title = '不带走这一条引用';
            off.addEventListener('click', () => {
                const at = quotes.indexOf(key);
                if (at >= 0) {
                    quotes.splice(at, 1);
                }
                paintQuotes();
            });
            chip.append(off);
            quoteBox.append(chip);
        }
    }

    tabNote.addEventListener('click', () => {
        mode = 'note';
        paintMode();
    });
    tabCreate.addEventListener('click', () => {
        mode = 'create';
        paintMode();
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
        paintQuotes();
        chat.clear();
        ctx.notify('对话记录已清空（本机）', 'info');
    });
    bindBtn.addEventListener('click', () => {
        if (sessions !== null) {
            void writer.bind(sessions, sessSelect.value, sessRow);
        } else {
            ctx.notify('会话清单还没取到·先点刷新', 'warn');
        }
    });
    input.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            send.click();
        }
    });

    function paint(): void {
        const open = rows.filter((note) => note.open);
        const heldNotes = open.filter(isHold);
        const rest = open.filter((note) => !isHold(note));
        const proc = rest.filter((note) => note.status === '◐ 处理中');
        const todo = rest.filter((note) => note.status !== '◐ 处理中');
        const done = rows.filter((note) => note.status === '☑ 验收' || note.status === '✗ 驳回');

        meta.replaceChildren(
            countChip('todo', '待处理', todo.length, show.todo, () => {
                show.todo = !show.todo;
                paint();
            }),
            countChip('proc', '处理中', proc.length, show.proc, () => {
                show.proc = !show.proc;
                paint();
            }),
            countChip('hold', '暂不处理', heldNotes.length, show.hold, () => {
                show.hold = !show.hold;
                paint();
            }),
            countChip('done', '已收口', done.length, show.done, () => {
                show.done = !show.done;
                paint();
            })
        );

        const cardDeps = {
            heldKeys: held,
            quoteKeys: quotes,
            openThreads,
            boundSid: sessions?.bound ?? '',
            editingId,
            locate: (note: NoteRowView) => deps.locate(note.chapter, note.beatId ?? ''),
            quote: (note: NoteRowView) => {
                const key = holdKey(note);
                if (!quotes.includes(key)) {
                    quotes.push(key);
                    paintQuotes();
                }
            },
            accept: (note: NoteRowView) => void writer.status(note, '☑ 验收'),
            reject: (note: NoteRowView) => void writer.status(note, '☐ 待处理'),
            hold: (note: NoteRowView, on: boolean) => {
                const key = holdKey(note);
                if (on) {
                    held.add(key);
                } else {
                    held.delete(key);
                }
                saveHeld();
                paint();
            },
            edit: (note: NoteRowView) => {
                editingId = editingId === note.id ? null : note.id;
                paint();
            },
            saveComment: (note: NoteRowView, text: string) => {
                editingId = null;
                void writer.comment(note, text);
            },
            remove: (note: NoteRowView) => void writer.remove(note),
            reply: (note: NoteRowView, text: string) => void writer.reply(note, text),
            toggleThread: (key: string) => {
                if (openThreads.has(key)) {
                    openThreads.delete(key);
                } else {
                    openThreads.add(key);
                }
                paint();
            },
        };

        list.replaceChildren();
        if (show.todo) {
            if (todo.length === 0) {
                list.append(el('div', 'dempty', '这一屏没有待处理批注。'));
            }
            for (const note of todo) {
                list.append(noteCard(note, holdKey(note), cardDeps));
            }
        }
        const group = (label: string, items: readonly NoteRowView[]): void => {
            list.append(el('div', 'ar-grp', `${label} · ${items.length} 条`));
            for (const note of items) {
                list.append(noteCard(note, holdKey(note), cardDeps));
            }
        };
        if (show.proc && proc.length > 0) {
            group('处理中', proc);
        }
        if (show.hold && heldNotes.length > 0) {
            group('暂不处理', heldNotes);
        }
        if (show.done && done.length > 0) {
            group('已收口（列最近 10 条）', done.slice(-10).reverse());
        }

        for (const [which, btn] of scopeBtns) {
            btn.classList.toggle('on', which === scope);
            if (which === 'beat') {
                btn.disabled = true;
                btn.title = '先在台面上点上某一拍，再按这一拍筛（台面卡带在 S3 接上）';
            } else {
                btn.disabled = false;
                btn.title = which === 'ch' ? '只看当前章的批注' : '全书所有章的批注（按章清单逐章取·store 按章缓存）';
            }
        }

        const boundSid = sessions?.bound ?? '';
        bound.textContent = boundSid === '' ? '未绑定' : boundTitle();
        sessSelect.replaceChildren();
        const blank = document.createElement('option');
        blank.value = '';
        blank.textContent = sessions === null ? '（会话清单还没取到）' : '（选一个会话·空＝解绑）';
        sessSelect.append(blank);
        for (const row of sessions?.rows.filter((item) => !item.archived) ?? []) {
            const option = document.createElement('option');
            option.value = row.sid;
            option.textContent = `${row.role === '' ? '' : `${row.role} · `}${row.title === '' ? row.sid : row.title}`;
            sessSelect.append(option);
        }
        if (boundSid !== '') {
            sessSelect.value = boundSid;
        }
        askChain.sync();
    }

    /** 全书范围＝按章清单逐章取批注（store 按章缓存·不另开一条「全部批注」的口子）。 */
    async function collect(): Promise<void> {
        const chapter = ctx.chapter.current();
        if (scope === 'all') {
            const all = await ctx.store.loadAs('chapters', { params: { kind: 'note' } });
            const packs = await Promise.all(
                all.chapters.map((row) => ctx.store.loadAs('notes', { chapter: row.chapter }).catch(() => null))
            );
            rows = packs.flatMap((pack) => (pack === null ? [] : pack.rows));
            return;
        }
        if (chapter === '') {
            rows = [];
            return;
        }
        const pack = await ctx.store.loadAs('notes', { chapter });
        rows = pack.rows;
    }

    async function refresh(): Promise<void> {
        try {
            const packed = await Promise.all([ctx.store.load('sessions').catch(() => null), collect()]);
            sessions = packed[0] as SessionsSlice | null;
        } catch (error) {
            list.replaceChildren(
                el('div', 'dempty', `批注取不到：${error instanceof Error ? error.message : String(error)}`)
            );
            return;
        }
        paint();
        paintMode();
        paintQuotes();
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
            }
            paintQuotes();
            mode = 'create';
            paintMode();
            input.focus();
            ctx.notify(`已把 ${label} 引用到会话框（发出去时折成 @ 数据件路径带着走）`, 'info');
        },
        ask(draft: AskDraft): Promise<AskSessionResult> {
            return askChain.ask(draft);
        },
        onFlow(event: FlowEvent): void {
            if (event.type === 'sessions') void refresh();
            else if (event.type === 'sessions:done') sessSettle(event.ok, event.reason, event.count);
            else askChain.onFlow(event);
        },
        destroy(): void {
            document.removeEventListener('keydown', onKey);
            askChain.destroy();
            if (sessTimer !== 0) {
                window.clearTimeout(sessTimer);
                sessTimer = 0;
            }
        },
    };
}
