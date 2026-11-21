/** 自检面板＝平台自身的现场读数台：项目登记、进程读数、切片→端点对照、事件流状态（§十七 5 的证据入口）。
 *  使用时机：M2 壳的第一屏（也是验收「契约→服务端→页面」整条链是否通的可见证据）。
 *  限制：只呈读数不作结论（内存是否够用由负责人判·§0.2）；对照表由服务端从契约表派生，这里不手写。 */
import type { HealthSlice, ProjectSlice, SliceRoutesSlice } from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

function el(tag: string, className?: string | null, text?: string | null): HTMLElement {
    const node = document.createElement(tag);
    if (typeof className === 'string') {
        node.className = className;
    }
    if (typeof text === 'string') {
        node.textContent = text;
    }
    return node;
}

function fieldRow(label: string, value: string): HTMLElement {
    const row = el('div', 'kv');
    row.append(el('span', 'k', label), el('span', 'v', value));
    return row;
}

function renderProject(host: HTMLElement, project: ProjectSlice): void {
    const block = el('section', 'block');
    block.append(el('h3', null, '项目登记'));
    block.append(fieldRow('身份', `${project.name}（${project.id}）`));
    block.append(fieldRow('根目录', project.root));
    block.append(fieldRow('登记件', `项目.json · schemaVersion ${project.schemaVersion}`));
    block.append(fieldRow('事件与留痕', project.events));
    block.append(fieldRow('备份目录', project.backup));
    block.append(fieldRow('数据件登记', `${project.dataFiles.length} 行`));
    host.append(block);
}

function renderHealth(host: HTMLElement, health: HealthSlice): void {
    const block = el('section', 'block');
    block.append(el('h3', null, '进程读数（只呈读数）'));
    block.append(fieldRow('平台版本', health.version));
    block.append(fieldRow('Node', health.node));
    block.append(fieldRow('运行时长', `${Math.round(health.uptimeMs / 1000)} 秒`));
    block.append(fieldRow('常驻内存 RSS', `${(health.rssBytes / 1024 / 1024).toFixed(1)} MB`));
    host.append(block);
}

function renderSliceRoutes(host: HTMLElement, routes: SliceRoutesSlice): void {
    const block = el('section', 'block');
    block.append(el('h3', null, '切片 → 取数端点（由契约表派生）'));
    const table = el('table', 'grid');
    const head = el('tr', null, null);
    head.append(el('th', null, '切片'), el('th', null, '方法'), el('th', null, '端点'));
    table.append(head);
    for (const row of routes.slices) {
        const tr = el('tr', null, null);
        tr.append(el('td', null, row.slice), el('td', null, row.method), el('td', null, row.route));
        table.append(tr);
    }
    block.append(table);
    host.append(block);
}

const selfCheckPanel: PanelModule = {
    id: 'self-check',
    title: '自检',
    slices: ['project'],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-self-check');
        host.append(wrap);
        const refresh = async () => {
            try {
                const project = (await ctx.store.load('project')) as ProjectSlice;
                const health = await requestApi('GET /api/health');
                const routes = await requestApi('GET /api/slices');
                wrap.replaceChildren();
                renderProject(wrap, project);
                renderHealth(wrap, health);
                renderSliceRoutes(wrap, routes);
                const stats = ctx.store.stats();
                ctx.notify(
                    `切片缓存 ${stats.entries}/${stats.max} · 事件序号 ${ctx.feed.lastSeq} · 对照 ${routes.slices.length} 行`
                );
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        };
        const unsubscribe = ctx.store.subscribe('project', () => {
            void refresh();
        });
        void refresh();
        ctx.store.subscribe('check', () => {
            void refresh();
        });
        selfCheckPanel.unmount = () => {
            unsubscribe();
        };
    },
};

export function createSelfCheckPanel(): PanelModule {
    return selfCheckPanel;
}
