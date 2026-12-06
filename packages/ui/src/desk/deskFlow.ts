/** 台面「创作流程」面＝旧平台「创作流程」那一窗并进工作台第四面（负责人 m12450 定：并入工作台·页签序
 *  「创作流程｜骨架｜剧情｜正文」）。DOM 照旧 `tools/web/40-flow-notes.js drawFlow()`／`flowTaskRow()`。
 *  口径：十三歩一次全摆（旧版没有步切换·`.flowcols` 里每步一个 `.fcol`·每列 `h4` 带 `em` 事务数）；
 *        事务行＝`.trow[data-tid]` > `.tk`(标题＋`em` 证据原样·不折 JSON) ＋ `select.stbtn.<状态>`（下拉选状态）；
 *        底部 `.keys`＝落档清单／断点令牌／按状态分的欠账（旧 `:10` 与 `:17`）＋「当前第 N 步」
 *        （旧屏头那两枚胶囊的读数·并进工作台后屏头只剩选章条，读数移到这一行·不丢信息）；
 *        状态标签照旧页面**生效后的**口径（`unknown`＝`☐ 待验收`·不是 `? 待判`）；翻状态钮换成下拉后五档都能直接选（`na` 以前轮转不出来）；
 *        写回带 `rev`＝这一行当前的实体指纹（服务端比现值·不符＝409 并把现值回给页面·不默吞别处改动）；
 *        缺件或章换了由这一面自己取回再画（台面只调 `render()`·同骨架面那套自愈口径·不留占位死等）。
 *  限制：改证据旧页面没有入口，这里按 E 键才开那一格（默认态不摆·不影响像素对照）；行上 Space＝聚焦状态下拉；
 *        自愈只一次：没章／取件失败都不再回头重取（同骨架面 `lastError` 那道闸·缺了它 `render→load→onData→render`
 *        会连成一串微任务死循环·整页卡死·负责人 m12985 报的那条）。 */
import type { FlowSlice, FlowState, FlowTaskView } from '@contracts';
import { el } from '@ui/runtime/dom';
import { handleWriteFailure } from '@ui/common/conflictBar';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import {
    col as flowCol,
    evidenceArea,
    evidenceBox,
    flowCols,
    keys as keysRow,
    taskEvidence,
    taskKey,
    taskRow,
} from '@ui/desk/deskFlow.css';
import { guide as guideCls } from '@ui/desk/deskGuide.css';

const stateLabels: Record<FlowState, string> = {
    done: '☑ 已做',
    partial: '◇ 部分',
    todo: '☐ 未做',
    unknown: '☐ 待验收',
    na: '— 不适用',
};

/** 下拉里的状态名单（旧页面的轮转序换成显式名单·五档全部可选）。 */
const stateOrder: readonly FlowState[] = ['todo', 'partial', 'done', 'unknown', 'na'];

function circ(index: number): string {
    return '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬'[index - 1] ?? String(index);
}

