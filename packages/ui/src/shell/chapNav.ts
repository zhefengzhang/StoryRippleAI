/** 左栏章表＝旧平台 `#nav`（真源 `tools/web/00-core.js:137-149`·DOM 照它）。
 *  使用时机：壳装配时挂进 `#nav`；章的读数走 `chapterstatus` 切片（章序按章号升序·与旧章表一致）。
 *  限制：只呈读数与切章入口；「下一处未结」的落点由壳定（批注收进右栏前＝进「批注」屏筛）。 */
import type { ChapterStatusRow } from '@contracts';
import { sortChapters } from '@ui/common/cells';
import type { UiContext } from '@ui/common/panelSlot';

export interface ChapNav {
    /** 取一章读数并重画（壳在启动与切片失效时调）。 */
    refresh(): Promise<void>;
    /** 只把当前章那一行点亮（换章不重取数）。 */
    markActive(): void;
    /** 全库未收口批注合计（顶栏那一枚「待处理批注」胶囊要用）。 */
    openTotal(): number;
    rows(): readonly ChapterStatusRow[];
}

/** 短名照旧 `00-core.js:141`：`name.replace(/第|章/g, '')`（全局剔「第」「章」两字·序章就剩空）。 */
function shortName(chapter: string): string {
    return chapter.replace(/第|章/g, '');
}

/** 状态词（负责人 2026-12 十一歩口径）：入档优先→已写→设计态（旧流程遗留章）→未落笔。
 *  旧判序「设计态优先」作废：新流程里剧情件是第⑪步入档后才生成的记录，先判设计会把已入档的章标回设计态。 */
function stageOf(row: ChapterStatusRow): string {
    if (row.archived > 0) {
        return '入档';
    }
    if (row.paras > 0) {
        return '已写';
    }
    if (row.files.design) {
        return '设计态';
    }
    return '未落笔';
}

export function createChapNav(ctx: UiContext, onJumpNext?: () => void): ChapNav {
    const host = document.getElementById('nav');
    let rows: readonly ChapterStatusRow[] = [];

    function paint(): void {
        if (host === null) {
            return;
        }
        host.replaceChildren();
        const title = document.createElement('h4');
        title.textContent = '章';
        host.append(title);
        for (const row of sortChapters(rows, (item) => item.chapter)) {
            const line = document.createElement('div');
            line.className = `chap${row.chapter === ctx.chapter.current() ? ' on' : ''}`;
            line.dataset.ch = row.chapter;
            const num = document.createElement('span');
            num.className = 'n';
            num.textContent = shortName(row.chapter);
            const stage = document.createElement('span');
            stage.className = 'stage';
            stage.textContent = stageOf(row);
            line.append(num, document.createTextNode(row.chapter), stage);
            if (row.openNotes > 0) {
                const cnt = document.createElement('span');
                cnt.className = 'cnt';
                cnt.textContent = String(row.openNotes);
                line.append(cnt);
            }
            line.title = `${row.chapter} · ${stageOf(row)} · 段 ${row.paras} · 拍 ${row.beats}`;
            line.addEventListener('click', () => {
                if (row.chapter !== ctx.chapter.current()) {
                    ctx.chapter.set(row.chapter);
                }
                markActive();
            });
            host.append(line);
        }
        const jump = document.createElement('button');
        jump.type = 'button';
        jump.className = 'act jump';
        jump.id = 'jumpnext';
        jump.textContent = '下一处未结';
        jump.title = '跳到下一条未收口批注（旧平台 `J`）';
        jump.addEventListener('click', () => {
            onJumpNext?.();
        });
        host.append(jump);
        const grp = document.createElement('div');
        grp.className = 'grp';
        const legend = document.createElement('h4');
        legend.textContent = '创作流程十一歩';
        const box = document.createElement('div');
        box.className = 'legend';
        for (const line of [
            '① 创作世界观 → ② 验收世界观 → ③ 偏好迭代',
            '④ 创作骨架 → ⑤ 选型验收骨架 → ⑥ 偏好迭代',
            '⑦ 创作正文 → ⑧ 验收正文 → ⑨ 偏好迭代',
            '⑩ 入档回改设计件 → ⑪ 生成章节剧情',
        ]) {
            const row = document.createElement('div');
            row.textContent = line;
            box.append(row);
        }
        grp.append(legend, box);
        host.append(grp);
    }

    function markActive(): void {
        if (host === null) {
            return;
        }
        for (const line of Array.from(host.querySelectorAll<HTMLElement>('.chap'))) {
            line.classList.toggle('on', line.dataset.ch === ctx.chapter.current());
        }
    }

    return {
        markActive,
        rows: () => rows,
        openTotal: () => rows.reduce((sum, row) => sum + row.openNotes, 0),
        refresh: async () => {
            try {
                const slice = await ctx.store.loadAs('chapterstatus');
                // 切片按章号降序回来，旧章表是从第 1 章往下排（同一份读数·只是顺序）。
                rows = [...slice.rows].reverse();
            } catch (error) {
                if (host !== null) {
                    host.replaceChildren();
                    const why = document.createElement('span');
                    why.className = 'rail-empty';
                    why.textContent = `章表取不到读数：${error instanceof Error ? error.message : String(error)}`;
                    host.append(why);
                }
                return;
            }
            paint();
        },
    };
}
