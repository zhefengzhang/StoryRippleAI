/** 顶栏＝旧平台那一排（真源 `tools/web/00-core.js:133-136 renderTabs()`＋`:150-165 renderTools()`，再叠 `tools/web/99b-layer.js:2529-2569` 的覆盖：会话控件挪进右栏、顶栏只留全局项＋`#ai-btn`）。
 *  使用时机：壳装配时建一个；`render()` 重画 `#tabs` 与 `#tools`；读数变了（当前章／未收口批注／同步时刻／右栏开合）只调对应 setter。
 *  限制：导航项全部来自面板注册表（加一屏＝注册表加一行·这里不写死标签）；`#tabs` 与 `#tools` 是骨架里现成的容器，本文件不造外壳。 */
import type { BookRowView } from '@contracts';
import type { PanelModule, PanelRegistry } from '@ui/common/panelSlot';
import { createBookPop } from '@ui/shell/bookPop';

const groupOrder: readonly { key: 'create' | 'facts' | 'affairs'; label: string; drop?: boolean }[] = [
    { key: 'create', label: '创作' },
    { key: 'facts', label: '创作事实', drop: true },
    { key: 'affairs', label: '事务' },
];

export interface TopBarDeps {
    registry: PanelRegistry;
    activeId(): string;
    pick(id: string): void;
    version(): string;
    /** 当前书名（旧顶栏品牌旁那一枚书胶囊·点开就是书库菜单）。 */
    bookLabel(): string;
    /** 书库菜单里的每一本（书目登记＋扫盘现算的章数）。 */
    bookRows(): readonly BookRowView[];
    /** 当前书 id（菜单里标「在写」的那一本）。 */
    bookCur(): string;
    /** 菜单里点非当前书那一行＝切书（旧 `switchBook()`）。 */
    switchBook(id: string): void;
    /** 菜单末尾那一行「新建作品」＝开旧那张 `.nbk-card` 卡片。 */
    newBook(): void;
    /** 菜单行尾那枚 🗑＝删书（二次确认后才会发）。 */
    removeBook(id: string): void;
    /** 当前章名（空＝还没定章）。 */
    chapterName(): string;
    /** 当前章的状态词（设计态／入档／已写／未落笔）。 */
    chapterStage(): string;
    /** 当前章的拍数。 */
    beats(): number;
    /** 全库未收口批注合计。 */
    openNotes(): number;
    liveText(): string;
    liveClick(): void;
    railOn(): boolean;
    toggleRail(): void;
    fsPercent(): string;
    zoomPercent(): string;
    stepFs(delta: number): void;
    stepZoom(delta: number): void;
    resetUi(): void;
}

export interface TopBar {
    render(): void;
    setLive(): void;
    setRailState(): void;
}

function tabButton(label: string, active: boolean, id?: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `tab${active ? ' on' : ''}`;
    button.setAttribute('role', 'tab');
    if (id !== undefined) {
        button.dataset.w = id;
    }
    button.textContent = label;
    return button;
}

function ctlButton(label: string, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'act';
    button.textContent = label;
    button.title = title;
    button.addEventListener('click', onClick);
    return button;
}

/** `#ai-btn`（旧 `99b-layer.js:2562-2567`）：图标＋未收口计数徽章。 */
function aiButton(deps: TopBarDeps): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'act ic';
    button.id = 'ai-btn';
    button.title = '右侧 AI 栏（批注与对话）·点一下开合';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
        'd',
        'M20.5 14a2.5 2.5 0 0 1-2.5 2.5H8.2l-4.4 3.4 1-3.4A2.5 2.5 0 0 1 2.5 14V6.5A2.5 2.5 0 0 1 5 4h13a2.5 2.5 0 0 1 2.5 2.5z'
    );
    svg.append(path);
    for (const cx of ['8.4', '11.9', '15.4']) {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('class', `ai-dot d${cx === '8.4' ? '1' : cx === '11.9' ? '2' : '3'}`);
        dot.setAttribute('cx', cx);
        dot.setAttribute('cy', '9.6');
        dot.setAttribute('r', '1.15');
        svg.append(dot);
    }
    const badge = document.createElement('i');
    badge.className = 'ai-b todo';
    badge.setAttribute('aria-hidden', 'true');
    button.append(svg, badge);
    button.addEventListener('click', () => {
        deps.toggleRail();
    });
    return button;
}

