/** 工作台选章条（旧 `paintChaps()` 同构·真源 `tools/web/99b-layer.js:1334-1365`）。
 *  使用时机：台面屏的 `.winhead.desk-head` 里只放这一条（旧版台面没有 h2 标题）。
 *  口径：章的状态点四类＝设计态／已入档／已写正文／未落笔（旧 `cchip <st>`）；
 *        章名在条上只留号（序章＝「序」·其余去掉「第」「章」）；当前章加 `on` 并把条滚到中间；
 *        竖轮当横轮用（旧版同一处理·滚到头交回页面）；
 *        「＋ 新章」直建（`POST /api/chapter`·落章级六件·章名自动排下一个号）——旧「把建章请求交给创作会话」那条已删（负责人 2026-11-26 定）。 */
import type { ChapterStatusRow } from '@contracts';
import type { PanelModule } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { sortChapters } from '@ui/common/cells';

/** 这一模块用的写回口（面板登记在 `deskPanel.ts`·这里声明给自己对账：谁写哪个口从登记表可读）。 */
export const chapStripWrites: Pick<PanelModule, 'writes'> = { writes: ['POST /api/chapter'] };

export interface ChapStripHandlers {
    pick(chapter: string): void;
    /** 旧「建章请求交给会话」那一格：已不再被调（建章走直建）·留着只为不动面板接线。 */
    newChapter?: () => void;
}

/** 旧 `paintChaps()`（`99b-layer.js:1338`）的四类状态·**判序照旧**：设计态优先→已入档→已写正文→未落笔。 */
function stageClass(row: ChapterStatusRow): string {
    if (row.files.design) {
        return 'design';
    }
    if (row.flowArchived) {
        return 'arch';
    }
    if (row.files.body) {
        return 'written';
    }
    return 'none';
}

function stageWord(row: ChapterStatusRow): string {
    const st = stageClass(row);
    return st === 'design' ? '设计态' : st === 'arch' ? '已入档' : st === 'written' ? '已写正文' : '未落笔';
}

/** 条上的短标签（旧 `c.name === '序章' ? '序' : c.name.replace(/第|章/g,'')`）。 */
function shortName(chapter: string): string {
    return chapter === '序章' ? '序' : chapter.replace(/第|章/g, '');
}

export function createChapStrip(
    host: HTMLElement,
    handlers: ChapStripHandlers
): { render(rows: ChapterStatusRow[], current: string): void; center(): void } {
    host.className = 'chapstrip';
    host.id = 'd-chaps';
    host.setAttribute('role', 'tablist');
    host.setAttribute('aria-label', '选章');

    let wired = false;

    function wire(): void {
        if (wired) {
            return;
        }
        wired = true;
        host.addEventListener('click', (event) => {
            const target = event.target as HTMLElement;
            const chip = target.closest<HTMLElement>('.cchip');
            if (chip === null) {
                return;
            }
            if (chip.id === 'd-newchap') {
                if (chip instanceof HTMLButtonElement) {
                    void createNextChapter(chip);
                }
                return;
            }
            const name = chip.dataset.ch ?? '';
            if (name !== '') {
                handlers.pick(name);
            }
        });
        // 竖轮当横轮：这条是横向的，鼠标竖着滚也走它（旧版同一处理·滚到头交回页面）。
        host.addEventListener(
            'wheel',
            (event) => {
                const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
                const max = host.scrollWidth - host.clientWidth;
                if (delta === 0 || max <= 0) {
                    return;
                }
                const to = Math.max(0, Math.min(max, host.scrollLeft + delta));
                if (to !== host.scrollLeft) {
                    host.scrollLeft = to;
                    event.preventDefault();
                }
            },
            { passive: false }
        );
    }

    /** 「＋ 新章」直建：落六件后把当前章切到新那一章（章轨与台面随切片事件重取）；
     *  失败就在钮上显一句短话并把原因挂到 `title`（屏上显性报错·不静默）。 */
    async function createNextChapter(buttonEl: HTMLButtonElement): Promise<void> {
        const label = buttonEl.textContent ?? '＋ 新章';
        const tip = buttonEl.title;
        buttonEl.disabled = true;
        try {
            const out = await requestApi('POST /api/chapter', { rev: '', force: false });
            handlers.pick(out.chapter);
        } catch (error) {
            buttonEl.textContent = '建章没成';
            buttonEl.title = error instanceof Error ? error.message : String(error);
            window.setTimeout(() => {
                buttonEl.textContent = label;
                buttonEl.title = tip;
            }, 4000);
        } finally {
            buttonEl.disabled = false;
        }
    }

    function render(rows: ChapterStatusRow[], current: string): void {
        wire();
        const parts: string[] = ordered(rows).map((row) => {
            return (
                `<button class="cchip ${stageClass(row)}${row.chapter === current ? ' on' : ''}" data-ch="${row.chapter}" type="button" ` +
                `title="${row.chapter} · ${stageWord(row)}"><span class="cdot"></span>${shortName(row.chapter)}</button>`
            );
        });
        const nextName = nextChapterName(rows);
        parts.push(
            `<button class="cchip newchap" id="d-newchap" type="button" title="新建 ${nextName}">＋ 新章</button>`
        );
        host.innerHTML = parts.join('');
        center();
        if (host.clientWidth === 0) {
            // 开屏那一下面板还没接到 `#stage`（宽度量不到·`offsetLeft` 全是 0）→ 下一帧再居中一次。
            requestAnimationFrame(center);
        }
    }

    /** 把当前章那枚居中（只滚这条自己·不用 `scrollIntoView`·它会把祖先也横向滚走·旧 `99b-layer.js:1364` 同口径）。 */
    function center(): void {
        const on = host.querySelector<HTMLElement>('.cchip.on');
        if (on === null || host.clientWidth === 0) {
            return;
        }
        host.scrollLeft = Math.max(0, on.offsetLeft - host.clientWidth / 2 + on.offsetWidth / 2);
    }

    return { render, center };
}

/** 章条里的顺序＝旧版那一排（序章→第1章→…升序）·不按章况切片的降序摆（共用口径在 `common/cells`）。 */
function ordered(rows: readonly ChapterStatusRow[]): ChapterStatusRow[] {
    return sortChapters(rows, (row) => row.chapter);
}

/** 下一枚章号（旧 `nextChapName()`：现有最大章号＋1）。 */
function nextChapterName(rows: readonly ChapterStatusRow[]): string {
    let max = 0;
    for (const row of rows) {
        const hit = /^第(\d+)章$/.exec(row.chapter);
        if (hit !== null && Number(hit[1]) > max) {
            max = Number(hit[1]);
        }
    }
    return `第${max + 1}章`;
}
