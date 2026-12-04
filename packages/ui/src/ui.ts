/** 页面入口＝壳装配：面板插槽 → 顶栏（`#tabs`＋`#tools`）→ 左栏章表（`#nav`）→ 屏（`#stage` 里的 `section.win`）→ 底栏（`#status`）→ 事件流接回 store。
 *  骨架与类名照旧平台（真源 `tools/platform_page.py:374-418`＋`tools/web/00-core.js:133-213`·地图见 `tmp/新平台UI对齐迁移-处理计划.md` §6.1）。
 *  口径：这里只装配，不写业务；导航、章表、底栏读数都由注册表与切片生成（中心文件不随功能增长·§十七 1）；
 *        章的选择归壳（左栏章表·深链·插件侧半都是入口），面板只读 `ctx.chapter` 并订阅变化；
 *        `body` 上挂 `data-win`（当前屏）／`data-rail`（右栏开合）／`data-mode`（工作台三面）三个态，旧样式按它们排版。 */
/* 样式分层唯一真源：这一行副作用导入会把 `@layer reset; @layer legacy-old; …` 六行声明排在 `ui.css` 最前。 */
import '@ui/design-system/layers.css';
/* 设计令牌与表面契约：都是副作用导入（它们把规则写进 `ui.css`），同时导出 `Surface` 供 DOM 侧挂属性。 */
import '@ui/design-system/tokens.css';
import { Surface, fsScopeAttr } from '@ui/design-system/surface.css';
/* M5：已进 TS 的老样式件，按 `scripts/styleOrder.mts` 的**正序**在这里副作用导入（它们自己挂 `legacy-old` 层）。
 *  为什么是正序：同一层内按出现先后定胜负，esbuild 按模块图求值顺序出规则 → 这一段必须与交付顺序一致；
 *  还没迁的老件由 `buildCss.mts` 拼在它们前面（口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
import '@ui/styles/ink.css';
import '@ui/styles/ink-part2.css';
import '@ui/styles/base.css';
import '@ui/styles/shellChrome.css';
import '@ui/styles/bridge.css';
import '@ui/styles/review.css';
import '@ui/styles/library.css';
import '@ui/styles/check.css';
import '@ui/styles/overview.css';
import '@ui/styles/queue.css';
import '@ui/styles/desk.css';
import '@ui/styles/railSettings.css';
import '@ui/styles/graph.css';
import '@ui/styles/assetsCard.css';
import '@ui/styles/newBookChips.css';
import '@ui/styles/prefs.css';
import '@ui/styles/quoteChip.css';
import '@ui/styles/chatLive.css';
import '@ui/styles/deskNotes.css';
import '@ui/styles/fontScale.css';
import type { ChapterListSlice, ChapterStatusRow, ProjectSlice } from '@contracts';
import { FeedClient } from '@ui/common/feed';
import type { ChapterChoice, PanelModule, UiContext } from '@ui/common/panelSlot';
import { PanelRegistry } from '@ui/common/panelSlot';
import { askRefused } from '@ui/common/sessReqQueue';
import { registerPanels } from '@ui/register';
import { SliceStore } from '@ui/runtime/store';
import { createChapNav } from '@ui/shell/chapNav';
import type { ChapNav } from '@ui/shell/chapNav';
import { createAiRail } from '@ui/shell/aiRail';
import type { AiRail } from '@ui/shell/aiRail';
import { createDisplayCtl } from '@ui/shell/displayCtl';
import { createScope } from '@ui/runtime/scope';
import type { Scope } from '@ui/runtime/scope';
import { globalListenerCount } from '@ui/runtime/scope';
import { clearSavedRailWidth, wireRailWidthDrag } from '@ui/shell/railResize';
import { createStatusLine } from '@ui/shell/statusLine';
import { createToast, wireRejectionToast } from '@ui/common/toast';
import { urlParam } from '@ui/common/uiState';
import { wireScrollMemory } from '@ui/shell/scrollMemory';
import { createTopBar } from '@ui/shell/topBar';
import { watchTopBarHeight } from '@ui/shell/topBarHeight';
import { createEmbed } from '@ui/shell/embed';
import type { Embed } from '@ui/shell/embed';
import { chapterFromUrl, createDeepLink, panelIdFromUrl, writeUrl } from '@ui/runtime/router';
import { createBookSwitch } from '@ui/shell/bookSwitch';
import { createBookRebase } from '@ui/shell/bookRebase';

const registry = new PanelRegistry();

registerPanels(registry);

const store = new SliceStore();

const stage = document.getElementById('stage');

const toast = createToast();

if (!toast.node.isConnected) {
    document.body.append(toast.node);
}
wireRejectionToast(toast);

const display = createDisplayCtl(() => {
    topBar.render();
    renderStatus();
});

const statusLine = createStatusLine();

let platformVersion = '0.1.0';

let chapterCount = 0;

/** 章的读数（章表取来的一份·顶栏那三枚胶囊与状态条都从这里拿，不再各取一次）。 */
let statusRows: readonly ChapterStatusRow[] = [];
/** 当前屏的屏头读数槽（面板负麦填·换屏重建）。 */
let statHost: HTMLElement | null = null;

