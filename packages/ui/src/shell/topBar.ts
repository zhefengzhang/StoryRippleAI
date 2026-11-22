/** 顶栏＝品牌＋当前书＋三组导航（创作／创作事实▾／事务）＋「已同步」胶囊＋显示 Aa。
 *  使用时机：壳装配时建一个；屏与章变了调 `render()`，事件流到了调 `setLive()`。
 *  口径：导航项由面板注册表生成（加一屏只改注册表·中心文件不随功能增长·§十七 1）；
 *        「创作事实」这一组点开＝向下展开的流式列表（带一句说明·旧平台同一模式）。 */
import type { PanelGroup, PanelModule, PanelRegistry } from '@ui/common/panelSlot';

export interface TopBarDeps {
    readonly host: HTMLElement;
    readonly registry: PanelRegistry;
    /** 当前屏（渲染时取一次·决定哪一枚高亮）。 */
    activeId(): string;
    pick(panelId: string): void;
    version(): string;
    /** 当前书名（没读到＝空串）。 */
    bookLabel(): string;
    /** 「已同步」读数与点击（点了立即重取当前屏）。 */
    liveText(): string;
    liveClick(): void;
    /** 显示档位控件（Aa 弹层里的三档）。 */
    displayLabel(): string;
    displayStep(which: 'fs' | 'zoom' | 'syn', delta: number): void;
    displayReset(): void;
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
}

export interface TopBar {
    render(): void;
    /** 事件流或写回后刷新那一枚胶囊。 */
    setLive(): void;
}

const groupOrder: readonly { key: PanelGroup; label: string; drop: boolean }[] = [
    { key: 'create', label: '创作', drop: false },
    { key: 'facts', label: '创作事实', drop: true },
    { key: 'affairs', label: '事务', drop: false },
];

function tabButton(panel: PanelModule, active: boolean, pick: (id: string) => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `tab${active ? ' on' : ''}`;
    button.dataset.panel = panel.id;
    button.setAttribute('role', 'tab');
    button.textContent = panel.title;
    button.addEventListener('click', () => {
        pick(panel.id);
    });
    return button;
}

export function createTopBar(deps: TopBarDeps): TopBar {
    let openGroup: HTMLElement | null = null;

    function closePop(): void {
        if (openGroup !== null) {
            openGroup.hidden = true;
            openGroup = null;
        }
    }

    function dropGroup(label: string, panels: readonly PanelModule[], active: string): HTMLElement {
        const wrap = document.createElement('span');
        wrap.className = 'tgroup tgroup-drop';
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = `tab tdrop${active !== '' ? ' on' : ''}`;
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.append(document.createTextNode(label));
        if (active !== '') {
            const cur = document.createElement('em');
            cur.textContent = `· ${panels.find((panel) => panel.id === active)?.title ?? ''}`;
            trigger.append(cur);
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
            pop.append(item);
        }
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const show = pop.hidden;
            closePop();
            if (show) {
                pop.hidden = false;
                openGroup = pop;
            }
        });
        wrap.append(trigger, pop);
        return wrap;
    }

    document.addEventListener('click', (event) => {
        const target = event.target;
        if (target instanceof Node && openGroup !== null && !openGroup.contains(target)) {
            closePop();
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closePop();
        }
    });

    function render(): void {
        const active = deps.activeId();
        deps.host.replaceChildren();

        const brand = document.createElement('div');
        brand.className = 'brand';
        const mark = document.createElement('div');
        mark.className = 'mark';
        mark.textContent = '仙';
        const words = document.createElement('div');
        const name = document.createElement('b');
        name.textContent = '小说创作平台';
        const sub = document.createElement('span');
        sub.textContent = `novel-platform · v${deps.version()}`;
        words.append(name, sub);
        brand.append(mark, words);

        const book = document.createElement('span');
        book.className = 'pill bookpill';
        book.textContent = deps.bookLabel() === '' ? '未读到书目' : deps.bookLabel();
        book.title = '当前书（切书待 P6：句柄按书目登记里的当前目录解析）';

        const tabs = document.createElement('nav');
        tabs.className = 'tabs';
        tabs.setAttribute('role', 'tablist');
        const panels = deps.registry.list().filter((panel) => panel.navHidden !== true);
        for (const group of groupOrder) {
            const mine = panels.filter((panel) => (panel.group ?? 'create') === group.key);
            if (mine.length === 0) {
                continue;
            }
            if (!group.drop) {
                const span = document.createElement('span');
                span.className = 'tgroup';
                for (const panel of mine) {
                    span.append(tabButton(panel, panel.id === active, (id) => deps.pick(id)));
                }
                tabs.append(span);
                continue;
            }
            tabs.append(dropGroup(group.label, mine, mine.some((p) => p.id === active) ? active : ''));
        }

        const tools = document.createElement('div');
        tools.className = 'tools';
        const live = document.createElement('button');
        live.type = 'button';
        live.className = 'pill live';
        live.title = '服务端扫登记目录·页面接变更流（只拉变了哪些切片）·点一下立即重取当前屏（R）';
        const liveWords = document.createElement('span');
        liveWords.textContent = '已同步';
        const liveAgo = document.createElement('b');
        liveAgo.className = 'live-ago';
        liveAgo.textContent = deps.liveText();
        live.append(liveWords, liveAgo);
        live.addEventListener('click', () => {
            deps.liveClick();
        });

        const show = document.createElement('button');
        show.type = 'button';
        show.className = 'act aab';
        show.textContent = 'Aa';
        show.title = '显示：字号·页面缩放·梗概字号';
        const pop = document.createElement('div');
        pop.className = 'disp-pop';
        pop.hidden = true;
        const label = document.createElement('div');
        label.className = 'disp-label';
        label.textContent = deps.displayLabel();
        pop.append(label);
        for (const row of [
            { which: 'fs' as const, name: '字号', keys: 'Alt+[ ]' },
            { which: 'zoom' as const, name: '页面缩放', keys: 'Alt+-=' },
            { which: 'syn' as const, name: '梗概字号', keys: '面板里 A−/A＋' },
        ]) {
            const line = document.createElement('div');
            line.className = 'disp-row';
            const nm = document.createElement('span');
            nm.textContent = row.name;
            const minus = document.createElement('button');
            minus.type = 'button';
            minus.className = 'act';
            minus.textContent = '−';
            minus.addEventListener('click', () => {
                deps.displayStep(row.which, -1);
                label.textContent = deps.displayLabel();
            });
            const plus = document.createElement('button');
            plus.type = 'button';
            plus.className = 'act';
            plus.textContent = '＋';
            plus.addEventListener('click', () => {
                deps.displayStep(row.which, 1);
                label.textContent = deps.displayLabel();
            });
            const keys = document.createElement('kbd');
            keys.textContent = row.keys;
            line.append(nm, minus, plus, keys);
            pop.append(line);
        }
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'act';
        reset.textContent = '回 100%';
        reset.addEventListener('click', () => {
            deps.displayReset();
            label.textContent = deps.displayLabel();
            deps.notify('字号与缩放回 100%', 'info');
        });
        pop.append(reset);
        show.addEventListener('click', (event) => {
            event.stopPropagation();
            const showIt = pop.hidden;
            closePop();
            pop.hidden = !showIt;
            if (showIt) {
                openGroup = pop;
            }
        });
        tools.append(live, show, pop);

        deps.host.append(brand, book, tabs, tools);
    }

    return {
        render,
        setLive: () => {
            for (const ago of Array.from(deps.host.querySelectorAll<HTMLElement>('.live-ago'))) {
                ago.textContent = deps.liveText();
            }
        },
    };
}
