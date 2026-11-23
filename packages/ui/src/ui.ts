/** 页面入口＝壳装配：面板插槽 → 顶栏（`#tabs`＋`#tools`）→ 左栏章表（`#nav`）→ 屏（`#stage` 里的 `section.win`）→ 底栏（`#status`）→ 事件流接回 store。
 *  骨架与类名照旧平台（真源 `tools/platform_page.py:374-418`＋`tools/web/00-core.js:133-213`·地图见 `tmp/新平台UI对齐迁移-处理计划.md` §6.1）。
 *  口径：这里只装配，不写业务；导航、章表、底栏读数都由注册表与切片生成（中心文件不随功能增长·§十七 1）；
 *        章的选择归壳（左栏章表·深链·插件侧半都是入口），面板只读 `ctx.chapter` 并订阅变化；
 *        `body` 上挂 `data-win`（当前屏）／`data-rail`（右栏开合）／`data-mode`（工作台三面）三个态，旧样式按它们排版。 */
import type { BooksSlice, ChapterListSlice, ChapterStatusRow, ProjectSlice } from '@contracts';
import { toChapterRef } from '@contracts';
import { FeedClient } from '@ui/common/feed';
import { openNewBookCard } from '@ui/common/newBookCard';
import type { ChapterChoice, PanelModule, UiContext } from '@ui/common/panelSlot';
import { PanelRegistry } from '@ui/common/panelSlot';
import { askRefused } from '@ui/common/sessReqQueue';
import { registerPanels } from '@ui/register';
import { SliceStore } from '@ui/common/store';
import { createChapNav } from '@ui/shell/chapNav';
import type { ChapNav } from '@ui/shell/chapNav';
import { createAiRail } from '@ui/shell/aiRail';
import type { AiRail } from '@ui/shell/aiRail';
import { createDisplayCtl } from '@ui/shell/displayCtl';
import { createStatusLine } from '@ui/shell/statusLine';
import { createToast, wireRejectionToast } from '@ui/shell/toast';
import { requestApi } from '@ui/common/requestApi';
import { urlParam } from '@ui/common/uiState';
import { wireScrollMemory } from '@ui/shell/scrollMemory';
import { createTopBar } from '@ui/shell/topBar';
import { watchTopBarHeight } from '@ui/shell/topBarHeight';
import { citeFlowAdd, createEmbed } from '@ui/shell/embed';
import type { Embed, EmbedTarget } from '@ui/shell/embed';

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

/** 当前书名（顶栏品牌旁那一枚胶囊·点开就是书库菜单）。 */
let bookLabel = '';

/** 书目切片（壳在启动时取一份·书胶囊点开的菜单与建书后的重取都用这一份·面板不各自再取）。 */
let booksSlice: BooksSlice | null = null;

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

/** 状态词照旧 `00-core.js:140` 的判序：设计态优先→入档→已写→未落笔。 */
function stageWord(row: ChapterStatusRow | null): string {
    if (row === null) {
        return '未落笔';
    }
    if (row.files.design) {
        return '设计态';
    }
    if (row.archived > 0) {
        return '入档';
    }
    if (row.paras > 0) {
        return '已写';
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
        // 批注账变了（状态／正文／删／改绑）：嵌在会话侧插件里的批注栏跟着重拉（旧 `snStatus` 同义）。
        if (embed !== null && events.some((event) => event.slice === 'notes')) {
            embed.status(rememberedChapter);
        }
        void refreshChapterReadings();
    },
    onGap: () => {
        void mountPanel(activeId, true);
    },
});

/** 面板定位写在查询里（`?w=prose`）·旧写法优先；也认路径（`/prose`）与 hash（`#prose`）。 */
function panelIdFromUrl(): string {
    const fromQuery = new URLSearchParams(window.location.search).get('w') ?? '';
    if (fromQuery !== '') {
        return fromQuery;
    }
    const fromPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (fromPath !== '' && fromPath !== 'index.html' && !fromPath.includes('.')) {
        return fromPath;
    }
    return window.location.hash.replace(/^#/, '');
}

/** 章号写在查询里（`?c=第16章`·也认 `16` 与旧的 `?chapter=`）：链接能直达「某一章的某一屏」。 */
function chapterFromUrl(): string {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('c') ?? params.get('chapter') ?? '';
    return raw === '' ? '' : (toChapterRef(raw) ?? '');
}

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
        writeUrl();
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
    cite: (label) => {
        rail?.cite(label);
        // 「交给 AI」这条引用也递给出嵌的会话侧插件（`flow:add`·旧页面划选→带进会话那一条链的对应物）。
        embed?.add(citeFlowAdd(label, rememberedChapter));
    },
    // 面板侧的一笔「交给会话」（新段／新拍这类）＝右栏那条投递链·没右栏就报原因·不谎称已送出。
    askSession: (draft) => rail?.ask(draft) ?? Promise.resolve(askRefused()),
};

