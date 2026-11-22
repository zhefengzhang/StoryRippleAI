/** 状态面板＝本章状态件的读数台（断点令牌、未闭合事项、审查与验收、机械核对、经验与告警）。
 *  使用时机：导航选到「状态」时挂载；这一屏只读（状态件由创作侧落档·平台只在 `alerts` 上写，本期不开写回口）。
 *  限制：只呈读数不作结论（验收判定与审查结论归负责人·§0.2）；汇总数字一律引用状态件 `token`（§0.8），
 *        这里不再算第二遍；`mechCheck` 由投影层摊成「名字＋值」的行，界面不猜形状。 */
import type { StateSlice } from '@contracts';
import { createChapterPicker } from '@ui/common/chapterPicker';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

function block(title: string, hint?: string): HTMLElement {
    const node = el('section', 'block');
    const heading = el('h3', null, title);
    if (hint !== undefined) {
        heading.title = hint;
    }
    node.append(heading);
    return node;
}

function kvRow(label: string, value: string): HTMLElement {
    const row = el('div', 'kv');
    row.append(el('span', 'k', label), el('span', 'v', value));
    return row;
}

function lineList(items: readonly string[], emptyText: string): HTMLElement {
    if (items.length === 0) {
        return el('div', 'cell-note', emptyText);
    }
    const list = el('ul', 'state-lines');
    for (const item of items) {
        list.append(el('li', null, item));
    }
    return list;
}

/** 未闭合事项：状态标记就是这条的账（☑ 已结／☐ 未结），不再另造一套状态色。 */
function openItems(items: StateSlice['openItems']): HTMLElement {
    if (items.length === 0) {
        return el('div', 'cell-ok', '没有未闭合事项');
    }
    const wrap = el('div');
    for (const item of items) {
        const row = el('div', 'state-item');
        const settled = item.status.includes('☑') || item.status.includes('☒');
        row.append(
            el('span', settled ? 'cell-ok' : 'cell-warn', item.status || '☐'),
            el('span', 'state-item-text', item.item),
            el('span', 'state-item-where', item.where || '落点未标')
        );
        wrap.append(row);
    }
    return wrap;
}

function alerts(list: StateSlice['alerts']): HTMLElement {
    if (list.length === 0) {
        return el('div', 'cell-ok', '平台没有告警');
    }
    const wrap = el('div');
    for (const alert of list) {
        const row = el('div', 'state-item');
        row.append(
            el('span', alert.level === 'error' ? 'cell-warn' : 'cell-note', alert.level === 'error' ? '严重' : '提醒'),
            el('span', 'state-item-text', alert.msg),
            el('span', 'state-item-where', `${alert.kind || '未分类'} · ${alert.at || '时刻未标'}`)
        );
        wrap.append(row);
    }
    return wrap;
}

