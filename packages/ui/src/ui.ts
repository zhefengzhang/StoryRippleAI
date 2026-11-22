/** 页面入口＝壳装配：面板插槽 → 顶栏三组导航 → 章轨 → 挂载/卸载 → 事件流接回 store（§十一·§十七 1）。
 *  使用时机：`index.html` 以 `<script type="module" src="./app/ui.js">` 载入本文件的产物。
 *  口径：这里只装配，不写业务；导航、章轨、底栏读数都由注册表与切片生成（中心文件不随功能增长）；
 *        章的选择归壳（章轨·深链·插件侧半都是入口），面板只读 `ctx.chapter` 并订阅变化。 */
import type { ChapterListSlice, ProjectSlice } from '@contracts';
import { toChapterRef } from '@contracts';
import { FeedClient } from '@ui/common/feed';
import type { ChapterChoice, PanelModule, UiContext } from '@ui/common/panelSlot';
import { PanelRegistry } from '@ui/common/panelSlot';
import { registerPanels } from '@ui/register';
import { SliceStore } from '@ui/common/store';
import { createChapterRail } from '@ui/shell/chapterRail';
import type { ChapterRail } from '@ui/shell/chapterRail';
import { createDisplayCtl } from '@ui/shell/displayCtl';
import { createStatusBar } from '@ui/shell/statusBar';
import { createToast, wireRejectionToast } from '@ui/shell/toast';
import { wireScrollMemory } from '@ui/shell/scrollMemory';
import { createTopBar } from '@ui/shell/topBar';

const registry = new PanelRegistry();

registerPanels(registry);

const store = new SliceStore();

const header = document.getElementById('deskHeader');

const railHost = document.getElementById('deskRail');

const main = document.getElementById('deskMain');

const statusNode = document.getElementById('deskStatus');

const toast = createToast();

document.body.append(toast.node);
wireRejectionToast(toast);

const display = createDisplayCtl();

let platformVersion = '0.1.0';

let bookLabel = '';

let chapterCount = 0;

/** 事件流最后一次落地与最后一次重取的时刻（顶栏「已同步」那一枚胶囊的读数）。 */
let lastSyncAt = 0;

function liveText(): string {
    if (lastSyncAt === 0) {
        return '—';
    }
    const ago = Math.max(0, Math.round((Date.now() - lastSyncAt) / 1000));
    return ago < 5 ? '刚刚' : `${ago} 秒前`;
}

const feed = new FeedClient({
    onEvents: (events) => {
        lastSyncAt = Date.now();
        store.invalidate(events.map((event) => event.slice));
        topBar.setLive();
    },
    onGap: () => {
        void mountPanel(activeId, true);
    },
});

function notify(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    toast.show(message, level);
}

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
        rail?.markActive();
        // 章换了，当前屏跟着重挂一次（面板里的取数与筛选全部重走 store·不靠面板自己记）。
        // B3 改造三面与右栏时，面板内那份选章控件会从代码里摘掉，只留章轨一处。
        void mountPanel(activeId, true);
        renderStatus();
    },
    onChanged: (handler) => {
        chapterHandlers.add(handler);
        return () => {
            chapterHandlers.delete(handler);
        };
    },
};

const ctx: UiContext = { store, feed, chapter: chapterChoice, notify };

let rail: ChapterRail | null = null;

const topBar = createTopBar({
    host: header ?? document.createElement('header'),
    registry,
    activeId: () => activeId,
    pick: (id) => {
        void mountPanel(id, false);
    },
    version: () => platformVersion,
    bookLabel: () => bookLabel,
    liveText,
    liveClick: () => {
        lastSyncAt = Date.now();
        void mountPanel(activeId, true);
    },
    displayLabel: () => display.label(),
    displayStep: (which, delta) => {
        display.step(which, delta);
    },
    displayReset: () => {
        display.reset();
    },
    notify,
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
    const bar = statusNode === null ? null : createStatusBar(statusNode);
    if (bar === null) {
        return;
    }
    bar.render({
        host: window.location.host,
        version: platformVersion,
        chapters: chapterCount,
        panel: current?.title ?? '',
        chapter: rememberedChapter,
        keymap: current?.keymap ?? [],
        runtime: display.label(),
    });
}

async function mountPanel(id: string, force: boolean): Promise<void> {
    if (main === null) {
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
    main.replaceChildren();
    panel.mount(main, ctx);
    current = panel;
    activeId = id;
    try {
        window.localStorage.setItem('novel-platform:w', id);
    } catch {
        // 存不进去不影响这一屏。
    }
    writeUrl();
    topBar.render();
    renderStatus();
    wireScrollMemory(main, `${id}|${rememberedChapter}`);
    if (rail !== null) {
        rail.markActive();
    }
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
            renderStatus();
            return;
        }
        if (event.altKey && event.code === 'BracketRight') {
            display.step('fs', 1);
            renderStatus();
            return;
        }
        if (event.altKey && (event.code === 'Digit0' || event.code === 'Numpad0')) {
            display.reset();
            renderStatus();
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

async function boot(): Promise<void> {
    wireKeys();
    topBar.render();
    await resolveChapter();
    if (railHost !== null) {
        rail = createChapterRail(ctx, () => {
            notify('建章＝往「会话请求」屏送一条 `chap` 请求（自动落章待 P5 投递链）', 'info');
            void mountPanel('sessreq', false);
        });
        railHost.append(rail.node);
        await rail.refresh();
    }
    await mountPanel(activeId, false);
    try {
        const project = (await store.load('project')) as ProjectSlice;
        platformVersion = project.platformVersion;
        bookLabel = project.name;
    } catch (error) {
        notify(error instanceof Error ? `取不到项目登记：${error.message}` : '取不到项目登记', 'error');
    }
    try {
        const books = await store.loadAs('books');
        const current = books.rows.find((row) => row.cur);
        bookLabel = current?.title ?? bookLabel;
    } catch {
        // 书目读不到就用项目名·不拦启动。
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
