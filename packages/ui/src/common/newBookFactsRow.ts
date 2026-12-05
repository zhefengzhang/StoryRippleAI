/** 建书卡片上多出来的三行＝**创作模式**（原创／二创／穿越／重生·中文值·负责人 2026-11-28 定：新增穿越与重生·值直接存中文）、
 *  **对标书籍**（二创指着的那本·书名＋本机那份书档）与**写作辅助材料**（负责人 2026-11-28 定：可选多本其他书档当参考·
 *  建书时自动拷进书目录·行里带角色 `辅助`）。
 *  使用时机：`common/newBookCard.ts` 把这三行拼进右栏；建书那笔把选中的值带给服务端，
 *            服务端随书目里新建的那一行落 `creationMode`／`benchmarks`（负责人 2026-11-26 定：每本书一份）。
 *  口径：路径不让人手打——点「选文件…」走 `POST /api/book` 的 `op:'pick'`（带 `pickKind: 'file'`·
 *        窗口在服务端弹·页面没有系统权限）；选了文件就把档名（去后缀）填进对标书名（可以改），路径留着；
 *        辅助材料可连点多次累加·点 chip 就掉（取消＝当没选·不是失败）。
 *  限制：选了「二创」却没给对标书籍＝这里拦一句（穿越／重生不强制对标·辅助材料不算对标）；
 *        这一行只显示与回填，不判路径在不在盘上（服务端那条建书链判）。 */
import { el } from '@ui/runtime/dom';
import { requestApi } from '@ui/common/requestApi';
import type { BenchmarkBook, CreationMode } from '@contracts';
import {
    areaField as cssAreaField,
    chip as cssChip,
    chips as cssChips,
    count as cssCount,
    field as cssField,
    pickBtn as cssPickBtn,
    required as cssRequired,
    seg as cssSeg,
    segBtn as cssSegBtn,
} from '@ui/common/newBookForm.css';

/** 卡片上摆的四档（中文值·与契约 `creationModeSchema` 同名单）。 */
const modeOptions: readonly CreationMode[] = ['原创', '二创', '穿越', '重生'];

export interface BookFacts {
    creationMode: CreationMode;
    benchmarks: BenchmarkBook[];
}

export interface BookFactsRow {
    /** 创作模式那一行。 */
    readonly modeRow: HTMLElement;
    /** 对标书籍那一行。 */
    readonly bookRow: HTMLElement;
    /** 写作辅助材料那一行（可多本）。 */
    readonly auxRow: HTMLElement;
    /** 现在选的是什么（随建书那笔送出去）。 */
    value(): BookFacts;
    /** 没填好时的原因（空串＝可以提交）。 */
    problem(): string;
}

/** 档名去掉后缀（`仙管所-对标.txt` → `仙管所-对标`）：填进对标书名那一格，人可以再改。 */
function baseOf(picked: string): string {
    const base = picked.split(/[\\/]/).pop() ?? picked;
    return base.replace(/\.[^.]+$/, '');
}

