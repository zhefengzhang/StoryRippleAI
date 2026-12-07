/** 伏笔屏＝本章伏笔件（`章节创作/{chapter}伏笔.json`）的行读与翻状态：一行一条，行尾三个动作悬停才出。
 *  口径：这一屏认章——跟着壳里的当前章走（章表由壳挂·面板不摆选章控件·十项⑥）；
 *        翻状态／改条目文本／删一行都只页面同源＋带那一行的指纹（409 走共用冲突提示条「已提醒过·仍要写入」）；
 *        服务端只改那一条条目、写前备份（落的是 json·不再重排整份 md）；
 *        取数失败照台面骨架面那道闸记账（失败过就不再自愈重取·否则 `取→失败→事件→取` 会把整页转死）。
 *
 *  样式全部在这一屏自己的 `foreshadow.css.ts`（类名是编译期符号，不再拼字符串）：
 *  行／行头／条目／当前进度／动作排／按钮／chip／空态各一个导出，屏幕板里只引名字。
 *  这一屏是 M1 的试点：它不再吃 `styles/*.css` 里的 `.lrow` 一族与 `.act` 皮。
 *
 *  建 DOM 走 `createDom(ctx.scope())`：这一屏挂的监听与定时器都归屏作用域，换屏时由壳一次收完
 *  （M2 起面板不再自己写 `unmount` 的摘监听代码）。 */
import type { ForeshadowRowView, ForeshadowSlice, ForeshadowState } from '@contracts';
import { resolveChapter } from '@ui/common/chapterResolve';
import { createDom } from '@ui/runtime/dom';
import { writeVia } from '@ui/common/writeButton';
import { timeoutAfter } from '@ui/common/fetchFailure';
import { closeInlineEdit, startInlineEdit } from '@ui/common/inlineEdit';
import { bindSlice } from '@ui/runtime/bindSlice';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import * as css from '@ui/foreshadow/foreshadow.css';
import * as ds from '@ui/design-system/pill.css';

const stateLabels: Record<ForeshadowState, string> = {
    open: '☐ 未回收',
    advancing: '◇ 推进',
    closed: '☑ 已回收',
    voided: '✗ 不作为伏笔',
};

/** 旧基线 `drawForesh` 的轮转序（三态·`✗` 不在轮转里·件里没有 `state` 的从 `open` 起）。 */
const flipOrder: readonly ForeshadowState[] = ['open', 'advancing', 'closed'];

function flipNext(state: ForeshadowState): ForeshadowState {
    const index = flipOrder.indexOf(state);
    return flipOrder[(index + 1) % flipOrder.length] ?? 'open';
}

/** chip 配色按件里的 `state`（已回收绿／推进黄／未回收红·`voided` 也按待办红显）。 */
function chipClass(state: ForeshadowState): string {
    if (state === 'closed') {
        return `${css.chip} ${css.chipOk}`;
    }
    if (state === 'advancing') {
        return `${css.chip} ${css.chipAdvancing}`;
    }
    return `${css.chip} ${css.chipTodo}`;
}

/** 行尾那三枚按钮：公共底＋可选变体（`act` 是每枚都有的底，危险态另叠一层）。 */
function actButton(label: string, variant: string = ''): HTMLButtonElement {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = variant === '' ? css.act : `${css.act} ${variant}`;
    node.textContent = label;
    return node;
}