function render(host: HTMLElement, slice: StateSlice): void {
    const grid = el('div', 'state-grid');

    const tokenBlock = block('断点令牌（汇总数字的唯一落点·§0.8）', '状态件 `token`：别处一律引用这一处，不写第二份');
    tokenBlock.append(
        kvRow('窗口', slice.token.window || '未标'),
        kvRow('拍数', slice.token.beats === undefined ? '未标' : String(slice.token.beats)),
        kvRow('已交付拍', slice.token.delivered === undefined ? '未标' : String(slice.token.delivered)),
        kvRow('段数', slice.token.paras === undefined ? '未标' : String(slice.token.paras)),
        kvRow('字数', slice.token.chars === undefined ? '未标' : String(slice.token.chars)),
        kvRow('令牌更新', slice.token.updatedAt || '未标')
    );
    grid.append(tokenBlock);

    const openBlock = block(`未闭合事项（${slice.openItems.length} 条）`);
    openBlock.append(openItems(slice.openItems));
    grid.append(openBlock);

    const reviewBlock = block(
        `审查与验收（${slice.review.length} 行）`,
        '状态件 `review`：轮次与结论＝负责人的审查与验收记录'
    );
    reviewBlock.append(lineList(slice.review, '这一章还没有审查结论行'));
    grid.append(reviewBlock);

    const weakBlock = block(`已知短板（${slice.weakSpots.length} 条）`, '状态件 `weakSpots`：下一章写之前的回顾输入');
    weakBlock.append(lineList(slice.weakSpots, '没有登记的短板'));
    grid.append(weakBlock);

    const mechBlock = block(
        `机械核对值（${slice.mechCheck.length} 项）`,
        '状态件 `mechCheck`：写后机械核对值·只作参照不作判定'
    );
    if (slice.mechCheck.length === 0) {
        mechBlock.append(el('div', 'cell-note', '没有机械核对值'));
    } else {
        const shortRows = slice.mechCheck.filter((row) => row.value.length <= 160);
        if (shortRows.length > 0) {
            const table = el('table', 'grid table-mech');
            const head = el('tr');
            head.append(el('th', null, '项'), el('th', null, '值'));
            table.append(head);
            for (const row of shortRows) {
                const tr = el('tr');
                tr.append(el('td', 'cell-mono', row.name), el('td', null, row.value));
                table.append(tr);
            }
            mechBlock.append(table);
        }
        // 长文本（整段检测记录）不进表——表里塞一段长文会把整张卡顶变形，另起一块呈。
        for (const row of slice.mechCheck) {
            if (row.value.length > 160) {
                const note = el('div', 'state-note');
                note.append(el('span', 'state-note-name cell-mono', row.name), el('div', null, row.value));
                mechBlock.append(note);
            }
        }
    }
    grid.append(mechBlock);

    const lessonBlock = block(`作者侧定值与本章经验（${slice.authorFixed.length} ＋ ${slice.lessons.length} 条）`);
    lessonBlock.append(lineList([...slice.authorFixed, ...slice.lessons], '没有登记'));
    grid.append(lessonBlock);

    const alertBlock = block(`平台告警（${slice.alerts.length} 条）`, '状态件 `alerts`：平台体检结果·只呈读数');
    alertBlock.append(alerts(slice.alerts));
    grid.append(alertBlock);

    host.append(grid);
}

const statePanel: PanelModule = {
    id: 'state',
    title: '状态',
    /** 这一屏不预取切片（章级数据要带章号·由面板自己按当前章取），只订阅 `state` 的改动事件。 */
    slices: [],

    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-state');
        const bar = el('div', 'panel-bar');
        const picker = createChapterPicker('state', ctx.chapter);
        const summary = el('span', 'panel-summary');
        const failure = createFetchFailure('取不到这一章的状态件', () => void loadState());
        bar.append(el('span', 'bar-label', '章'), picker.node, failure.node, summary);
        const body = el('div', 'panel-body');
        wrap.append(bar, body);
        host.append(wrap);

        let chapter: string = '';
        const loadState = async (): Promise<void> => {
            if (chapter === '') {
                return;
            }
            try {
                const slice = await Promise.race([
                    requestApi('GET /api/state', { chapter }),
                    timeoutAfter(8000, '取状态超时'),
                ]);
                failure.clear();
                const statusLine = slice.statusLine || '状态行未写';
                summary.textContent = `${slice.chapter} · ${statusLine.length > 80 ? `${statusLine.slice(0, 80)}…` : statusLine} · 件更新 ${slice.updatedAt || '未标'} · 指纹 ${slice.rev}`;
                summary.title = `${statusLine}\n件更新 ${slice.updatedAt || '未标'} · 指纹 ${slice.rev}`;
                body.replaceChildren();
                render(body, slice);
            } catch (error) {
                failure.show(error instanceof Error ? error.message : String(error));
            }
        };

        picker.onChange((next) => {
            chapter = next;
            void loadState();
        });

        void (async () => {
            try {
                chapter = await picker.load((reason) => {
                    summary.textContent = reason;
                });
                await loadState();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();

        const unsubscribe = ctx.store.subscribe('state', () => {
            void loadState();
        });
        statePanel.unmount = () => {
            unsubscribe();
        };
    },
};

export function createStatePanel(): PanelModule {
    return statePanel;
}