export function createBookFactsRow(deps: {
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
}): BookFactsRow {
    let mode: CreationMode = '原创';
    let pickedPath = '';
    /** 写作辅助材料（可多本）：档名＋本机路径·建书时服务端拷进书目录。 */
    const aux: { title: string; path: string }[] = [];

    const modeRow = el('div', { class: cssField });
    modeRow.append(el('span', { text: '创作模式 ' }));
    const seg = el('div', { class: cssSeg });
    seg.id = 'nbk-mode';
    modeRow.append(seg);

    const bookRow = el('div', { class: cssField });
    const bookLabel = el('span', { text: '对标书籍 ' });
    const bookReq = el('b', { class: cssRequired, text: '*' });
    bookReq.hidden = true;
    bookLabel.append(bookReq);
    bookRow.append(bookLabel);
    const input = document.createElement('input');
    input.className = 'inl';
    input.id = 'nbk-bm';
    input.type = 'text';
    input.maxLength = 60;
    input.placeholder = '对标的那本书叫什么（二创才要填）';
    input.autocomplete = 'off';
    const fileBtn = document.createElement('button');
    fileBtn.className = cssPickBtn;
    fileBtn.type = 'button';
    fileBtn.textContent = '选文件…';
    fileBtn.id = 'nbk-bmpick';
    fileBtn.title = '打开系统文件窗口，挑本机一份书档（不用手打路径）';
    const where = el('em', { class: cssCount });
    where.id = 'nbk-bmpath';
    bookRow.append(input, fileBtn, where);

    // 写作辅助材料那一行：可连点多次累加·chip 点一下就掉。
    const auxRow = el('div', { class: `${cssField} ${cssAreaField}` });
    auxRow.append(el('span', { text: '写作辅助材料 ' }));
    const auxBtn = document.createElement('button');
    auxBtn.className = cssPickBtn;
    auxBtn.type = 'button';
    auxBtn.textContent = '选文件…';
    auxBtn.id = 'nbk-auxpick';
    auxBtn.title = '打开系统文件窗口·可连选多本（其他书的抄读件／设定档／大纲这类）';
    const auxHint = el('em', { class: cssCount, text: '可不填·选了建书时自动拷进书目录' });
    auxRow.append(auxBtn, auxHint);
    const auxList = el('div', { class: cssChips });
    auxList.id = 'nbk-auxlist';
    auxRow.append(auxList);

    function paintMode(): void {
        // 必填标记与提示文字跟着创作模式走（负责人 2026-11-26 报：选二创时这一格没变成必填、屏上也没说出来）。
        // 穿越／重生不强制对标（只有二创要指着另一本书写）。
        bookReq.hidden = mode !== '二创';
        input.placeholder = mode === '二创' ? '二创必填：对标的那本书叫什么' : '对标的那本书叫什么（这一档可不填）';
        if (pickedPath === '') {
            where.textContent = mode === '二创' ? '二创必填：填书名或选本机那份书档' : '这一档可不填';
        }
        seg.replaceChildren(
            ...modeOptions.map((key) => {
                const on = mode === key;
                const b = el('button', { class: `${cssSegBtn}${on ? ' on' : ''}`, text: key });
                b.setAttribute('type', 'button');
                b.dataset.nbmode = key;
                b.setAttribute('aria-pressed', String(on));
                return b;
            })
        );
    }

    modeRow.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const hit = target.closest<HTMLElement>('button[data-nbmode]');
        if (hit === null) {
            return;
        }
        const picked = hit.dataset.nbmode as CreationMode;
        mode = modeOptions.includes(picked) ? picked : '原创';
        paintMode();
    });

    async function pickFile(btn: HTMLButtonElement, onPicked: (absPath: string) => void): Promise<void> {
        btn.disabled = true;
        const before = btn.textContent;
        btn.textContent = '选择中…';
        try {
            const out = await requestApi('POST /api/book', { op: 'pick', pickKind: 'file' });
            if (out.pickError !== '') {
                deps.notify(out.pickError, 'warn');
            }
            if (out.picked !== '') {
                onPicked(out.picked);
            }
        } catch (error) {
            deps.notify(error instanceof Error ? error.message : String(error), 'warn');
        } finally {
            btn.disabled = false;
            if (btn.textContent === '选择中…') {
                btn.textContent = before;
            }
        }
    }

    /** 辅助材料那一排 chip（点一下就掉）。 */
    function paintAux(): void {
        auxList.replaceChildren(
            ...aux.map((one, index) => {
                const chip = el('button', { class: `${cssChip} on`, text: `${one.title} ✕` });
                chip.setAttribute('type', 'button');
                chip.dataset.auxrm = String(index);
                chip.title = '点掉这一本辅助材料';
                return chip;
            })
        );
        auxHint.textContent =
            aux.length === 0 ? '可不填·选了建书时自动拷进书目录' : `已选 ${aux.length} 本·建书时自动拷进书目录`;
    }

    fileBtn.addEventListener(
        'click',
        () =>
            void pickFile(fileBtn, (absPath) => {
                pickedPath = absPath;
                if (input.value.trim() === '') {
                    input.value = baseOf(pickedPath);
                }
                where.textContent = baseOf(pickedPath);
                fileBtn.textContent = '重选…';
            })
    );
    auxBtn.addEventListener(
        'click',
        () =>
            void pickFile(auxBtn, (absPath) => {
                aux.push({ title: baseOf(absPath), path: absPath });
                paintAux();
            })
    );
    auxRow.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const hit = target.closest<HTMLElement>('[data-auxrm]');
        if (hit !== null) {
            const index = Number(hit.dataset.auxrm);
            if (Number.isInteger(index) && index >= 0 && index < aux.length) {
                aux.splice(index, 1);
                paintAux();
            }
        }
    });
    paintMode();
    paintAux();

    function value(): BookFacts {
        const title = input.value.trim();
        const auto = pickedPath === '' ? '' : baseOf(pickedPath);
        const name = title === '' ? auto : title;
        const benchmarks: BenchmarkBook[] = [];
        if (name !== '') {
            benchmarks.push({ title: name, path: pickedPath, role: '对标' });
        }
        for (const one of aux) {
            benchmarks.push({ title: one.title, path: one.path, role: '辅助' });
        }
        return { creationMode: mode, benchmarks };
    }

    function problem(): string {
        if (mode === '二创' && !value().benchmarks.some((one) => one.role === '对标')) {
            return '选了「二创」得说对标哪本书——填个书名，或挑本机那份书档（辅助材料不算对标）';
        }
        return '';
    }

    return { modeRow, bookRow, auxRow, value, problem };
}
