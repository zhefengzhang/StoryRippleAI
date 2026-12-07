/** 偏好屏＝`章节创作偏好.json` 的卡片墙（旧 `tools/web/45-prefs.js:103-128`）：
 *  `#body` 里一个 `.cols.prefs`，每节一张 `.panel.pcard`（`.pch`＝序号徽标＋节名＋条数 chip／`.pcb`＝前四行预览＋`… 共 N 条`／`.pcf`＝「点开看全文 ›」），
 *  点卡开抽屉（`prefsSheet.ts`）。屏头两枚胶囊＝旧 `00-core.js:209` 的「节 N」与「条 M」（M＝各节条目数之和：表格按行、文字按一块一条）。
 *  序号与节名照旧基线的拆法：`^([一二三四五六七八九十]+)、\s*(.*)$`，拆不出就用序号。
 *  限制：写回接了真口：`POST /api/prefs` 按块写（每块各带现值指纹·旧基线那套整文件重写不搬·台账 §4 D 那一条已落）。
 *  新增流程（负责人 2026-11-28 定）：屏上一枚「＋ 新节」（空的这一档也给一枚「＋ 加第一节」）·点开某一节后「＋ 在这一节加一条」；
 *  两笔都先重取再写（拿件里原物追加·不拿页面副本）·实现在 `prefsWrites.ts`。
 *  数据口径：`t:'list'` 的块现在走切片的 `kind:'list'` ＋ `items`（台账 §6 第 5 条·负责人已批）——
 *  九节里两节是 list（造物纪律 11 条、梗概与台本写法纪律 10 条），卡面预览与「条 M」靠它们才对得上旧基线的 185。 */
import type { PrefBlockView, PrefsSlice, PrefSectionView } from '@contracts';
import { mkDialog } from '@ui/common/mkDialog';
import { timeoutAfter } from '@ui/common/fetchFailure';
import { renderPlainInline } from '@ui/common/plainTextDoc';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { addPrefsSection } from '@ui/prefs/prefsWrites';
import { createPrefsSheet } from '@ui/prefs/prefsSheet';
import * as view from '@ui/prefs/prefsView.css';
import * as ds from '@ui/design-system/pill.css';

/** 一块里的条目数（旧 `drawPrefs` 里那一串 reduce 的对应：表格按行、列表按项、其余按一块一条）。 */
function blockCount(block: PrefBlockView): number {
    if (block.kind === 'table') {
        return block.rows.length;
    }
    if (block.kind === 'list') {
        return block.items.length;
    }
    return 1;
}

function sectionCount(blocks: readonly PrefBlockView[]): number {
    return blocks.reduce((sum, block) => sum + blockCount(block), 0);
}

/** 一段卡面预览文字：去掉块首那些排版记号（`>` 引用、`- ` 列表、`#` 标题），把换行折成空格。
 *  卡面只到行内那一层（记号按字面显示、不再解析），块首的记号留着只会让卡面读成“源码”。 */
