/** 流程面板＝旧平台「创作流程」那一窗（九步 × 事务行·DOM 照旧 `40-flow-notes.js drawFlow()`/`flowTaskRow()`）。
 *  使用时机：导航选到「创作流程」时挂载；章跟着壳里的当前章走——旧平台这一屏没有自己的选章控件（十项⑥ m11298）。
 *  口径：九步一次全摆（旧版没有步切换·`.flowcols` 里九个 `.fcol`·每列 `h4` 带 `em` 事务数）；
 *        事务行＝`.trow[data-tid]` > `.tk`(标题＋`em` 证据原样) ＋ `button.stbtn.<状态>`（证据按旧页面原样呈·不折 JSON）；
 *        底部 `.keys` 三格＝落档八件事／断点令牌／按状态分的欠账（旧 `:10` 与 `:17`）；
 *        状态标签与轮转序照旧 `00-core.js:29 STEP_STATE`（文案不一致会直接进像素差·`na` 不参与轮转）；
 *        写回带 `rev`＝这一行当前的实体指纹（服务端比现值·不符＝409 并把现值回给页面·不默吞别处改动）。
 *  限制：改证据旧页面没有入口，这里按 E 键才开那一格（默认态不出这块·不影响像素对照）。 */
import type { FlowSlice, FlowState, FlowTaskView } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

/** 状态标签照旧页面的**生效口径**：基础常量 `00-core.js:29` 写的是 `? 待判`，但 `99b-layer.js:31` 把 `unknown` 改贴成 `☐ 待验收`
 *  （负责人 2026-11-18 定：「待判」统一叫「待验收」）·旧页面跑出来就这一套·文案不一致会直接进像素差。 */
const stateLabels: Record<FlowState, string> = {
    done: '☑ 已做',
    partial: '◇ 部分',
    todo: '☐ 未做',
    unknown: '☐ 待验收',
    na: '— 不适用',
};

/** 轮转序与旧页面一致（`40-flow-notes.js:20`·`na` 不参与）。 */
const cycleOrder: readonly FlowState[] = ['todo', 'partial', 'done', 'unknown'];

function nextState(current: FlowState): FlowState {
    if (current === 'na') {
        return 'na';
    }
    const index = cycleOrder.indexOf(current);
    return index < 0 ? 'todo' : cycleOrder[(index + 1) % cycleOrder.length]!;
}

function circ(index: number): string {
    return '①②③④⑤⑥⑦⑧⑨'[index - 1] ?? String(index);
}

/** 就地改证据：写回走同一条 `POST /api/flowstep`（状态原样带过去·只换 evidence·清空＝去掉这一条的证据）。 */
function openEvidenceEditor(
    row: HTMLElement,
    task: FlowTaskView,
    onEvidence: (task: FlowTaskView, text: string) => Promise<boolean>
): void {
    if (row.querySelector('.flow-edit') !== null) {
        return;
    }
    const box = el('div', 'flow-edit');
    const area = document.createElement('textarea');
    area.className = 'flow-edit-area';
    area.value = task.evidence;
    area.placeholder = '证据（写回流程件的 evidence·清空＝去掉这一条的证据）';
    area.setAttribute('aria-label', `事务 ${task.tid} 的证据`);
    const save = el('button', 'act-btn act-pri', '存进流程件');
    save.setAttribute('type', 'button');
    const cancel = el('button', 'act-btn', '取消');
    cancel.setAttribute('type', 'button');
    cancel.addEventListener('click', () => box.remove());
    save.addEventListener('click', () => {
        void onEvidence(task, area.value).then((ok) => {
            if (ok) {
                box.remove();
            }
        });
    });
    box.append(area, save, cancel);
    row.append(box);
    area.focus();
}