/** 右栏开合（旧 `L.railOff` 同义·默认开着·栏内容在 S2b-2 接上）。 */
/** 右栏开局开合＝旧 `99b-layer.js:496` 那三段：URL `?rail=0|1` 优先→本机记的开合→都没就按窗口宽（≤860 开局收起）。 */
let railOn = ((): boolean => {
    const q = new URLSearchParams(window.location.search).get('rail') ?? '';
    if (q === '0') {
        return false;
    }
    if (q === '1') {
        return true;
    }
    let saved = '';
    try {
        saved = window.localStorage.getItem('novel-platform:rail') ?? '';
    } catch {
        saved = '';
    }
    if (saved !== '') {
        return saved === 'on';
    }
    return window.innerWidth > 860;
})();

/** 开合右栏（旧 `setRail` 同义）：改 `body[data-rail]`·存本机·顶栏那枚钮跟着走。 */
function setRail(on: boolean): void {
    railOn = on;
    document.body.dataset.rail = railOn ? 'on' : 'off';
    try {
        window.localStorage.setItem('novel-platform:rail', railOn ? 'on' : 'off');
    } catch {
        // 记不进去只影响下一局的开合态·不拦页面。
    }
    topBar.setRailState();
}

/** 事件流最后一次落地与最后一次重取的时刻（顶栏「已同步」那一枚胶囊的读数）。 */
let lastSyncAt = 0;

function liveText(): string {
    if (lastSyncAt === 0) {
        return '—';
    }
    const ago = Math.max(0, Math.round((Date.now() - lastSyncAt) / 1000));
    return ago < 5 ? '刚刚' : `${ago} 秒前`;
}

function notify(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    toast.show(message, level);
}

function currentRow(): ChapterStatusRow | null {
    return statusRows.find((row) => row.chapter === rememberedChapter) ?? null;
}

/** 状态词（负责人 2026-12 十三歩口径）：入档优先→已写→已排拍（有剧情件未写正文）→未落笔；旧「已排拍优先」判序作废。 */
function stageWord(row: ChapterStatusRow | null): string {
    if (row === null) {
        return '未落笔';
    }
    if (row.archived > 0) {
        return '入档';
    }
    if (row.paras > 0) {
        return '已写';
    }
    if (row.files.design) {
        return '已排拍';
    }
    return '未落笔';
}

const feed = new FeedClient({
    onEvents: (events) => {
        lastSyncAt = Date.now();
        store.invalidate(events.map((event) => event.slice));
        topBar.setLive();
        if (events.some((event) => event.slice === 'notes' || event.slice === 'sessions')) {
            void rail?.refresh();
        }
        // 负责人 2026-11-24 判：创作平台内的批注不再转发到 DSH 会话内的批注管理面板——
        // 连「账变了」都不再报给插件（原先这一笔会让插件重拉本会话分区、把平台批注摆进它的批注栏）。
        void refreshChapterReadings(false);
    },
    onGap: () => {
        void mountPanel(activeId, true);
    },
});