function previewText(raw: string): string {
    return raw
        .split('\n')
        .map((line) => line.replace(/^\s*(?:>\s*|[-*+]\s+|#{1,4}\s*)/, '').trim())
        .filter((line) => line !== '')
        .join(' ');
}

/** 卡面预览行（表格取整行、列表取项、文字块取那一段正文——一条文字就是一个「条」，不进预览会让整张卡空着）。
 *  行数与行高都由 CSS 截（`.pfrow` 的 line-clamp），这里只决定取哪几行。 */
function previewRows(blocks: readonly PrefBlockView[], max: number): string[] {
    const out: string[] = [];
    for (const block of blocks) {
        if (block.kind === 'table') {
            for (const row of block.rows) {
                const line = previewText(row.filter((cell) => cell.trim() !== '').join('　'));
                if (line !== '') {
                    out.push(line);
                }
            }
        } else if (block.kind === 'list') {
            for (const item of block.items) {
                const line = previewText(item);
                if (line !== '') {
                    out.push(line);
                }
            }
        } else {
            const line = previewText(block.text);
            if (line !== '') {
                out.push(line);
            }
        }
        if (out.length >= max) {
            break;
        }
    }
    return out.slice(0, max);
}

const numeralRe = /^([一二三四五六七八九十]+)、\s*(.*)$/;

function cardNode(section: PrefSectionView, index: number, onOpen: () => void): HTMLElement {
    const n = sectionCount(section.blocks);
    const found = numeralRe.exec(section.title);
    const num = found?.[1] ?? String(index + 1);
    const name = found?.[2] ?? section.title;
    const card = document.createElement('div');
    card.className = `panel ${view.card}`;
    card.dataset.sec = String(index);
    card.title = '点开看全文';
    // 可点就得能键盘到（卡面不是一个原生钮，得自己把语义补上）。
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${name}（${n} 条）·点开看全文`);
    card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpen();
        }
    });
    const pch = document.createElement('div');
    pch.className = view.cardHead;
    pch.append(
        Object.assign(document.createElement('span'), { className: view.cardNum, textContent: num }),
        Object.assign(document.createElement('b'), { textContent: name }),
        Object.assign(document.createElement('span'), { className: 'chip', textContent: `${n} 条` })
    );
    const pcb = document.createElement('div');
    pcb.className = view.cardBody;
    const prev = previewRows(section.blocks, 3);
    for (const line of prev) {
        const row = Object.assign(document.createElement('div'), { className: view.cardRow });
        renderPlainInline(row, line);
        pcb.append(row);
    }
    if (n > prev.length) {
        pcb.append(
            Object.assign(document.createElement('div'), { className: view.cardMore, textContent: `… 共 ${n} 条` })
        );
    }
    card.append(
        pch,
        pcb,
        Object.assign(document.createElement('div'), { className: view.cardFoot, textContent: '点开看全文 ›' })
    );
    card.addEventListener('click', onOpen);
    return card;
}

export function createPrefsPanel(): PanelModule {
    let slice: PrefsSlice | null = null;

    const panel: PanelModule = {
        id: 'prefs',
        surface: 'content',
        title: '偏好',
        slices: ['prefs'],
        writes: ['POST /api/prefs'],

        mount(host: HTMLElement, ctx: UiContext): void {
            const sheet = createPrefsSheet(ctx, () => void refresh());
            document.body.append(sheet.element);

            /** 「＋ 新节」：先给一句节名（旧 `mkDialog` 那张小卡·回车即确认）·写成后重取重画。 */
            function openNewSection(): void {
                document.body.append(
                    mkDialog({
                        title: '加一节偏好',
                        sub: '节名就是卡片上那一行·之后点开它一条条加',
                        placeholder: '例如：五、落笔偏好',
                        ok: '建立',
                        emptyTip: '先给这一节起个名',
                        notify: (message, level) => ctx.notify(message, level),
                        onOk: (value) =>
                            addPrefsSection({ ctx, onAdded: () => void refresh(), anchor: () => host }, value),
                    })
                );
            }

            /** 屏头那一排控制（只一枚新增钮·样式全吃现成的 `.act`）。 */
            function controlBar(): HTMLElement {
                const bar = document.createElement('div');
                bar.style.padding = 'var(--s3) var(--s4) 0';
                const btn = document.createElement('button');
                btn.className = 'act';
                btn.type = 'button';
                btn.id = 'pf-addsec';
                btn.textContent = slice !== null && slice.sections.length === 0 ? '＋ 加第一节' : '＋ 新节';
                btn.title = '加一节偏好（先给节名·之后点开这一节加条目）';
                btn.addEventListener('click', openNewSection);
                bar.append(btn);
                return bar;
            }

            function paint(): void {
                if (slice === null) {
                    return;
                }
                const stat = ctx.statHost();
                if (stat !== null) {
                    const total = slice.sections.reduce((sum, section) => sum + sectionCount(section.blocks), 0);
                    stat.innerHTML = `<span class="${ds.pill}">节 <b id="pfcnt">0</b></span><span class="${ds.pill}">条 <b id="pfcnt2">0</b></span>`;
                    const num1 = stat.querySelector<HTMLElement>('#pfcnt');
                    const num2 = stat.querySelector<HTMLElement>('#pfcnt2');
                    if (num1 !== null) {
                        num1.textContent = String(slice.sections.length);
                    }
                    if (num2 !== null) {
                        num2.textContent = String(total);
                    }
                }
                host.replaceChildren();
                host.append(controlBar());
                if (slice.sections.length === 0) {
                    host.append(
                        Object.assign(document.createElement('div'), {
                            className: 'empty',
                            textContent: '还没有读到偏好档（这一档不在位，或是空的）',
                        })
                    );
                    return;
                }
                const cols = document.createElement('div');
                cols.className = `cols ${view.wall}`;
                const file = { raw: slice.raw, rev: slice.rev, path: slice.file };
                slice.sections.forEach((section, index) => {
                    cols.append(
                        cardNode(section, index, () => sheet.open(section, slice?.sections ?? [], file, 'read'))
                    );
                });
                host.append(cols);
            }

            async function refresh(): Promise<void> {
                try {
                    slice = await Promise.race([
                        ctx.store.loadAs('prefs', { force: true }),
                        timeoutAfter(8000, '取偏好档超时'),
                    ]);
                    paint();
                } catch (error) {
                    const message = error instanceof Error ? error.message : String(error);
                    host.replaceChildren(
                        Object.assign(document.createElement('div'), { className: 'empty', textContent: message })
                    );
                    ctx.notify(message, 'error');
                }
            }

            const unsubscribe = ctx.store.subscribe('prefs', () => {
                void refresh();
            });
            paint();
            void refresh();

            panel.unmount = () => {
                unsubscribe();
                sheet.destroy();
            };
        },
    };

    return panel;
}
