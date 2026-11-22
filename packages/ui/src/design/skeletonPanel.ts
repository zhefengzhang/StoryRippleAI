/** 骨架面板＝选型评审台（剧情总监出候选 → 负责人判接受与选型·§0.2 那「每章一次」的那一处）。
 *  使用时机：导航选到「骨架」时挂载；章名清单与其他面板共用同一个选择器（按 `skeleton` 种类列章）。
 *  限制：这里只呈候选与留痕，判定归负责人——写回只有两条：定下选型（choose）与撤回选型（unpick），
 *        都只页面同源（AI 与脚本不得代写·旧基线 `/api/studio/skeleton` 同口径）；
 *        选型是每章一次的重决定，钮先「上膁」再确认（一下点错不至于改掉选型·撤回另给）；
 *        张力曲线只把件里的读数画成高矮，不作「哪份更好」的结论。 */
import type { SkeletonChoiceWriteResult, SkeletonOptionView, SkeletonSlice } from '@contracts';
import { createChapterPicker } from '@ui/common/chapterPicker';
import { createConflictBar } from '@ui/common/conflictBar';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { ApiError, requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

/** 一行张力曲线（读数照呈·不作结论）。 */
function tensionSparkline(values: readonly number[]): HTMLElement {
    const box = el('div', 'sk-spark');
    for (const value of values.slice(0, 40)) {
        const bar = el('div', 'sk-spark-bar');
        bar.style.height = `${Math.max(8, Math.round((value / 5) * 100))}%`;
        bar.title = `张力 ${value}`;
        box.append(bar);
    }
    if (values.length === 0) {
        box.append(el('span', 'cell-note', '候选没给张力读数'));
    }
    return box;
}

function fieldBlock(label: string, value: string): HTMLElement {
    const block = el('div', 'sk-field');
    block.append(el('div', 'sk-field-label', label), el('div', 'sk-field-text', value === '' ? '（件里没写）' : value));
    if (value.length > 120) {
        block.classList.add('clamped');
        block.title = '点一下展开／收起全文（选型要读全文·但不让一份候选把屏顶成一堆字）';
        block.addEventListener('click', () => {
            block.classList.toggle('open');
        });
    }
    return block;
}

function choiceBadge(slice: SkeletonSlice): { text: string; cls: string } {
    const chosen = slice.choice;
    if (chosen !== null && chosen.id !== '') {
        return { text: `已选型 ${chosen.id}（${chosen.at} 定·${chosen.by}）`, cls: 'cell-ok' };
    }
    if (slice.options.length > 0) {
        return { text: `待选型 · ${slice.options.length} 份候选`, cls: 'cell-warn' };
    }
    return { text: '候选待落件（骨架件里没有 options）', cls: 'cell-warn' };
}

const panel: PanelModule = {
    id: 'skeleton',
    title: '骨架',
    slices: [],
    writes: ['POST /api/skeleton'],
    keymap: [{ keys: '点两下同一钮', action: '第一下上膁、第二下才落盘（防误改选型）' }],
    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', 'panel-skeleton');
        const bar = el('div', 'panel-bar');
        const picker = createChapterPicker(ctx.store, 'skeleton', ctx.chapter);
        const banner = el('span', 'panel-summary');
        const failure = createFetchFailure('取不到这一章的骨架', () => void load());
        bar.append(el('span', 'panel-label', '章'), picker.node, failure.node, banner);
        const body = el('div', 'panel-body');
        const batchBox = el('div', 'sk-batches');
        let chapter: string = ctx.chapter.current();
        let slice: SkeletonSlice | null = null;
        let armed: string = '';
        let armTimer: number = 0;

        function paint(): void {
            if (slice === null) {
                body.replaceChildren();
                batchBox.replaceChildren();
                return;
            }
            const badge = choiceBadge(slice);
            banner.textContent = `${slice.chapter} · ${badge.text} · 候选 ${slice.options.length} 份 · 批 ${slice.batches.length} · 件更新 ${slice.updatedAt || '未标'}`;
            banner.className = `panel-summary ${badge.cls}`;
            body.replaceChildren();
            if (slice.options.length === 0) {
                body.append(
                    el(
                        'div',
                        'panel-empty',
                        '这一章的骨架件里没有候选。候选由剧情总监出（先落进骨架件的 `options`）·落件后这一屏就能比。'
                    )
                );
            } else {
                for (const option of slice.options) {
                    body.append(optionCard(option));
                }
            }
            batchBox.replaceChildren();
            batchBox.append(el('div', 'sk-batches-title', `批坐标（骨架件 \`batches\`·${slice.batches.length} 个）`));
            for (const batch of slice.batches) {
                const line = el('div', 'sk-batch');
                line.append(
                    el('span', 'sk-batch-id', `${batch.label || batch.id} ${batch.name}`),
                    el('span', 'sk-batch-time', batch.time),
                    el('span', 'sk-batch-loc', batch.location ?? '')
                );
                batchBox.append(line);
            }
        }

        function optionCard(option: SkeletonOptionView): HTMLElement {
            const chosen = slice?.choice?.id === option.id;
            const card = el('div', chosen ? 'sk-card chosen' : 'sk-card');
            const head = el('div', 'sk-card-head');
            head.append(el('span', 'sk-card-id', option.id), el('span', 'sk-card-title', option.title || '（无题）'));
            if (chosen) {
                head.append(el('span', 'cell-ok', '已选'));
            }
            card.append(head);
            card.append(tensionSparkline(option.tension));
            card.append(fieldBlock('这一章证明什么／切入角度', option.angle));
            card.append(fieldBlock('胜负来源', option.winBy));
            card.append(fieldBlock('章末断法', option.hook));
            card.append(fieldBlock('代价与风险', option.risk));
            const meta = el('div', 'sk-card-meta');
            meta.append(
                el('span', null, `拍 ${option.beats.length}`),
                el('span', null, `新术语 ${option.newTerms.length}`)
            );
            if (option.newTerms.length > 0) {
                meta.append(el('span', 'sk-terms', option.newTerms.join('、')));
            }
            card.append(meta);
            const acts = el('div', 'sk-card-acts');
            const button = el(
                'button',
                chosen ? 'act-btn act-reject' : 'act-btn act-pri',
                chosen ? '撤回这一份的选型' : armed === option.id ? `确认选 ${option.id}` : '选这份'
            );
            button.setAttribute('type', 'button');
            button.title = chosen
                ? '剧情总监还没按它填拍之前可以反悔（撤回选型·只清 `choice`）'
                : `定下 ${option.id} 作本章骨架（写进骨架件 \`choice\`·带时刻与署名·只页面同源）`;
            button.addEventListener('click', () => {
                if (chosen) {
                    void submit({ op: 'unpick', id: '' });
                    return;
                }
                if (armed !== option.id) {
                    armed = option.id;
                    window.clearTimeout(armTimer);
                    armTimer = window.setTimeout(() => {
                        armed = '';
                        paint();
                    }, 4000);
                    paint();
                    return;
                }
                armed = '';
                window.clearTimeout(armTimer);
                void submit({ op: 'choose', id: option.id });
            });
            acts.append(button);
            card.append(acts);
            return card;
        }

        async function submit(input: { op: 'choose' | 'unpick'; id: string; force?: boolean }): Promise<void> {
            if (slice === null) {
                return;
            }
            try {
                const result = await requestApi('POST /api/skeleton', {
                    chapter,
                    op: input.op,
                    id: input.id,
                    rev: slice.rev,
                    ...(input.force === true ? { force: true } : {}),
                });
                applyWrite(result);
                ctx.notify(
                    input.op === 'choose'
                        ? `已选定 ${result.choice?.id ?? ''}（写进骨架件 · 只负责人判 · 写前已备份）`
                        : '选型已撤回（件里的 `choice` 已清·可另选）'
                );
            } catch (error) {
                if (error instanceof ApiError && error.status === 409) {
                    const now = typeof error.detail.now === 'string' ? error.detail.now : '';
                    const conflict = createConflictBar({
                        message: error.message,
                        nowHash: now,
                        onForce: () => {
                            conflict.remove();
                            void submit({ ...input, force: true });
                        },
                        onReload: () => {
                            conflict.remove();
                            void load();
                        },
                    });
                    body.append(conflict);
                    ctx.notify(error.message, 'warn');
                    return;
                }
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        }

        /** 写回成功后就地更新（服务端已回整份候选与选型·不整片重取）。 */
        function applyWrite(result: SkeletonChoiceWriteResult): void {
            if (slice === null) {
                return;
            }
            slice = { ...slice, choice: result.choice, options: result.options };
            paint();
        }

        async function load(): Promise<void> {
            try {
                slice = await Promise.race([
                    ctx.store.loadAs('skeleton', { chapter, force: true }),
                    timeoutAfter(8000, '取骨架超时'),
                ]);
                failure.clear();
                paint();
            } catch (error) {
                slice = null;
                paint();
                failure.show(error instanceof Error ? error.message : String(error));
            }
        }

        picker.onChange((next) => {
            chapter = next;
            armed = '';
            void load();
        });
        void (async () => {
            try {
                chapter = await picker.load((reason) => {
                    banner.textContent = reason;
                });
                await load();
            } catch (error) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        })();
        const unsubscribe = ctx.store.subscribe('skeleton', () => {
            void load();
        });
        panel.unmount = () => {
            window.clearTimeout(armTimer);
            unsubscribe();
        };
        host.append(wrap);
        wrap.append(bar, body, batchBox);
    },
};

export function createSkeletonPanel(): PanelModule {
    return panel;
}