const chapterHandlers = new Set<(chapter: string) => void>();

let rememberedChapter: string = chapterFromUrl();

const chapterChoice: ChapterChoice = {
    current: () => rememberedChapter,
    set: (next) => {
        if (next === rememberedChapter) {
            return;
        }
        rememberedChapter = next;
        try {
            window.localStorage.setItem('novel-platform:c', next);
        } catch {
            // 存不进去不影响这一屏。
        }
        writeUrl(activeId, rememberedChapter);
        for (const handler of chapterHandlers) {
            handler(next);
        }
        nav?.markActive();
        void rail?.refresh();
        // 认章的屏自己订阅了变化、就地重取（拆屏重挂会让屏内空一帧＝换章看着闪一下）；
        // 不认章的屏照旧重挂一次（面板里的取数与筛选全部重走 store）。
        if (current?.chapterLocal === true) {
            if (stage !== null) {
                wireScrollMemory(stage, `${activeId}|${rememberedChapter}`);
            }
            topBar.render();
            renderStatus();
        } else {
            void mountPanel(activeId, true);
        }
    },
    onChanged: (handler) => {
        chapterHandlers.add(handler);
        return () => {
            chapterHandlers.delete(handler);
        };
    },
};

const ctx: UiContext = {
    store,
    feed,
    chapter: chapterChoice,
    notify,
    statHost: () => statHost,
    // 当前那一屏的作用域（面板里要挂全局监听／定时器时走它：换屏自动收，不用面板自己记得摘）。
    // 挂在屏之前一定先建好（见 `mountPanel`），所以这里不会回 null；万一真没建（壳没走 mountPanel），
    // 给一个不收集的“空作用域”兜底——面板代码不该因为壳没初始化就炸。
    scope: () => panelScope,
    // 引用只进本平台的会话框（负责人 2026-11-24：不再转发到 DSH 会话内的批注管理面板）。
    cite: (label) => {
        rail?.cite(label);
    },
    // 那条批注被删了就把它从会话引用里摘掉（回「真摘掉了」·`notes/notesPanel.ts` 删成功后调）。
    uncite: (label) => rail?.uncite(label) ?? false,
    // 这条引用在不在会话框里（批注屏那枚「添加到会话」钮按它显）。
    cited: (label) => rail?.isCited(label) ?? false,
    // 面板侧的一笔「交给会话」（新段／新拍这类）＝右栏那条投递链·没右栏就报原因·不谎称已送出。
    askSession: (draft) => rail?.ask(draft) ?? Promise.resolve(askRefused()),
};

let nav: ChapNav | null = null;

let rail: AiRail | null = null;

/** 嵌入协议（会话侧插件把这一页嵌进宿主页的标签里）·没嵌就这一层不开。 */
let embed: Embed | null = null;

/** 删掉的是当前书：服务端已把 `cur` 移到剩下第一本·就地换过去（不整页重载）。
 *  接线在这里·顺序与口径在 `shell/bookRebase.ts`（中心文件只管装配）。 */
const rebaseBook = createBookRebase({
    store,
    forgetChapter: () => {
        rememberedChapter = '';
        try {
            window.localStorage.removeItem('novel-platform:c');
        } catch {
            // 记不进去只影响下一局的开屏落点。
        }
    },
    resolveChapter,
    refreshReadings: () => refreshChapterReadings(false),
    refreshRail: async () => {
        await rail?.refresh();
    },
    remount: () => mountPanel(activeId, true),
});

const bookSwitch = createBookSwitch({
    store,
    notify,
    // 书目变了（删了一本）：只把顶栏那一枚书胶囊重画。页签与工具条跟书目无关，
    // 整块清空重画就是屏幕上看得见的那一下（负责人 2026-11-26 报的「闪」）。
    onBooksChanged: () => {
        topBar.renderBook();
    },
    rebase: () => rebaseBook.run(),
});

