/** 自检面板＝平台自身的现场读数台：项目登记、进程读数、切片→端点对照、事件流状态（§十七 5 的证据入口）。
 *  使用时机：M2 壳的第一屏（也是验收「契约→服务端→页面」整条链是否通的可见证据）。
 *  限制：只呈读数不作结论（内存是否够用由负责人判·§0.2）；对照表由服务端从契约表派生，这里不手写。 */
import type { ContractTableSlice, HealthSlice, ProjectSlice, SliceRoutesSlice } from '@contracts';
import { requestApi } from '@ui/common/requestApi';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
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
    // 有界缓存与扫盘 watcher 的读数直接上屏（§十七 5「有预算就有闸门」·负责人在页面上就能看见）。
    block.append(
        fieldRow(
            '静态件 gzip 缓存',
            `${health.staticGzip.entries}/${health.staticGzip.maxEntries} 份 · 命中 ${health.staticGzip.hits} · 未中 ${health.staticGzip.misses} · 淘汰 ${health.staticGzip.evictions}`
        )
    );
    block.append(
        fieldRow(
            '数据件解析缓存',
            `${health.dataCache.entries} 件 · 计费 ${(health.dataCache.bytes / 1024 / 1024).toFixed(1)} MB · 命中 ${health.dataCache.hits} · 未中 ${health.dataCache.misses} · 淘汰 ${health.dataCache.evictions}`
        )
    );
    block.append(
        fieldRow(
            '扫盘 watcher（判 8）',
            `登记目录 ${health.watcher.dirs} 个 · 已结算路径 ${health.watcher.settled} 条 · 外部改动 ${health.watcher.external} 笔 · 自写吞掉 ${health.watcher.self} 笔 · 登记外忽略 ${health.watcher.ignored} 笔`
        )
    );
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

/** 全链路契约表（路由·守卫·写哪些件·刷哪些片·处理器在不在盘上·用例）——调用链可读的唯一界面。 */
function renderContractTable(host: HTMLElement, table: ContractTableSlice): void {
    const block = el('section', 'block block-wide');
    block.append(el('h3', null, `端点契约表（${table.rows.length} 条·由契约层原样外呈·处理器列 ✓＝盘上存在）`));
    const grid = el('div', 'table-scroll');
    const tableNode = el('table', 'grid table-contract');
    const head = el('tr');
    head.append(
        el('th', null, '端点'),
        el('th', null, '守卫'),
        el('th', null, '写哪些数据件'),
        el('th', null, '刷哪些切片'),
        el('th', null, '处理器'),
        el('th', null, '用例'),
        el('th', null, '这一条干什么')
    );
    tableNode.append(head);
    const guardLabels: Record<string, string> = {
        none: '无',
        pageOrigin: '只页面同源',
        rev: '同源＋实体指纹（409）',
        ownerSign: '署负责人须页面同源（会话可署自己角色名）',
    };
    for (const row of table.rows) {
        const tr = el('tr');
        const handlerCell = el('td', 'cell-mono');
        handlerCell.append(
            el('span', row.handlerExists ? 'cell-ok' : 'cell-warn', row.handlerExists ? '✓ ' : '✗ '),
            el('span', null, row.handler.replaceAll('/', '/\u200b'))
        );
        handlerCell.title = row.handlerExists
            ? `处理器在盘上：${row.handler}`
            : `契约登记了处理器但盘上没有这个文件：${row.handler}（ci:arch 同一核对项）`;
        const writesCell = el('td', null, row.writes.length === 0 ? '—' : row.writes.join('、'));
        if (row.writes.length > 0) {
            writesCell.classList.add('cell-warn');
        }
        const noteCell = el('td', 'cell-note cell-wrap', row.note || '—');
        noteCell.title = row.note;
        tr.append(
            el('td', 'cell-mono', row.key),
            el('td', null, guardLabels[row.guard] ?? row.guard),
            writesCell,
            el('td', 'cell-note', row.slices.length === 0 ? '—' : row.slices.join('、')),
            handlerCell,
            el('td', 'cell-mono', row.usecase),
            noteCell
        );
        tableNode.append(tr);
    }
    grid.append(tableNode);
    block.append(grid);
    host.append(block);
}

