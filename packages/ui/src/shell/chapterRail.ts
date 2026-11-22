/** 章轨＝顶栏下面那一行章号（状态点＋未结批注计数＋「＋ 新章」·旧平台章轨那一档）。
 *  使用时机：壳装配时建一个；每次挂屏后 `refresh()`（数据走 `GET /api/chapterstatus`·不另存第二份）。
 *  限制：这里只呈章级读数与切章，不取某一章的明细；点章只改共用章选择（面板靠订阅跟着换）。 */
import type { ChapterStatusRow } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';

export interface ChapterRail {
    readonly node: HTMLElement;
    /** 重取章级读数并重画（失败时在轨里写原因·不静默）。 */
    refresh(): Promise<void>;
    /** 只刷选中态（切章后立刻跟着框住·不再打一次网络）。 */
    markActive(): void;
}

/** 章的状态点：有正文段＝已写；只有设计件＝设计态；判定归档继承过＝入档；都没有＝未落笔。 */
function dotClass(row: ChapterStatusRow): string {
    if (row.archived > 0) {
        return 'dotst done';
    }
    if (row.paras > 0) {
        return 'dotst proc';
    }
    if (row.files.design) {
        return 'dotst todo';
    }
    return 'dotst rej';
}

function stageTitle(row: ChapterStatusRow): string {
    if (row.archived > 0) {
        return '入档（判定按设计件归档继承）';
    }
    if (row.paras > 0) {
        return `已写（正文 ${row.paras} 段·拍 ${row.beats}）`;
    }
    if (row.files.design) {
        return `设计态（拍 ${row.beats}·还没落笔）`;
    }
    return '未落笔（章件没在位）';
}

function shortName(chapter: string): string {
    return chapter.replace(/^第|章$/g, '');
}

export function createChapterRail(ctx: UiContext, onNewChapter?: () => void): ChapterRail {
    const node = document.createElement('nav');
    node.className = 'rail';
    node.setAttribute('aria-label', '章');
    let rows: ChapterStatusRow[] = [];

    function paint(): void {
        node.replaceChildren();
        // 章序按章号从小到大（旧章轨那一头是第 1 章·新平台的切片是降序回来，这里翻过来）。
        for (const row of [...rows].reverse()) {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `rail-chap${row.chapter === ctx.chapter.current() ? ' on' : ''}`;
            chip.dataset.chapter = row.chapter;
            chip.title = `${row.chapter} · ${stageTitle(row)}`;
            const dot = document.createElement('i');
            dot.className = dotClass(row);
            const name = document.createElement('span');
            name.textContent = shortName(row.chapter);
            chip.append(dot, name);
            if (row.openNotes > 0) {
                const cnt = document.createElement('em');
                cnt.className = 'rail-cnt';
                cnt.textContent = String(row.openNotes);
                cnt.title = `未收口批注 ${row.openNotes} 条`;
                chip.append(cnt);
            }
            chip.addEventListener('click', () => {
                if (row.chapter !== ctx.chapter.current()) {
                    ctx.chapter.set(row.chapter);
                }
                markActive();
            });
            node.append(chip);
        }
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'rail-chap rail-new';
        add.textContent = '＋ 新章';
        add.title =
            onNewChapter === undefined
                ? '建章链未接（这一版先在「会话请求」屏发起一条 `chap` 请求）'
                : '发起建章请求＝去「会话请求」屏填一条 `chap`';
        add.addEventListener('click', () => {
            onNewChapter?.();
        });
        node.append(add);
    }

    function markActive(): void {
        for (const chip of Array.from(node.querySelectorAll<HTMLElement>('.rail-chap'))) {
            chip.classList.toggle('on', chip.dataset.chapter === ctx.chapter.current());
        }
    }

    return {
        node,
        markActive,
        refresh: async () => {
            try {
                const slice = await ctx.store.loadAs('chapterstatus');
                rows = slice.rows;
            } catch (error) {
                node.replaceChildren();
                const why = document.createElement('span');
                why.className = 'rail-empty';
                why.textContent = `章轨取不到读数：${error instanceof Error ? error.message : String(error)}`;
                node.append(why);
                return;
            }
            paint();
        },
    };
}