const topBar = createTopBar({
    registry,
    activeId: () => activeId,
    pick: (id) => {
        void mountPanel(id, false);
    },
    version: () => platformVersion,
    bookLabel: () => bookSwitch.bookLabel(),
    bookRows: () => bookSwitch.bookRows(),
    bookCur: () => bookSwitch.bookCur(),
    switchBook: (id) => bookSwitch.switchBook(id),
    removeBook: (id) => bookSwitch.deleteBook(id),
    newBook: () => bookSwitch.newBook(),
    chapterName: () => rememberedChapter,
    chapterStage: () => stageWord(currentRow()),
    beats: () => currentRow()?.beats ?? 0,
    openNotes: () => statusRows.reduce((sum, row) => sum + row.openNotes, 0),
    liveText,
    liveClick: () => {
        lastSyncAt = Date.now();
        void mountPanel(activeId, true);
    },
    railOn: () => railOn,
    toggleRail: () => {
        setRail(!railOn);
    },
    fsPercent: () => display.fsPercent(),
    stepFs: (delta) => {
        display.step('fs', delta);
    },
    resetUi: () => {
        display.reset();
        clearSavedRailWidth();
        notify('字号回 100%·右栏宽回默认', 'info');
    },
});

let current: PanelModule | null = null;

/** 当前那一屏的作用域：屏里挂的监听与定时器都归它，换屏时 `dispose()` 一次收完。
 *  起手就是一个已经收掉的空作用域：`ctx.scope()` 因此**永远不返 null**（面板代码里不必到处判空），
 *  而「还没挂屏」与「屏已卸」两种情形下它都是个什么都不收集的空壳——没挂上就没得漏。 */
let panelScope: Scope = createScope();
panelScope.dispose();

let activeId: string = registry.find(panelIdFromUrl())?.id ?? registry.list()[0]?.id ?? '';

function renderStatus(): void {
    statusLine.render({
        host: window.location.host,
        version: platformVersion,
        chapters: chapterCount,
        panel: current?.title ?? '',
        chapter: rememberedChapter,
        keymap: current?.keymap ?? [],
        runtime: display.label(),
    });
}

/** 章表与顶栏胶囊用的读数：一次取齐，别的地方只引用。`full`＝连顶栏那两排页签与工具条一起重画。 */
async function refreshChapterReadings(full: boolean = true): Promise<void> {
    if (nav === null) {
        return;
    }
    await nav.refresh();
    statusRows = nav.rows();
    chapterCount = statusRows.length;
    if (full) {
        topBar.render();
    } else {
        // 事件流报的是一条切片变动（删书那条把 `books` 与 `chapters` 一起推）：
        // 页签与工具条只吃面板登记与显示控件，跟这里的读数无关——整块清空重画就是屏幕上那一下闪。
        topBar.renderBook();
        topBar.setLive();
    }
    renderStatus();
}