/** 数据件登记（`项目.json` 的 20 行原样外呈）：路径不写死在代码里这一条的可见证据。 */
function renderDataFiles(host: HTMLElement, project: ProjectSlice): void {
    const block = el('section', 'block block-wide');
    block.append(el('h3', null, `数据件登记（${project.dataFiles.length} 行·读自项目根的 项目.json）`));
    const grid = el('div', 'table-scroll');
    const tableNode = el('table', 'grid table-files');
    const head = el('tr');
    head.append(
        el('th', null, '种类'),
        el('th', null, '目录'),
        el('th', null, '文件'),
        el('th', null, '载体'),
        el('th', null, '角色'),
        el('th', null, '写入方'),
        el('th', null, '写回口')
    );
    tableNode.append(head);
    for (const row of project.dataFiles) {
        const tr = el('tr');
        tr.append(
            el('td', 'cell-mono', row.kind),
            el('td', 'cell-mono', row.dir),
            el('td', 'cell-mono', row.file),
            el('td', null, row.carrier),
            el('td', null, row.role),
            el('td', null, row.owner),
            el('td', 'cell-mono', row.writeApi ?? '—')
        );
        tableNode.append(tr);
    }
    grid.append(tableNode);
    block.append(grid);
    host.append(block);
}

const selfCheckPanel: PanelModule = {
    id: 'self-check',
    title: '自检',
    slices: ['project'],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-self-check');
        const grid = el('div', 'check-grid');
        const wide = el('div', 'check-wide-column');
        // 取数期间的屏内占位与失败条（与其余屏同一口径）：不给占位时这一屏在慢一点时就是一片空白·看起来像坏了。
        const placeholder = el(
            'div',
            'panel-empty',
            '取自检读数中…（项目登记·进程读数·切片对照·契约表·数据件登记·每一项都要跑一趟服务端）'
        );
        const failure = createFetchFailure('自检读数取不回来', () => void refresh());
        wrap.append(failure.node, placeholder, grid, wide);
        host.append(wrap);
        const refresh = async () => {
            try {
                const [projectRaw, health, routes, contract] = await Promise.race([
                    Promise.all([
                        ctx.store.load('project'),
                        requestApi('GET /api/health'),
                        requestApi('GET /api/slices'),
                        requestApi('GET /api/contract'),
                    ]),
                    timeoutAfter(9000, '取自检读数'),
                ]);
                const project = projectRaw as ProjectSlice;
                grid.replaceChildren();
                renderProject(grid, project);
                renderHealth(grid, health);
                renderSliceRoutes(grid, routes);
                wide.replaceChildren();
                renderContractTable(wide, contract);
                renderDataFiles(wide, project);
                placeholder.hidden = true;
                failure.clear();
                const missing = contract.rows.filter((row) => !row.handlerExists).length;
                const stats = ctx.store.stats();
                ctx.notify(
                    `切片缓存 ${stats.entries}/${stats.max} · 事件序号 ${ctx.feed.lastSeq} · 契约 ${contract.rows.length} 条（处理器缺 ${missing} 条） · 数据件登记 ${project.dataFiles.length} 行`
                );
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                failure.show(message);
                ctx.notify(message, 'error');
            }
        };
        const unsubscribeProject = ctx.store.subscribe('project', () => {
            void refresh();
        });
        // 每个订阅都要存注销函数（C-01·`panelSlot` 头注与 §十七 5）：丢掉返回值＝每进一次屏泄漏一条监听，
        // 切走之后这些回调还会往已脱离文档的 DOM 里刷、还会弹状态条。
        const unsubscribeCheck = ctx.store.subscribe('check', () => {
            void refresh();
        });
        void refresh();
        selfCheckPanel.unmount = () => {
            unsubscribeProject();
            unsubscribeCheck();
        };
    },
};

export function createSelfCheckPanel(): PanelModule {
    return selfCheckPanel;
}