/** 就地改证据：写回走同一条 `POST /api/flowstep`（状态原样带过去·只换 evidence·清空＝去掉这一条的证据）。 */
function openEvidenceEditor(
    row: HTMLElement,
    task: FlowTaskView,
    onEvidence: (task: FlowTaskView, text: string) => Promise<boolean>
): void {
    if (row.querySelector(`.${evidenceBox}`) !== null) {
        return;
    }
    const box = el('div', { class: evidenceBox });
    const area = document.createElement('textarea');
    area.className = evidenceArea;
    area.value = task.evidence;
    area.placeholder = '证据（写回流程件的 evidence·清空＝去掉这一条的证据）';
    area.setAttribute('aria-label', `事务 ${task.tid} 的证据`);
    const save = el('button', { class: 'act-btn act-pri', text: '存进流程件' });
    save.setAttribute('type', 'button');
    const cancel = el('button', { class: 'act-btn', text: '取消' });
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

/** 一条事务行＝旧 `flowTaskRow()`（旧页面只摆标题＋证据＋状态钮·行可聚焦是为了键盘操作·现在状态换成下拉直接选）。 */
function flowTaskRow(
    task: FlowTaskView,
    onFlip: (task: FlowTaskView, next: FlowState) => void,
    onEvidence: (task: FlowTaskView) => void
): HTMLElement {
    const row = el('div', { class: taskRow });
    row.tabIndex = 0;
    row.dataset.tid = task.tid;
    const key = el('span', { class: taskKey });
    key.append(task.title || task.tid);
    key.append(el('em', { class: taskEvidence, text: task.evidence || '（无 evidence）' }));
    // 配色沿用 `.stbtn.<状态>` 那几张现成规则（`ink.css`／`shell-legacy-1.css`）·下拉自身只在下面 `base.css` 补一条。
    const select = document.createElement('select');
    select.className = `stbtn ${task.state}`;
    select.dataset.tid = task.tid;
    select.title = `选这一条的状态（当前指纹 ${task.h}）·E 改证据`;
    select.setAttribute('aria-label', `事务 ${task.tid} 的状态`);
    for (const state of stateOrder) {
        const option = document.createElement('option');
        option.value = state;
        option.textContent = stateLabels[state];
        option.selected = state === task.state;
        select.append(option);
    }
    select.addEventListener('change', () => {
        const picked = select.value as FlowState;
        if (picked !== task.state) {
            onFlip(task, picked);
        }
    });
    row.append(key, select);
    row.addEventListener('keydown', (event) => {
        if (event.code === 'Space') {
            event.preventDefault();
            select.focus();
        } else if (event.code === 'KeyE') {
            event.preventDefault();
            onEvidence(task);
        }
    });
    return row;
}

/** 流程列一次摆完（旧 `drawFlow()` 的 `.flowcols`·十三歩＝十三列）。 */
function renderFlowCols(
    host: HTMLElement,
    slice: FlowSlice,
    onFlip: (task: FlowTaskView, next: FlowState) => void,
    onEvidence: (task: FlowTaskView) => void
): void {
    for (const step of slice.steps) {
        const col = el('div', { class: flowCol });
        const head = el('h4');
        head.append(`${circ(step.id)} ${step.name}`);
        head.append(el('em', { text: `${step.tasks.length} 项` }));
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
    step.append(el('b', { text: String(slice.currentStep) }));
    step.append(' 步 · ');
    host.append(step);
    const first = el('span');
    first.append('落档清单：');
    first.append(el('b', { text: String(slice.archiveEightCount) }));
    first.append(' 项 · 断点令牌：');
    first.append(el('code', { text: slice.breakpointPath === '' ? '无状态存档' : slice.breakpointPath }));
    host.append(first);
    if (slice.tokenMismatch.length > 0) {
        const warn = el('span');
        warn.style.color = 'var(--warn)';
        warn.textContent = `令牌与磁盘不符：${slice.tokenMismatch.join('；')}`;
        host.append(warn);
    }
    const tail = el('span');
    tail.append('待你处理 ');
    tail.append(el('b', { text: String(slice.openTasks) }));
    tail.append(' 项 · 无证据可举证（待验收） ');
    tail.append(el('b', { text: String(slice.unknownTasks) }));
    tail.append(' 项 · 不适用 ');
    tail.append(el('b', { text: String(slice.naTasks) }));
    tail.append(' 项');
    host.append(tail);
}

export function createDeskFlow(ctx: UiContext, chapterOf: () => string, onData: () => void) {
    let slice: FlowSlice | null = null;
    /** 手上这份（或上一次失败的那份）是哪一章的·失败时也记账：不记就会一轮轮自取（卡死那条）。 */
    let loadedChapter = '';
    /** 上一次取件的错（空串＝没失败过）：有值就不再自动重试·只由失败条上的「重试」或换章清掉。 */
    let lastError = '';
    let loading = false;
    const failure = createFetchFailure('取不到这一章的流程件', () => {
        void load(true).then(() => onData());
    });

    /** 取这一章的流程件（章没定或已在取就不重入；失败也记账·不记账＝渲染层会一轮轮自取）。 */
    async function load(force: boolean): Promise<void> {
        const chapter = chapterOf();
        if (chapter === '' || loading) {
            return;
        }
        loading = true;
        if (!force) {
            // 新一轮自愈：先清掉旧错·失败时下面重新写回（同骨架面 `loadSeq` 那层意思）。
            lastError = '';
        }
        loadedChapter = chapter;
        try {
            slice = await Promise.race([
                ctx.store.loadAs('flow', { chapter, force }),
                timeoutAfter(8000, '取流程超时'),
            ]);
            failure.clear();
        } catch (error) {
            slice = null;
            lastError = error instanceof Error ? error.message : String(error);
            failure.show(lastError);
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
                anchor: () => document.querySelector(`.${taskRow}[data-tid="${task.tid}"]`),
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
                anchor: () => document.querySelector(`.${taskRow}[data-tid="${task.tid}"]`),
            });
            return false;
        });
    }

    /** 按 E 才开证据格（旧页面没这入口·默认态不摆）。 */
    function openEditor(task: FlowTaskView): void {
        const row = document.querySelector<HTMLElement>(`#d-list .${taskRow}[data-tid="${task.tid}"]`);
        if (row !== null) {
            openEvidenceEditor(row, task, editEvidence);
        }
    }

    return {
        /** 画这一面：缺件或章换了就自己取回再叫台面重画一次（不留占位死等·同骨架面那套口径）。 */
        render(host: HTMLElement): void {
            const want = chapterOf();
            if (want === '') {
                // 这一本没章（清空内容重写这类状态）：流程面没有可取的对象·摆引导句·一次都不取。
                const guide = el('div', { class: `dempty ${guideCls}` });
                guide.append(
                    el('b', { text: '这一本还没有章。' }),
                    el('span', { text: '流程件跟着章走·先在上方章轨的「＋ 新章」把建章请求交给创作会话。' })
                );
                host.append(failure.node, guide);
                return;
            }
            if (slice === null || loadedChapter !== want) {
                // 只在「没失败过」或「章换了」时自愈一次；失败过就停下·由失败条上的「重试」再取（不然这一串
                // `load().then(onData)`→`paintList`→`render` 会连成死循环·整页卡死）。
                if (loadedChapter !== want || lastError === '') {
                    void load(false).then(() => onData());
                }
                // 换章时手上还有上一章的流程内容：先照那份旧内容画·不摆占位（负责人 2026-12-06 真机指出
                // 切章会闪一下：原因是这里先摆一行「取流程件中…」、取完再换成十三歩·中间那一帧就是闪）。
                // 台面 `reload(…, swapping)` 已经先把列表 `inert` 住·那几十毫秒里点旧行上的钮不会把上一章的
                // 事务号往新章上写·所以留旧内容不会误写。只有手上什么都没有才摆占位。
                if (slice !== null) {
                    const cols = el('div', { class: flowCols });
                    renderFlowCols(cols, slice, flip, openEditor);
                    const keys = el('div', { class: keysRow });
                    renderKeys(keys, slice);
                    host.append(failure.node, cols, keys);
                    return;
                }
                const why =
                    loadedChapter === want && lastError !== ''
                        ? `流程件读不到：${lastError}`
                        : `取「${want}」的流程件中…（十三歩与事务都在流程件里·现读）`;
                host.append(
                    failure.node,
                    el('div', {
                        class: `dempty${loadedChapter === want && lastError !== '' ? ` ${guideCls}` : ''}`,
                        text: why,
                    })
                );
                return;
            }
            const cols = el('div', { class: flowCols });
            renderFlowCols(cols, slice, flip, openEditor);
            const keys = el('div', { class: keysRow });
            renderKeys(keys, slice);
            host.append(failure.node, cols, keys);
        },
    };
}