let nav: ChapNav | null = null;

let rail: AiRail | null = null;

/** 嵌入协议（会话侧插件把这一页嵌进宿主页的标签里）·没嵌就这一层不开。 */
let embed: Embed | null = null;

const topBar = createTopBar({
    registry,
    activeId: () => activeId,
    pick: (id) => {
        void mountPanel(id, false);
    },
    version: () => platformVersion,
    bookLabel: () => bookLabel,
    bookRows: () => booksSlice?.rows ?? [],
    bookCur: () => booksSlice?.cur ?? '',
    switchBook: (id) => void switchBook(id),
    removeBook: (id) => void deleteBook(id),
    newBook: () => openNewBookCard({ notify, revOf: booksRev, onCreated: (title) => createdBook(title) }),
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
    zoomPercent: () => display.zoomPercent(),
    stepFs: (delta) => {
        display.step('fs', delta);
    },
    stepZoom: (delta) => {
        display.step('zoom', delta);
    },
    resetUi: () => {
        display.reset();
        notify('字号与缩放回 100%', 'info');
    },
});

let current: PanelModule | null = null;

let activeId: string = registry.find(panelIdFromUrl())?.id ?? registry.list()[0]?.id ?? '';

function writeUrl(): void {
    const url = new URL(window.location.href);
    url.searchParams.set('w', activeId);
    if (rememberedChapter !== '') {
        url.searchParams.set('c', rememberedChapter);
    }
    window.history.replaceState(null, '', url);
}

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

/** 书目登记里的当前书指针与每一本（建书与切书都要带那份登记件的现值指纹·判 2）。 */
async function booksRev(): Promise<string> {
    const slice = await store.loadAs('books', { force: true });
    booksSlice = slice;
    bookLabel = slice.rows.find((row) => row.cur)?.title ?? '';
    return slice.rev;
}

/** 「新建作品」卡片建成之后：建书也把登记里的 `cur` 指到新那一本（服务端句柄跟着换目录＋监听重挂），
 *  页上同样清掉本机章号、整页重载到工作台（同切书／删书那两条）——不重载就还挂着上一本的章·章级件两头对不上。 */
function createdBook(title: string): void {
    try {
        window.localStorage.removeItem('novel-platform:c');
    } catch {
        // 清不掉就算了：重载后按新书的章清单重认（新书只带它自带的那一章）。
    }
    window.location.assign(`/desk?nb=${encodeURIComponent(title)}`);
}

/** 书库菜单里点非当前书那一行＝切书（旧 `switchBook()`＋`resetToBook()`：切完书内状态清零、重拉这一本的章表、回工作台）。
 *  新平台走整页重载：上一本书的切片缓存、选中、滚动位都不留在页上（§陷阱「状态不泄漏」）；
 *  开屏落在哪一章由 `resolveChapter` 按新书的章清单重认（本机存的旧章号不在清单里就回落到第一本有正文的章）。 */
async function switchBook(id: string): Promise<void> {
    try {
        const rev = await booksRev();
        const out = await requestApi('POST /api/book', { op: 'switch', id, rev });
        try {
            window.localStorage.removeItem('novel-platform:c');
        } catch {
            // 存不进去就算了：重载后会按新书的章清单重认。
        }
        const label = out.switched === '' ? out.id : out.switched;
        window.location.assign(`/desk?sw=${encodeURIComponent(label)}`);
    } catch (error) {
        notify(error instanceof Error ? error.message : String(error), 'warn');
    }
}

