/** 页面入口＝壳装配：面板插槽 → 导航 → 挂载/卸载 → 事件流接回 store（§十一·§十七 1）。
 *  使用时机：`index.html` 以 `<script type="module" src="./ui.js">` 载入本文件的产物。
 *  限制：这里只装配，不写业务；导航与面板都由注册表生成（中心文件不随功能增长）。 */
import type { ProjectSlice } from '@contracts';
import { toChapterRef } from '@contracts';
import { FeedClient } from '@ui/common/feed';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import type { ChapterChoice } from '@ui/common/panelSlot';
import { PanelRegistry } from '@ui/common/panelSlot';
import { registerPanels } from '@ui/register';
import { SliceStore } from '@ui/common/store';

const registry = new PanelRegistry();

registerPanels(registry);

const store = new SliceStore();

const statusLine = document.getElementById('deskStatus');

const header = document.getElementById('deskHeader');

const nav = document.getElementById('deskNav');

const main = document.getElementById('deskMain');

const feed = new FeedClient({
    onEvents: (events) => {
        store.invalidate(events.map((event) => event.slice));
    },
    onGap: () => {
        void mountPanel(activeId, true);
    },
});

/** 面板定位可写在路径（`/prose`）或 hash（`#prose`）里：刷新保持当前屏、链接可分享、插件侧半能直达某一屏。 */
function panelIdFromUrl(): string | null {
    const fromPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (fromPath !== '' && fromPath !== 'index.html' && !fromPath.includes('.')) {
        return fromPath;
    }
    const raw = window.location.hash.replace(/^#/, '');
    return raw === '' ? null : raw;
}

let activeId: string = registry.find(panelIdFromUrl() ?? '')?.id ?? registry.list()[0]?.id ?? '';

function notify(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    if (statusLine === null) {
        return;
    }
    statusLine.textContent = message;
    statusLine.dataset.level = level;
}

/** 章号可以写在查询里（`/state?chapter=第16章`·也认 `16`）：链接能直达「某一章的某一屏」·
 *  与旧平台的 `?chapter=` 写法一致（负责人在旧页面上就是这么跳的）。写法不合法就不认。 */
function chapterFromUrl(): string | null {
    const raw = new URLSearchParams(window.location.search).get('chapter');
    if (raw === null || raw === '') {
        return null;
    }
    return toChapterRef(raw);
}

let sharedChapter: string = chapterFromUrl() ?? '';

const chapterChoice: ChapterChoice = {
    current: () => sharedChapter,
    set: (next) => {
        sharedChapter = next;
        // 选章同时把查询写回地址栏（不刷新）：刷新保持这一章、链接可分享、插件侧半能直达。
        const url = new URL(window.location.href);
        url.searchParams.set('chapter', next);
        window.history.replaceState(null, '', url);
    },
};

const ctx: UiContext = { store, feed, chapter: chapterChoice, notify };

let current: PanelModule | null = null;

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
    main.replaceChildren();
    for (const slice of panel.slices) {
        try {
            await store.load(slice, { force });
        } catch (error) {
            notify(error instanceof Error ? error.message : String(error), 'warn');
        }
    }
    panel.mount(main, ctx);
    current = panel;
    activeId = id;
    if (window.location.pathname.replace(/^\/+|\/+$/g, '') === '' && panelIdFromUrl() !== id) {
        window.location.hash = id;
    }
    for (const button of Array.from(nav?.children ?? [])) {
        button.classList.toggle('active', button.getAttribute('data-panel') === id);
    }
}

function renderHeader(project: ProjectSlice | null): void {
    if (header === null) {
        return;
    }
    header.replaceChildren();
    const title = document.createElement('h1');
    title.textContent = project === null ? '创作平台' : `${project.name} · 创作平台`;
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = project === null ? '' : `项目 ${project.id} · ${project.root}`;
    header.append(title, meta);
}

function renderNav(): void {
    if (nav === null) {
        return;
    }
    nav.replaceChildren();
    for (const panel of registry.list()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = panel.title;
        button.setAttribute('data-panel', panel.id);
        button.className = panel.id === activeId ? 'active' : '';
        button.addEventListener('click', () => {
            void mountPanel(panel.id, false);
        });
        nav.append(button);
    }
}

async function boot(): Promise<void> {
    renderNav();
    try {
        const project = (await store.load('project')) as ProjectSlice;
        renderHeader(project);
    } catch (error) {
        renderHeader(null);
        notify(error instanceof Error ? `取不到项目登记：${error.message}` : '取不到项目登记', 'error');
    }
    await mountPanel(activeId, false);
    try {
        await feed.start();
    } catch (error) {
        notify(error instanceof Error ? `事件流未建立：${error.message}` : '事件流未建立', 'warn');
    }
}

window.addEventListener('beforeunload', () => {
    feed.stop();
});

window.addEventListener('hashchange', () => {
    const id = panelIdFromUrl();
    if (id !== null && id !== activeId) {
        void mountPanel(id, false);
    }
});

void boot();