/** 一条事务行＝旧 `flowTaskRow()`（旧页面只摆标题＋证据＋状态钮·行可聚焦是为了键盘操作）。 */
function flowTaskRow(
    task: FlowTaskView,
    onFlip: (task: FlowTaskView, next: FlowState) => void,
    onEvidence: (task: FlowTaskView) => void
): HTMLElement {
    const row = el('div', 'trow');
    row.tabIndex = 0;
    row.dataset.tid = task.tid;
    const key = el('span', 'tk');
    key.append(task.title || task.tid);
    key.append(el('em', null, task.evidence || '（无 evidence）'));
    const button = el('button', `stbtn ${task.state}`, stateLabels[task.state]);
    button.setAttribute('type', 'button');
    button.dataset.tid = task.tid;
    button.title = `点一下翻到「${stateLabels[nextState(task.state)]}」·这一行当前指纹 ${task.h}·焦点在行上时 Space 同这一钮·E 改证据`;
    button.addEventListener('click', (event) => {
        event.stopPropagation();
        onFlip(task, nextState(task.state));
    });
    row.append(key, button);
    row.addEventListener('keydown', (event) => {
        if (event.code === 'Space') {
            event.preventDefault();
            onFlip(task, nextState(task.state));
        } else if (event.code === 'KeyE') {
            event.preventDefault();
            onEvidence(task);
        }
    });
    return row;
}

/** 九列一次摆完（旧 `drawFlow()` 的 `.flowcols`）。 */
function renderFlowCols(
    host: HTMLElement,
    slice: FlowSlice,
    onFlip: (task: FlowTaskView, next: FlowState) => void,
    onEvidence: (task: FlowTaskView) => void
): void {
    for (const step of slice.steps) {
        const col = el('div', 'fcol');
        const head = el('h4');
        head.append(`${circ(step.id)} ${step.name}`);
        head.append(el('em', null, `${step.tasks.length} 项`));
        col.append(head);
        for (const task of step.tasks) {
            col.append(flowTaskRow(task, onFlip, onEvidence));
        }
        host.append(col);
    }
}

/** 底部那行读数＝旧 `drawFlow()` 的 `.keys`（落档八件事·断点令牌·令牌不符·按状态分的欠账）。 */
function renderKeys(host: HTMLElement, slice: FlowSlice): void {
    const first = el('span');
    first.append('落档八件事：');
    first.append(el('b', null, String(slice.archiveEightCount)));
    first.append(' 项 · 断点令牌：');
    first.append(el('code', null, slice.breakpointPath === '' ? '无状态存档' : slice.breakpointPath));
    host.append(first);
    if (slice.tokenMismatch.length > 0) {
        const warn = el('span');
        warn.style.color = 'var(--warn)';
        warn.textContent = `令牌与磁盘不符：${slice.tokenMismatch.join('；')}`;
        host.append(warn);
    }
    const tail = el('span');
    tail.append('待你处理 ');
    tail.append(el('b', null, String(slice.openTasks)));
    tail.append(' 项 · 无证据可举证（待验收） ');
    tail.append(el('b', null, String(slice.unknownTasks)));
    tail.append(' 项 · 不适用 ');
    tail.append(el('b', null, String(slice.naTasks)));
    tail.append(' 项');
    host.append(tail);
}