async function mountPanel(id: string, force: boolean): Promise<void> {
    if (stage === null) {
        notify('页面结构里缺 `#stage`，挂不了屏', 'error');
        return;
    }
    const panel = registry.find(id);
    if (panel === null) {
        notify(`没有这个面板：${id}`, 'error');
        return;
    }
    // 屏作用域：这一屏挂上去的东西（监听、定时器、外部订阅）都由它管，换屏时一次全收。
    // 先卸旧屏（`unmount` 可能还要用作用域做收尾），再收作用域，最后给新屏建一个新的。
    if (current !== null && current.unmount !== undefined) {
        current.unmount();
    }
    panelScope.dispose();
    panelScope = createScope();
    for (const slice of panel.slices) {
        try {
            await store.load(slice, { force });
        } catch (error) {
            notify(error instanceof Error ? error.message : String(error), 'warn');
        }
    }
    // 屏的容器照旧平台：`section.win[data-w]` > `.winhead`（标题＋读数胶囊）＋ `#body`（屏内内容）。
    const section = document.createElement('section');
    section.className = 'win on';
    section.dataset.w = panel.id;
    const body = document.createElement('div');
    body.id = 'body';
    // 字号作用域：屏内容根跟顶栏字号走（契约见 `design-system/surface.css.ts`）；屏头 `.winhead` 不挂＝外壳不跟。
    body.setAttribute(fsScopeAttr, Surface.content);
    statHost = null;
    if (panel.noHead !== true) {
        // 旧平台屏头＝`<div class="winhead …">`（台面是 `winhead desk-head`·`99b-layer.js:1325`）：`headClass` 只补额外类名。
        const head = document.createElement('div');
        head.className = panel.headClass === undefined ? 'winhead' : `winhead ${panel.headClass}`;
        if (panel.renderHead !== undefined) {
            panel.renderHead(head);
        } else {
            const title = document.createElement('h2');
            title.textContent = panel.title;
            // 旧 `00-core.js:196-213 headFor()`：屏头右边那一排读数胶囊由屏自己填（壳只给槽）。
            const stat = document.createElement('div');
            stat.className = 'stat';
            head.append(title, stat);
            statHost = stat;
        }
        section.append(head);
    }
    section.append(body);
    stage.replaceChildren(section);
    panel.mount(body, ctx);
    current = panel;
    activeId = id;
    document.body.dataset.win = panel.id;
    try {
        window.localStorage.setItem('novel-platform:w', id);
    } catch {
        // 存不进去不影响这一屏。
    }
    writeUrl(activeId, rememberedChapter);
    topBar.render();
    renderStatus();
    wireScrollMemory(stage, `${id}|${rememberedChapter}`);
    nav?.markActive();
}

/** 开屏落在哪一章：查询里的 → 上次记的 → 第一本有正文的章（章清单不写死·照登记与盘上文件对平）。 */
async function resolveChapter(): Promise<void> {
    let saved: string | null = null;
    try {
        saved = window.localStorage.getItem('novel-platform:c');
    } catch {
        saved = null;
    }
    if (rememberedChapter === '' && saved !== null) {
        rememberedChapter = saved;
    }
    let list: ChapterListSlice;
    try {
        list = await store.loadAs('chapters', { params: { kind: 'body' } });
    } catch (error) {
        notify(`取章清单失败：${error instanceof Error ? error.message : String(error)}`, 'error');
        return;
    }
    chapterCount = list.chapters.length;
    const names = list.chapters.map((row) => row.chapter);
    if (!names.includes(rememberedChapter)) {
        const firstWritten = list.chapters.find((row) => row.paras > 0);
        rememberedChapter = firstWritten?.chapter ?? names[0] ?? '';
    }
    writeUrl(activeId, rememberedChapter);
}

function wireKeys(): void {
    document.addEventListener('keydown', (event) => {
        const target = event.target;
        if (target instanceof HTMLElement) {
            const tag = target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
                return;
            }
        }
        if (event.altKey && event.code === 'BracketLeft') {
            display.step('fs', -1);
            return;
        }
        if (event.altKey && event.code === 'BracketRight') {
            display.step('fs', 1);
            return;
        }
        if (event.altKey && (event.code === 'Digit0' || event.code === 'Numpad0')) {
            display.reset();
            notify('字号回 100%', 'info');
            return;
        }
        if (event.key === 'r' || event.key === 'R') {
            void mountPanel(activeId, true);
            return;
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            // 循环只走顶栏上列得出的屏（收进工作台页签的三面不单独算一屏）。
            const ids = registry
                .list()
                .filter((panel) => panel.navHidden !== true)
                .map((panel) => panel.id);
            const at = ids.indexOf(activeId);
            if (at < 0) {
                return;
            }
            const step = event.key === 'ArrowRight' ? 1 : -1;
            const next = (at + step + ids.length) % ids.length;
            void mountPanel(ids[next] ?? '', false);
        }
    });
}

/** 深链落点（`?w=`／`?c=`／`?face=`／`?beat=`）都在 `shell/deepLink.ts`·这里只把当前屏与当前章交给它。 */
const deep = createDeepLink({
    currentChapter: () => rememberedChapter,
    setChapter: (next) => chapterChoice.set(next),
    currentPanel: () => current,
    mount: (panel) => {
        void mountPanel(panel, false);
    },
});

