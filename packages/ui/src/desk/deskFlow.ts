/** 台面「创作流程」面＝旧平台「创作流程」那一窗并进工作台第四面（负责人 m12450 定：并入工作台·页签序
 *  「创作流程｜骨架｜剧情｜正文」）。DOM 照旧 `tools/web/40-flow-notes.js drawFlow()`／`flowTaskRow()`。
 *  口径：九步一次全摆（旧版没有步切换·`.flowcols` 里九个 `.fcol`·每列 `h4` 带 `em` 事务数）；
 *        事务行＝`.trow[data-tid]` > `.tk`(标题＋`em` 证据原样·不折 JSON) ＋ `button.stbtn.<状态>`；
 *        底部 `.keys`＝落档八件事／断点令牌／按状态分的欠账（旧 `:10` 与 `:17`）＋「当前第 N 步」
 *        （旧屏头那两枚胶囊的读数·并进工作台后屏头只剩选章条，读数移到这一行·不丢信息）；
 *        状态标签与轮转序照旧页面**生效后的**口径（`unknown`＝`☐ 待验收`·不是 `? 待判`·`na` 不参与轮转）；
 *        写回带 `rev`＝这一行当前的实体指纹（服务端比现值·不符＝409 并把现值回给页面·不默吞别处改动）；
 *        缺件或章换了由这一面自己取回再画（台面只调 `render()`·同骨架面那套自愈口径·不留占位死等）。
 *  限制：改证据旧页面没有入口，这里按 E 键才开那一格（默认态不摆·不影响像素对照）。 */
import type { FlowSlice, FlowState, FlowTaskView } from '@contracts';
import { el } from '@ui/common/cells';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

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

/** 底部那行读数＝旧 `drawFlow()` 的 `.keys` 三格＋「当前第 N 步」（旧屏头那枚胶囊搬到这里）。 */
function renderKeys(host: HTMLElement, slice: FlowSlice): void {
    const step = el('span');
    step.append('当前第 ');
    step.append(el('b', null, String(slice.currentStep)));
    step.append(' 步 · ');
    host.append(step);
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

export function createDeskFlow(ctx: UiContext, chapterOf: () => string, onData: () => void) {
    let slice: FlowSlice | null = null;
    let loadedChapter = '';
    let loading = false;
    const failure = createFetchFailure('取不到这一章的流程件', () => {
        void load(true).then(() => onData());
    });

    /** 取这一章的流程件（章没定或已在取就不重入）。 */
    async function load(force: boolean): Promise<void> {
        const chapter = chapterOf();
        if (chapter === '' || loading) {
            return;
        }
        loading = true;
        try {
            slice = await Promise.race([
                ctx.store.loadAs('flow', { chapter, force }),
                timeoutAfter(8000, '取流程超时'),
            ]);
            loadedChapter = chapter;
            failure.clear();
        } catch (error) {
            slice = null;
            failure.show(error instanceof Error ? error.message : String(error));
        } finally {
            loading = false;
        }
    }

    /** 翻一笔事务（`force`＝已提醒过仍要写·服务端在留痕里记 `rev-mismatch`）。 */
    function submitFlip(task: FlowTaskView, next: FlowState, force: boolean): Promise<void> {
        return requestApi('POST /api/flowstep', {
            chapter: chapterOf(),
            tid: task.tid,
            state: next,
            rev: task.h,
            ...(force ? { force: true } : {}),
        }).then(() => {
            ctx.notify(`事务 ${task.tid} → ${stateLabels[next]}（已写回流程件）`);
            // 写回后必须重取＋重画：不重画就只当没反府·再点一下拿的是旧指纹→必撞 409（负责人 m12576 报的那条）。
            return load(true).then(() => onData());
        });
    }

    function flip(task: FlowTaskView, next: FlowState): void {
        void submitFlip(task, next, false).catch((error: unknown) => {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () =>
                    void submitFlip(task, next, true).catch((again: unknown) => {
                        ctx.notify(again instanceof Error ? again.message : String(again), 'error');
                    }),
                reload: () =>
                    void load(true).then(() => {
                        onData();
                    }),
                anchor: () => document.querySelector(`.trow[data-tid="${task.tid}"]`),
            });
        });
    }

    /** 改证据＝同一道写回口（状态原样带过去·只换 `evidence`·带这一行指纹做 409）。 */
    function submitEvidence(task: FlowTaskView, text: string, force: boolean): Promise<boolean> {
        return requestApi('POST /api/flowstep', {
            chapter: chapterOf(),
            tid: task.tid,
            state: task.state,
            evidence: text,
            rev: task.h,
            ...(force ? { force: true } : {}),
        }).then(() => {
            ctx.notify(`事务 ${task.tid} 的证据已写回流程件`);
            return load(true).then(() => {
                onData();
                return true;
            });
        });
    }

    function editEvidence(task: FlowTaskView, text: string): Promise<boolean> {
        return submitEvidence(task, text, false).catch((error: unknown) => {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () =>
                    void submitEvidence(task, text, true).catch((again: unknown) => {
                        ctx.notify(again instanceof Error ? again.message : String(again), 'error');
                    }),
                reload: () =>
                    void load(true).then(() => {
                        onData();
                    }),
                anchor: () => document.querySelector(`.trow[data-tid="${task.tid}"]`),
            });
            return false;
        });
    }

    /** 按 E 才开证据格（旧页面没这入口·默认态不摆）。 */
    function openEditor(task: FlowTaskView): void {
        const row = document.querySelector<HTMLElement>(`#d-list .trow[data-tid="${task.tid}"]`);
        if (row !== null) {
            openEvidenceEditor(row, task, editEvidence);
        }
    }

    return {
        /** 画这一面：缺件或章换了就自己取回再叫台面重画一次（不留占位死等·同骨架面那套口径）。 */
        render(host: HTMLElement): void {
            if (slice === null || loadedChapter !== chapterOf()) {
                void load(false).then(() => onData());
                host.append(failure.node, el('div', 'dempty', '取这一章的流程件中…（九步与事务都在流程件里·现读）'));
                return;
            }
            const cols = el('div', 'flowcols');
            renderFlowCols(cols, slice, flip, openEditor);
            const keys = el('div', 'keys');
            renderKeys(keys, slice);
            host.append(failure.node, cols, keys);
        },
    };
}