export function createForeshadowPanel(): PanelModule {
    let slice: ForeshadowSlice | null = null;

    const panel: PanelModule = {
        // 面板 id 照旧平台窗口 id（`tools/web/00-core.js:22-28`＝`foresh`）·深链 `?w=foresh` 与旧版一致；切片名不改。
        id: 'foresh',
        surface: 'content',
        title: '伏笔',
        // 按章取数（契约 `scope: 'chapter'`）：不在壳预取名单里点这一片——预取不带章号＝必抛（认章的屏自己取）。
        slices: [],
        // 认章：换章在原地重取（拆屏重挂会空一帧＝看着像闪一下）。
        chapterLocal: true,
        writes: ['POST /api/foreshadow'],
        keymap: [
            { keys: 'Space', action: '轮转焦点那一行的状态（未回收→推进→已回收）' },
            { keys: 'E', action: '改焦点那一行的条目文本（Enter 保存·Esc 取消）' },
            { keys: 'D', action: '删焦点那一行（两下才落盘）' },
        ],

        mount(host: HTMLElement, ctx: UiContext): void {
            // 这一屏的建 DOM 与监听入口：`dom.listen` 挂的监听归屏作用域（换屏自动摘）。
            const dom = createDom(ctx.scope());
            const el = dom.el;
            const scroll = el('div', { class: css.scroll });
            host.append(scroll);

            let chapter: string = ctx.chapter.current();
            /** 手上这一份读数是哪一章的（换章要对账·失败也记账·见 `load`）。 */
            let sliceChapter = '';
            /** 上一次取数失败的原话（空＝没失败过）：失败过就不再自愈重取·要重取点失败条上的「重试」或换章。 */
            let lastError = '';
            let loading = false;
            /** 取数序号：换章后晚到的回件丢掉（不然上一章的行会盖到新章上）。 */
            let loadSeq = 0;

            /** 旧基线 `catch` 那一支：整屏换成空态一行报错（没有工具条可挂）。带钮＝缺件这类能就地补的。 */
            function showFailure(message: string, action?: { label: string; tip: string; run: () => void }): void {
                const box = el('div', { class: css.empty });
                box.append(document.createTextNode(message));
                if (action !== undefined) {
                    const button = actButton(action.label, css.actPrimary);
                    button.title = action.tip;
                    button.onclick = action.run;
                    box.append(document.createTextNode('　'), button);
                }
                scroll.replaceChildren(box);
            }

            /** 缺件时给这一章立一份空账（与建书·建章种的同一把尺）：落完就重取·屏上直接进「账是空的」。 */
            async function seedLedger(): Promise<void> {
                const want = chapter;
                try {
                    await requestApi('POST /api/foreshadow', { chapter: want, op: 'seed', rev: '', force: false });
                    ctx.notify(`${want} 的伏笔账已立起来（空的·条目由剧情总监落）`, 'info');
                    await load(true);
                } catch (error) {
                    ctx.notify(
                        `这一章的伏笔账没立起来：${error instanceof Error ? error.message : String(error)}`,
                        'warn'
                    );
                }
            }

            async function submit(
                row: ForeshadowRowView,
                input: { op: 'status'; state: ForeshadowState } | { op: 'text'; text: string } | { op: 'delete' },
                force: boolean
            ): Promise<void> {
                const result = await writeVia(
                    ctx,
                    'foreshadow',
                    () =>
                        requestApi('POST /api/foreshadow', {
                            chapter,
                            id: row.id,
                            ...input,
                            rev: row.h,
                            force,
                        }),
                    {
                        notify: (...args: Parameters<UiContext['notify']>) => ctx.notify(...args),
                        forceRetry: () => void submit(row, input, true),
                        reload: () => void load(true),
                        anchor: () => scroll,
                    }
                );
                if (result === null) {
                    return;
                }
                const what =
                    input.op === 'status'
                        ? `→ ${stateLabels[input.state]}（已记进这一章的伏笔账）`
                        : input.op === 'text'
                          ? '条目已改好'
                          : '已从这一章的伏笔账里删掉';
                ctx.notify(`${chapter} ${row.id} ${what}${result.backupRel === '' ? '' : '·改前留了底'}`);
                await load(true);
            }

            /** 把条目那一格换成多行输入框；开框那个钮进「保存」。
             *  开框／收框／点框外还原／Ctrl+Enter 这一套在 `common/inlineEdit.ts`，与剧情面共用一份。 */
            function startEdit(row: ForeshadowRowView, card: HTMLElement, button: HTMLButtonElement): void {
                const original = card.querySelector<HTMLElement>(`.${css.quote}`);
                if (original === null) {
                    return;
                }
                startInlineEdit({
                    original,
                    value: row.content,
                    multiline: true,
                    button,
                    onCommit: (value) => {
                        if (value.trim() === '') {
                            ctx.notify('条目文本不得清空', 'warn');
                            return;
                        }
                        void submit(row, { op: 'text', text: value }, false);
                    },
                });
            }

            /** 删除＝旧基线的同钮二次确认：第一下把钮变成「确认删?」，第二下才落盘。 */
            function armDelete(button: HTMLButtonElement, row: ForeshadowRowView): void {
                if (button.dataset.c2 !== '1') {
                    button.dataset.c2 = '1';
                    button.textContent = '确认删?';
                    ctx.notify('删除要再点一次确认：删前会留一份底，可以撤销', 'warn');
                    return;
                }
                void submit(row, { op: 'delete' }, false);
            }

            function renderRow(row: ForeshadowRowView): HTMLElement {
                const card = el('div', { class: css.row });
                card.dataset.fid = row.id;
                card.tabIndex = 0;
                const block = el('div', null);
                const head = el('div', { class: css.head });
                head.append(document.createTextNode(`${row.id} · `));
                head.append(
                    el('span', {
                        class: chipClass(row.state),
                        text: row.setup === '' ? stateLabels[row.state] : row.setup,
                    })
                );
                block.append(
                    head,
                    el('div', { class: css.quote, text: row.content }),
                    el('div', { class: css.current, text: row.progress })
                );
                const actRow = el('div', { class: css.acts });
                const flipBtn = actButton('翻状态');
                flipBtn.title = '按 未回收→推进→已回收 轮转这一条的状态（只换状态·「当前进度」里的说明文字不动）';
                flipBtn.onclick = () => void submit(row, { op: 'status', state: flipNext(row.state) }, false);
                const editBtn = actButton('改条目');
                editBtn.title = '就地改这一条的内容（Enter／Ctrl+Enter 保存·Esc 取消）';
                // 旧 `flipSave` 换的是 `onclick`：这一行的开框与保存共用一个把手，赋值才换得掉。
                editBtn.onclick = () => startEdit(row, card, editBtn);
                const delBtn = actButton('删除', css.actDanger);
                delBtn.title = '删掉这一条（再点一次确认·删前留底）';
                delBtn.onclick = () => armDelete(delBtn, row);
                actRow.append(flipBtn, editBtn, delBtn);
                card.append(block, actRow);
                attachRowKeys(card, row, editBtn, delBtn);
                return card;
            }

            function attachRowKeys(
                card: HTMLElement,
                row: ForeshadowRowView,
                editBtn: HTMLButtonElement,
                delBtn: HTMLButtonElement
            ): void {
                card.addEventListener('keydown', (event: KeyboardEvent) => {
                    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) {
                        return;
                    }
                    if (event.key === ' ') {
                        event.preventDefault();
                        void submit(row, { op: 'status', state: flipNext(row.state) }, false);
                        return;
                    }
                    if (event.key === 'e' || event.key === 'E') {
                        event.preventDefault();
                        startEdit(row, card, editBtn);
                        return;
                    }
                    if (event.key === 'd' || event.key === 'D') {
                        event.preventDefault();
                        armDelete(delBtn, row);
                    }
                });
            }

            function paint(): void {
                if (slice === null) {
                    return;
                }
                // 屏头读数＝旧 `00-core.js:208` 的「条 N」（id 照旧·面板自己填值）。
                const statBox = ctx.statHost();
                if (statBox !== null) {
                    const pillBox = el('span', { class: ds.pill });
                    pillBox.append(document.createTextNode('条 '));
                    const num = document.createElement('b');
                    num.id = 'fcnt';
                    num.textContent = String(slice.rows.length);
                    pillBox.append(num);
                    statBox.replaceChildren(pillBox);
                }
                closeInlineEdit();
                scroll.replaceChildren();
                if (slice.rows.length === 0) {
                    scroll.append(
                        el('div', {
                            class: css.empty,
                            text: '这一章的伏笔账还是空的：条目由剧情总监落，状态在这一屏翻。',
                        })
                    );
                    return;
                }
                for (const row of slice.rows) {
                    scroll.append(renderRow(row));
                }
            }

            /** 取这一章的伏笔件（失败把原话留在屏上·不静默换空屏·同一章不重入·晚到的回件丢掉）。 */
            async function load(force: boolean): Promise<void> {
                const want = chapter;
                if (want === '') {
                    // 这一本没章：没件可取。也要记账（`sliceChapter`＋`lastError`）·不然订阅那一头的闸
                    // 认不出「已经试过」·`load→失败→事件→load` 就连成一串死循环（同流程面卡死那条）。
                    slice = null;
                    sliceChapter = want;
                    lastError = '这一本还没有章（先在工作台的章轨上选一章）';
                    showFailure(lastError);
                    return;
                }
                if (loading && sliceChapter === want) {
                    return;
                }
                loading = true;
                const seq = ++loadSeq;
                try {
                    const next = await Promise.race([
                        ctx.store.loadAs('foreshadow', { chapter: want, force }),
                        timeoutAfter(8000, '取伏笔账超时'),
                    ]);
                    if (seq !== loadSeq) {
                        return;
                    }
                    slice = next;
                    sliceChapter = want;
                    lastError = '';
                    paint();
                } catch (error) {
                    if (seq !== loadSeq) {
                        return;
                    }
                    const message = error instanceof Error ? error.message : String(error);
                    slice = null;
                    sliceChapter = want;
                    lastError = message;
                    // 缺件单独说人话（服务端仍回 404·不改写回协议）：这一章还没开过账，不是读链坏了。
                    // 屏上只给中文状态，不把登记名与盘上路径顶到负责人面前。
                    if (message.includes('数据件不存在')) {
                        showFailure(`${want} 还没有伏笔账（建新书会自动起一份·已有的章在这一屏上立起来）`, {
                            label: '给这一章立个空账',
                            tip: '落一份空的伏笔件（与建书·建章种的同一把尺）·落完就能在这一屏翻状态',
                            run: () => void seedLedger(),
                        });
                        ctx.notify(`${want} 还没有伏笔账·要落条目让创作会话写·要空账按失败条上那个钮`, 'warn');
                    } else {
                        showFailure(message);
                        ctx.notify(message, 'error');
                    }
                } finally {
                    if (seq === loadSeq) {
                        loading = false;
                    }
                }
            }

            const onKey = (event: KeyboardEvent): void => {
                if (event.key === 'Escape') {
                    closeInlineEdit();
                }
            };
            ctx.scope().listen(document, 'keydown', onKey);

            // 切片绑定：这一片变了就重取重画（取数/失效/过期丢弃归 bindSlice）。
            // 保留原有的「失败过就不再自愈」闸：这一章已经试过且还红着，就停在失败的原话上。
            const binding = bindSlice(ctx.store, 'foreshadow', {
                options: () => ({ chapter, force: true }),
                render: (next) => {
                    slice = next;
                    sliceChapter = chapter;
                    lastError = '';
                    paint();
                },
                onError: (error) => {
                    lastError = error instanceof Error ? error.message : String(error);
                    showFailure(lastError);
                },
            });
            void binding;
            const onChapter = ctx.chapter.onChanged((next) => {
                chapter = next;
                void load(true);
            });
            void (async () => {
                try {
                    chapter = await resolveChapter(ctx.store, 'foreshadow', ctx.chapter);
                } catch (error) {
                    ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                    return;
                }
                await load(true);
            })();
            panel.unmount = () => {
                closeInlineEdit();
                binding.dispose();
                onChapter();
            };
        },
    };

    return panel;
}