async function boot(): Promise<void> {
    // 验收口子：切屏后全局监听数归 0 是 M2 的硬判据，得有个真读数可查（`tmp/m2/verify-m2.mts` 读它）。
    // 只读、不控制任何行为；面板自己挂的监听通过 `ctx.scope()` 进来，壳这一层不额外记账。
    Object.defineProperty(globalThis, '__DSH_SCOPE__', {
        value: {
            listeners: () => globalListenerCount(),
            panelScopeSize: () => panelScope.size(),
        },
        configurable: true,
    });
    document.body.dataset.rail = railOn ? 'on' : 'off';
    // 切书与建书是整页重载：过来一句才看得出刚做了什么（旧 `resetToBook` 那句 toast 的对应物）。
    // 删书不再整页重载（见 `bookSwitch.deleteBook`）·删掉的那一句就地报，不走这一条。
    const switched = urlParam('sw');
    if (switched !== '') notify(`已切到「${switched}」`, 'info');
    const newTitle = urlParam('nb');
    if (newTitle !== '') notify(`已建《${newTitle}》·自带第1章（十三歩流程与事务按通用流程模板件种下）`, 'info');
    // 顶栏高写回 `--topbar-h`：右侧抽屉从顶栏下面起（不压在顶栏上·顶栏换行也跟着重量）
    watchTopBarHeight();
    // 右侧常驻 AI 栏（旧 `railHtml()`＋`paintRail()`·类名照旧）：直接长在页面结构里的 `#airail` 上。
    // 「交给 AI」的投递出口＝嵌页那一层（`embed.ask`）·回信走 `embed` 的 `onFlow` 转回右栏。
    rail = createAiRail(ctx, {
        fold: () => {
            setRail(!railOn);
        },
        reveal: () => {
            if (!railOn) setRail(true);
        },
        askOut: (item) => embed?.ask(item) ?? false,
        embedded: () => embed?.embedded ?? false,
        bridgeVer: () => embed?.bridgeVer() ?? '',
        sessync: (scope: 'all' | 'ws' | 'wsOnly', ws: string) => embed?.sessync(scope, ws) ?? false,
    });
    // 右栏拖宽（旧 `.ar-rz` 那一握·`--railw` 一处真值）：把手是右栏自己造的，要等 `createAiRail` 挂上才有。
    wireRailWidthDrag();
    // 嵌入协议（页面侧）：插件那一段直发的写回都改走这一条代发通道（判 3 同源守卫不吃跳域请求）。
    // 嵌入协议（页面侧）：插件那一段直发的写回都改走这一条代发通道（判 3 同源守卫不吃跳域请求）·推回来的都走 `onFlow`。
    embed = createEmbed({ ctx, locate: (target) => deep.goto(target), onFlow: (event) => rail?.onFlow(event) });
    embed.announce();
    await rail.refresh();
    wireKeys();
    topBar.render();
    await resolveChapter();
    nav = createChapNav(ctx, () => {
        notify('跳到「批注」屏看未收口的批注（右栏接上后这一钮直接在栏里跳）', 'info');
        void mountPanel('notes', false);
    });
    await refreshChapterReadings();
    await rail?.refresh();
    await mountPanel(activeId, false);
    try {
        const project = (await store.load('project')) as ProjectSlice;
        platformVersion = project.platformVersion;
    } catch (error) {
        notify(error instanceof Error ? `取不到项目登记：${error.message}` : '取不到项目登记', 'error');
    }
    await bookSwitch.loadInitial();
    topBar.render();
    renderStatus();
    try {
        await feed.start();
        // 事件流建起来了就把「已同步」那一枚摆正（没事件也算刚对过一次时）。
        lastSyncAt = Date.now();
        topBar.setLive();
    } catch (error) {
        notify(error instanceof Error ? `事件流未建立：${error.message}` : '事件流未建立', 'warn');
    }
}

window.addEventListener('beforeunload', () => {
    feed.stop();
});

void boot();