export function createTopBar(deps: TopBarDeps): TopBar {
    const tabsHost = document.getElementById('tabs');
    const toolsHost = document.getElementById('tools');
    const brandSub = document.getElementById('brandSub');
    let openPop: HTMLElement | null = null;
    let bookWired = false;
    /** 书胶囊点开的「书库」菜单（旧 `bookPop()`）：开合与切书都在这一处·菜单里不取数。 */
    const bookPop = createBookPop({
        rows: () => deps.bookRows(),
        cur: () => deps.bookCur(),
        switchTo: (id) => deps.switchBook(id),
        newBook: () => deps.newBook(),
        removeBook: (id) => deps.removeBook(id),
    });

    function closePop(): void {
        if (openPop !== null) {
            openPop.hidden = true;
            openPop = null;
        }
    }

    function dropGroup(label: string, panels: readonly PanelModule[], active: string): HTMLElement {
        const wrap = document.createElement('span');
        wrap.className = 'tgroup tgroup-drop';
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = `tab tdrop${active !== '' ? ' on' : ''}`;
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-controls', 'nav-pop');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.append(document.createTextNode(label));
        if (active !== '') {
            // 旧 `99b-layer.js:78-79`：分组里有当前屏时把那一屏的名字带在钮上（宽度与旧侧同一把尺）。
            const activePanel = panels.find((panel) => panel.id === active);
            if (activePanel !== undefined) {
                const cur = document.createElement('em');
                cur.textContent = `· ${activePanel.title}`;
                trigger.append(cur);
            }
        }
        const caret = document.createElement('i');
        caret.className = 'car';
        caret.setAttribute('aria-hidden', 'true');
        trigger.append(caret);
        const pop = document.createElement('div');
        pop.className = 'nav-pop';
        pop.hidden = true;
        pop.setAttribute('role', 'group');
        pop.setAttribute('aria-label', label);
        const inner = document.createElement('div');
        inner.className = 'nav-pop-in';
        for (const panel of panels) {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = `nav-i${panel.id === active ? ' on' : ''}`;
            const name = document.createElement('b');
            name.textContent = panel.title;
            item.append(name);
            if (panel.desc !== undefined && panel.desc !== '') {
                const hint = document.createElement('span');
                hint.textContent = panel.desc;
                item.append(hint);
            }
            item.addEventListener('click', () => {
                closePop();
                deps.pick(panel.id);
            });
            inner.append(item);
        }
        pop.append(inner);
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const show = pop.hidden;
            closePop();
            if (show) {
                pop.hidden = false;
                openPop = pop;
                trigger.classList.add('open');
            }
            trigger.setAttribute('aria-expanded', String(show));
        });
        wrap.append(trigger, pop);
        return wrap;
    }

    document.addEventListener('click', (event) => {
        const target = event.target;
        if (target instanceof Node && openPop !== null && !openPop.contains(target)) {
            closePop();
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closePop();
        }
    });

    function renderTabs(): void {
        if (tabsHost === null) {
            return;
        }
        const active = deps.activeId();
        tabsHost.replaceChildren();
        const panels = deps.registry.list().filter((panel) => panel.navHidden !== true);
        for (const group of groupOrder) {
            const mine = panels.filter((panel) => (panel.group ?? 'create') === group.key);
            if (mine.length === 0) {
                continue;
            }
            if (group.drop !== true) {
                const span = document.createElement('span');
                span.className = 'tgroup';
                for (const panel of mine) {
                    const button = tabButton(panel.title, panel.id === active, panel.id);
                    // 旧 `99b-layer.js:73`：工作台那一枚带 `new` 类（旧版把新台面标出来·样式给它一份字重）。
                    if (panel.id === 'desk') {
                        button.classList.add('new');
                    }
                    if (panel.desc !== undefined && panel.desc !== '') {
                        button.title = panel.desc;
                    }
                    button.addEventListener('click', () => {
                        deps.pick(panel.id);
                    });
                    span.append(button);
                }
                tabsHost.append(span);
                continue;
            }
            // 分组点开＝流式列表带说明（负责人 2026-11-20 定·旧 `99b-layer.js:58-59` 同一做法）。
            const hit = mine.some((panel) => panel.id === active);
            tabsHost.append(dropGroup(group.label, mine, hit ? active : ''));
        }
    }

    function renderTools(): void {
        if (toolsHost === null) {
            return;
        }
        toolsHost.replaceChildren();
        // 负责人 m11298：顶栏右上角不再显「第N章·已写／拍 N／待处理批注 N」三枚胶囊。
        // 章与拍的读数只留在底栏与右侧栏（需要时看那里），顶栏只留显示控件与事件胶囊。
        const fsCtl = document.createElement('span');
        fsCtl.className = 'uictl';
        fsCtl.setAttribute('role', 'group');
        fsCtl.setAttribute('aria-label', '字号');
        const fsLab = document.createElement('span');
        fsLab.className = 'lab';
        fsLab.textContent = '字号';
        const fsVal = document.createElement('b');
        fsVal.id = 'fsval';
        fsVal.textContent = deps.fsPercent();
        fsCtl.append(
            fsLab,
            ctlButton('A−', '字号变小（Alt+[）', () => {
                deps.stepFs(-1);
                fsVal.textContent = deps.fsPercent();
            }),
            fsVal,
            ctlButton('A＋', '字号变大（Alt+]）', () => {
                deps.stepFs(1);
                fsVal.textContent = deps.fsPercent();
            })
        );
        const zoomCtl = document.createElement('span');
        zoomCtl.className = 'uictl';
        zoomCtl.setAttribute('role', 'group');
        zoomCtl.setAttribute('aria-label', '页面缩放');
        const zoomLab = document.createElement('span');
        zoomLab.className = 'lab';
        zoomLab.textContent = '缩放';
        const zoomVal = document.createElement('b');
        zoomVal.id = 'zval';
        zoomVal.textContent = deps.zoomPercent();
        zoomCtl.append(
            zoomLab,
            ctlButton('−', '缩小页面（Alt+-）', () => {
                deps.stepZoom(-1);
                zoomVal.textContent = deps.zoomPercent();
            }),
            zoomVal,
            ctlButton('＋', '放大页面（Alt+=）', () => {
                deps.stepZoom(1);
                zoomVal.textContent = deps.zoomPercent();
            }),
            ctlButton('复位', '字号与缩放回 100%（Alt+0）', () => {
                deps.resetUi();
                fsVal.textContent = deps.fsPercent();
                zoomVal.textContent = deps.zoomPercent();
            })
        );
        const live = document.createElement('span');
        live.className = 'pill live';
        live.id = 'livepill';
        live.title = '服务端扫盘认外部改动·页面接事件流（只拉变了哪些切片）·点一下立即重取（R）';
        live.append(document.createTextNode('已同步 '));
        const ago = document.createElement('b');
        ago.id = 'liveago';
        ago.textContent = deps.liveText();
        live.append(ago);
        live.addEventListener('click', () => {
            deps.liveClick();
        });
        const ai = aiButton(deps);
        // 显示钮（旧 `99b-layer.js:2544-2550`）：点一下才把顶栏那两组字号／缩放控件显出来（`#tools.showctl`）。
        const ctl = document.createElement('button');
        ctl.type = 'button';
        ctl.className = 'act aab';
        ctl.id = 'ctlbtn';
        ctl.textContent = 'Aa';
        ctl.title = '显示：字号与页面缩放';
        ctl.addEventListener('click', () => {
            toolsHost.classList.toggle('showctl');
            ctl.classList.toggle('on');
        });
        toolsHost.append(fsCtl, zoomCtl, live, ai, ctl);
        setRailState();
    }

    function setLive(): void {
        const ago = document.getElementById('liveago');
        if (ago !== null) {
            ago.textContent = deps.liveText();
        }
    }

    function setRailState(): void {
        const ai = document.getElementById('ai-btn');
        if (ai === null) {
            return;
        }
        ai.classList.toggle('on', deps.railOn());
        ai.setAttribute('aria-pressed', String(deps.railOn()));
        const open = deps.openNotes();
        const badge = ai.querySelector<HTMLElement>('.ai-b.todo');
        if (badge !== null) {
            badge.textContent = open > 99 ? '99+' : String(open);
        }
        ai.classList.toggle('st-todo', open > 0);
    }

    function render(): void {
        if (brandSub !== null) {
            brandSub.textContent = 'novel-creator · studio v1';
        }
        const book = document.getElementById('bkbtn');
        if (book !== null) {
            // 旧 `paintBookBtn()`：首字一枚小方块＋书名＋下拉小角（`legacy-2.css:83`）。
            const title = deps.bookLabel() === '' ? '…' : deps.bookLabel();
            const ic = document.createElement('span');
            ic.className = 'bkic';
            ic.setAttribute('aria-hidden', 'true');
            ic.textContent = title.slice(0, 1);
            const name = document.createElement('b');
            name.textContent = title;
            const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            caret.setAttribute('class', 'bkar');
            caret.setAttribute('viewBox', '0 0 16 16');
            caret.setAttribute('aria-hidden', 'true');
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M4.6 6.4 8 9.8l3.4-3.4');
            caret.append(path);
            book.replaceChildren(ic, name, caret);
            if (!bookWired) {
                bookWired = true;
                // 旧平台那一排入口里没有「书目」标签·建书与书目清单从这一枚书胶囊进（旧 `ensureBookBtn()` `:2615`：点开就是书库菜单）。
                book.title = '书库：切换书 / 新建书';
                book.addEventListener('click', (event) => {
                    event.stopPropagation();
                    bookPop.toggle(book);
                });
            }
        }
        renderTabs();
        renderTools();
    }

    return { render, setLive, setRailState };
}
