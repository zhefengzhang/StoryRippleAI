/** 流程面板＝本章九步流程的事务状态（旧平台「九步窗」在新架构上的对应面·第三条真数据链＋第二条写回链）。
 *  使用时机：导航选到「流程」时挂载；章跟着壳里的当前章走（旧平台这一屏没有自己的选章控件·十项⑥ m11298）。
 *  限制：这里只呈读数与翻状态（九步流程的事务状态只由负责人在页面上翻·AI 会话不改·§0.2）；
 *        写回带 `rev`＝这一行当前的实体指纹（服务端比现值·不符＝409 并把现值回给页面·不默吞别处改动）；
 *        翻状态的轮转序与旧页面同一套（未做→部分→已做→待验收·不适用不参与轮转）。 */
import type { FlowSlice, FlowState, FlowTaskView } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 证据行归一：流程件里的 `evidence` 有一类是机器写的计数（如 `{"☑ 验收":28, "☐ 待处理":1}`），
 *  原样摊在页面上读不下去。这里只改呈现、不改数据：把内嵌的 JSON 排成「键 值」一行，读不出形状就原样呈
 *  （原文仍在悬停里给全）。 */
const embeddedJsonRe = /\{[^{}]*\}/g;

function evidenceLabel(evidence: string): string {
    if (evidence === '') {
        return '';
    }
    const shown = evidence.replace(embeddedJsonRe, (whole) => {
        try {
            const parsed = JSON.parse(whole) as Record<string, unknown>;
            const parts = Object.entries(parsed).map(([key, value]) => {
                return `${key} ${typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)}`;
            });
            return parts.length === 0 ? whole : `${parts.join(' · ')} `;
        } catch {
            return whole;
        }
    });
    return shown.trim();
}

/** 就地改证据：写回走同一条 `POST /api/flowstep`（状态原样带过去·只换 evidence·清空＝去掉这一条的证据）。 */
function openEvidenceEditor(
    main: HTMLElement,
    task: FlowTaskView,
    onEvidence: (task: FlowTaskView, text: string) => Promise<boolean>
): void {
    if (main.querySelector('.flow-edit') !== null) {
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
    main.append(box);
    area.focus();
}

const stateLabels: Record<FlowState, string> = {
    done: '☑ 已做',
    partial: '◇ 部分',
    todo: '☐ 未做',
    unknown: '☐ 待验收',
    na: '— 不适用',
};

/** 轮转序与旧页面一致（`na` 不参与轮转）。 */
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

function renderSteps(host: HTMLElement, slice: FlowSlice, selected: number, onPick: (id: number) => void): void {
    for (const step of slice.steps) {
        const item = el('button', step.id === selected ? 'flow-step active' : 'flow-step');
        item.setAttribute('type', 'button');
        const open = step.tasks.filter((task) => task.state === 'todo' || task.state === 'partial').length;
        item.append(
            el('span', 'flow-step-no', circ(step.id)),
            el('span', 'flow-step-name', step.name),
            el('span', open > 0 ? 'flow-step-open' : 'flow-step-done', open > 0 ? `${open} 待处理` : '清完')
        );
        item.title = `第 ${step.id} 步 · 步状态 ${stateLabels[step.state]} · 事务 ${step.tasks.length} 条`;
        item.addEventListener('click', () => onPick(step.id));
        host.append(item);
    }
}

function renderTasks(
    host: HTMLElement,
    slice: FlowSlice,
    selected: number,
    onFlip: (task: FlowTaskView, next: FlowState) => void,
    onEvidence: (task: FlowTaskView, text: string) => Promise<boolean>
): void {
    const step = slice.steps.find((candidate) => candidate.id === selected) ?? slice.steps[0];
    if (step === undefined) {
        host.append(el('div', 'panel-empty', '这一章的流程件里没有步'));
        return;
    }
    host.append(el('h3', 'flow-tasks-title', `${circ(step.id)} ${step.name} · 事务 ${step.tasks.length} 条`));
    for (const task of step.tasks) {
        const row = el('div', 'flow-task');
        row.tabIndex = 0;
        row.dataset.tid = task.tid;
        const main = el('div', 'flow-task-main');
        main.append(el('div', 'flow-task-title', task.title || task.tid));
        const shown = evidenceLabel(task.evidence);
        const evidence = el(
            'div',
            task.evidence ? 'flow-task-evidence' : 'flow-task-evidence empty',
            shown === '' ? '（无证据）' : shown
        );
        evidence.title = task.evidence
            ? `证据（流程件里的 evidence 原样）：${task.evidence}`
            : '流程件里这一条没有 evidence';
        main.append(evidence);
        const meta = el('div', 'flow-task-meta');
        meta.append(
            el('span', null, `id ${task.tid}`),
            el('span', null, task.owner ? `归属 ${task.owner}` : '归属未标'),
            el('span', null, `更新 ${task.updatedAt || '—'}`)
        );
        main.append(meta);
        const acts = el('div', 'flow-task-acts');
        const editBtn = el('button', 'act-btn', '改证据');
        editBtn.setAttribute('type', 'button');
        editBtn.title = `改这一条的证据（写回流程件的 evidence·清空＝去掉证据）·这一行当前指纹 ${task.h}`;
        editBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            openEvidenceEditor(main, task, onEvidence);
        });
        acts.append(editBtn);
        main.append(acts);
        const button = el('button', `flow-chip chip-${task.state} flow-flip`, stateLabels[task.state]);
        button.setAttribute('type', 'button');
        button.title = `点一下翻到「${stateLabels[nextState(task.state)]}」·这一行当前指纹 ${task.h}·焦点在行上时 Space 同这一钮`;
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            onFlip(task, nextState(task.state));
        });
        row.append(main, button);
        row.addEventListener('keydown', (event) => {
            if (event.code === 'Space') {
                event.preventDefault();
                onFlip(task, nextState(task.state));
            } else if (event.code === 'KeyE') {
                event.preventDefault();
                openEvidenceEditor(main, task, onEvidence);
            }
        });
        host.append(row);
    }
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
        const wrap = el('div', 'panel-flow');
        const failure = createFetchFailure('取不到这一章的流程件', () => void loadFlow());
        const body = el('div', 'flow-body');
        const stepsHost = el('div', 'flow-steps');
        const tasksHost = el('div', 'flow-tasks');
        body.append(failure.node, stepsHost, tasksHost);
        wrap.append(body);
        host.append(wrap);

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
        let selected: number = 0;

        const paint = (): void => {
            if (slice === null) {
                return;
            }
            stepsHost.replaceChildren();
            tasksHost.replaceChildren();
            renderSteps(stepsHost, slice, selected, (id) => {
                selected = id;
                paint();
            });
            renderTasks(tasksHost, slice, selected, flip, editEvidence);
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
                if (selected === 0 || !slice.steps.some((step) => step.id === selected)) {
                    selected = slice.currentStep > 0 ? slice.currentStep : (slice.steps[0]?.id ?? 0);
                }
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
                    anchor: () => document.querySelector(`.flow-task[data-tid="${task.tid}"]`),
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
                    anchor: () => document.querySelector(`.flow-task[data-tid="${task.tid}"]`),
                });
                return false;
            });

        const onChapter = ctx.chapter.onChanged((next) => {
            chapter = next;
            selected = 0;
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