const flowPanel: PanelModule = {
    id: 'flow',
    title: '创作流程',
    slices: ['chapters'],
    writes: ['POST /api/flowstep'],
    keymap: [
        { keys: 'Space（行焦点）', action: '翻这一条事务的状态：未做→部分→已做→待验收（不适用不参与）' },
        { keys: 'E（行焦点）', action: '改这一条事务的证据（evidence）' },
    ],

    mount(host: HTMLElement, ctx: UiContext): void {
        const failure = createFetchFailure('取不到这一章的流程件', () => void loadFlow());
        const cols = el('div', 'flowcols');
        const keys = el('div', 'keys');
        host.append(failure.node, cols, keys);

        // 屏头读数＝旧 `00-core.js:201` 那两枚胶囊（id 照旧·面板自己填值·十项③）
        const stat = ctx.statHost();
        let stepNum: HTMLElement | null = null;
        let openNum: HTMLElement | null = null;
        if (stat !== null) {
            stat.innerHTML =
                '<span class="pill">当前第 <b id="curstep">—</b> 步</span><span class="pill warn">未归零事务 <b id="flowopen">0</b> 项</span>';
            stepNum = stat.querySelector<HTMLElement>('#curstep');
            openNum = stat.querySelector<HTMLElement>('#flowopen');
        }

        let chapter: string = '';
        let slice: FlowSlice | null = null;

        const paint = (): void => {
            if (slice === null) {
                return;
            }
            cols.replaceChildren();
            keys.replaceChildren();
            renderFlowCols(cols, slice, flip, openEditor);
            renderKeys(keys, slice);
            if (stepNum !== null) {
                stepNum.textContent = String(slice.currentStep);
            }
            if (openNum !== null) {
                openNum.textContent = String(slice.openTasks);
            }
        };

        const loadFlow = async (): Promise<void> => {
            if (chapter === '') {
                return;
            }
            try {
                slice = await Promise.race([
                    ctx.store.loadAs('flow', { chapter, force: true }),
                    timeoutAfter(8000, '取流程超时'),
                ]);
                failure.clear();
                paint();
            } catch (error) {
                failure.show(error instanceof Error ? error.message : String(error));
            }
        };

        /** 翻一笔事务（`force`＝已提醒过仍要写·服务端在留痕里记 `rev-mismatch`）。 */
        const submitFlip = (task: FlowTaskView, next: FlowState, force: boolean): Promise<void> =>
            requestApi('POST /api/flowstep', {
                chapter,
                tid: task.tid,
                state: next,
                rev: task.h,
                ...(force ? { force: true } : {}),
            }).then(() => {
                ctx.notify(`事务 ${task.tid} → ${stateLabels[next]}（已写回流程件）`);
                return loadFlow();
            });

        const flip = (task: FlowTaskView, next: FlowState): void => {
            void submitFlip(task, next, false).catch((error: unknown) => {
                handleWriteFailure(error, {
                    notify: (message, level) => ctx.notify(message, level),
                    forceRetry: () =>
                        void submitFlip(task, next, true).catch((again: unknown) => {
                            ctx.notify(again instanceof Error ? again.message : String(again), 'error');
                        }),
                    reload: () => void loadFlow(),
                    anchor: () => document.querySelector(`.trow[data-tid="${task.tid}"]`),
                });
            });
        };

        /** 改证据＝同一道写回口（状态原样带过去·只换 `evidence`·带这一行指纹做 409）。 */
        const submitEvidence = (task: FlowTaskView, text: string, force: boolean): Promise<boolean> =>
            requestApi('POST /api/flowstep', {
                chapter,
                tid: task.tid,
                state: task.state,
                evidence: text,
                rev: task.h,
                ...(force ? { force: true } : {}),
            }).then(() => {
                ctx.notify(`事务 ${task.tid} 的证据已写回流程件`);
                return loadFlow().then(() => true);
            });

        const editEvidence = (task: FlowTaskView, text: string): Promise<boolean> =>
            submitEvidence(task, text, false).catch((error: unknown) => {
                handleWriteFailure(error, {
                    notify: (message, level) => ctx.notify(message, level),
                    forceRetry: () =>
                        void submitEvidence(task, text, true).catch((again: unknown) => {
                            ctx.notify(again instanceof Error ? again.message : String(again), 'error');
                        }),
                    reload: () => void loadFlow(),
                    anchor: () => document.querySelector(`.trow[data-tid="${task.tid}"]`),
                });
                return false;
            });

        /** 按 E 才开证据格（旧页面没这入口·默认态不摆·不影响像素对照）。 */
        const openEditor = (task: FlowTaskView): void => {
            const row = cols.querySelector<HTMLElement>(`.trow[data-tid="${task.tid}"]`);
            if (row !== null) {
                openEvidenceEditor(row, task, editEvidence);
            }
        };

        const onChapter = ctx.chapter.onChanged((next) => {
            chapter = next;
            void loadFlow();
        });

        void (async () => {
            try {
                chapter = await resolveChapter(ctx.store, 'flow', ctx.chapter);
                if (chapter === '') {
                    ctx.notify('登记里没有按章号的流程件（`{chapter}流程.json`）', 'warn');
                    return;
                }
                await loadFlow();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();

        const unsubscribe = ctx.store.subscribe('flow', () => {
            void loadFlow();
        });
        flowPanel.unmount = () => {
            unsubscribe();
            onChapter();
        };
    },
};

export function createFlowPanel(): PanelModule {
    return flowPanel;
}