/** 书库菜单行尾那枚 🗑＝删书（旧基线没这一钮·负责人 2026-11-23 要）：登记里摘掉这一本，
 *  整本目录归档进 `tmp/备份/删除/<书目录>`（不销毁·可撤销·与条目删除同一口径）。锁＝这份登记件的现值指纹（判 2）。
 *  删完同样整页重载：上一本的书内状态不留在页上（同切书那一条）；删的是当前书时服务端把 `cur` 移到剩下第一本。 */
async function deleteBook(id: string): Promise<void> {
    try {
        const rev = await booksRev();
        const out = await requestApi('POST /api/book', { op: 'delete', id, rev });
        try {
            window.localStorage.removeItem('novel-platform:c');
        } catch {
            // 清不掉就算了：重载后按新书的章清单重认。
        }
        const label = out.removed === '' ? out.id : out.removed;
        window.location.assign(`/desk?rm=${encodeURIComponent(label)}`);
    } catch (error) {
        notify(error instanceof Error ? error.message : String(error), 'warn');
    }
}

/** 章表与顶栏胶囊用的读数：一次取齐，别的地方只引用。 */
async function refreshChapterReadings(): Promise<void> {
    if (nav === null) {
        return;
    }
    await nav.refresh();
    statusRows = nav.rows();
    chapterCount = statusRows.length;
    topBar.render();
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
    if (current !== null && current.unmount !== undefined) {
        current.unmount();
    }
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
    writeUrl();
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
    writeUrl();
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
            notify('字号与缩放回 100%', 'info');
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

/** 深链落点＝换屏＋换面＋换章＋落那一拍（右栏「定位」与会话侧插件的 `flow:locate` 共用这一条）。
 *  已经挂着的屏先让它在原地接（`PanelModule.locate`）：重挂会把屏头那一行（章轨＋四面页签）拆了重建＝点一下闪一下。 */
function gotoFace(target: EmbedTarget): void {
    const url = new URL(window.location.href);
    url.searchParams.set('w', target.panel);
    if (target.face !== '') {
        url.searchParams.set('face', target.face);
    }
    if (target.beat === '') url.searchParams.delete('beat');
    else url.searchParams.set('beat', target.beat);
    window.history.replaceState(null, '', url);
    const chapterMoved = target.chapter !== '' && target.chapter !== rememberedChapter;
    if (chapterMoved) {
        chapterChoice.set(target.chapter);
    }
    const taken = current !== null && current.id === target.panel && current.locate?.(target) === true;
    // 这一屏没接住（或不是当前屏）才重挂：认章的屏换章只重取不重挂。
    if (!taken && (!chapterMoved || current?.chapterLocal === true)) {
        void mountPanel(target.panel, false);
    }
}

async function boot(): Promise<void> {
    document.body.dataset.rail = railOn ? 'on' : 'off';
    // 切书／删书／建书都是整页重载：过来一句才看得出刚做了什么（旧 `resetToBook` 那句 toast 的对应物）。
    const switched = urlParam('sw');
    if (switched !== '') notify(`已切到「${switched}」`, 'info');
    const removedBook = urlParam('rm');
    if (removedBook !== '') notify(`已删掉「${removedBook}」（整本目录已归档 tmp/备份/删除/·可撤销）`, 'info');
    const newTitle = urlParam('nb');
    if (newTitle !== '') notify(`已建《${newTitle}》·自带第1章（九步流程与事务按当前书最近一份流程件种下）`, 'info');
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
        locate: (chapter, beatId) => gotoFace({ chapter, panel: 'desk', face: 'beat', beat: beatId }),
        askOut: (item) => embed?.ask(item) ?? false,
        embedded: () => embed?.embedded ?? false,
        bridgeVer: () => embed?.bridgeVer() ?? '',
        sessync: () => embed?.sessync() ?? false,
    });
    // 嵌入协议（页面侧）：插件那一段直发的写回都改走这一条代发通道（判 3 同源守卫不吃跳域请求）。
    // 嵌入协议（页面侧）：插件那一段直发的写回都改走这一条代发通道（判 3 同源守卫不吃跳域请求）·推回来的都走 `onFlow`。
    embed = createEmbed({ ctx, locate: gotoFace, onFlow: (event) => rail?.onFlow(event) });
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
    try {
        booksSlice = await store.loadAs('books');
        bookLabel = booksSlice.rows.find((row) => row.cur)?.title ?? '';
    } catch {
        // 书目读不到就不填顶栏那一枚胶囊·不拦启动。
    }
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
