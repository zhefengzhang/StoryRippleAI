/** 建书卡片上多出来的两行＝**创作模式**（原创／二创／穿越／重生·中文值·负责人 2026-11-28 定：新增穿越与重生·值直接存中文）与**对标书籍**（书名＋本机那份书档）。
 *  使用时机：`common/newBookCard.ts` 把这两行拼进右栏；建书那笔把选中的值带给服务端，
 *            服务端随书目里新建的那一行落 `creationMode`／`benchmarks`（负责人 2026-11-26 定：每本书一份）。
 *  口径：路径不让人手打——点「选文件…」走 `POST /api/book` 的 `op:'pick'`（带 `pickKind: 'file'`·
 *        窗口在服务端弹·页面没有系统权限）；选了文件就把档名（去后缀）填进对标书名（可以改），路径留着；
 *        取消＝当没选（不是失败）。
 *  限制：选了「二创」却没给对标书籍＝这里拦一句（穿越／重生不强制对标）；
 *        这一行只显示与回填，不判路径在不在盘上（服务端那条建书链判）。 */
import { el } from '@ui/common/cells';
import { requestApi } from '@ui/common/requestApi';
import type { CreationMode } from '@contracts';

/** 卡片上摆的四档（中文值·与契约 `creationModeSchema` 同名单）。 */
const modeOptions: readonly CreationMode[] = ['原创', '二创', '穿越', '重生'];

export interface BookFacts {
    creationMode: CreationMode;
    benchmarks: { title: string; path: string }[];
}

export interface BookFactsRow {
    /** 创作模式那一行。 */
    readonly modeRow: HTMLElement;
    /** 对标书籍那一行。 */
    readonly bookRow: HTMLElement;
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

    const modeRow = el('div', 'nbk-f');
    modeRow.append(el('span', null, '创作模式 '));
    const seg = el('div', 'nbk-seg');
    seg.id = 'nbk-mode';
    modeRow.append(seg);

    const bookRow = el('div', 'nbk-f');
    const bookLabel = el('span', null, '对标书籍 ');
    const bookReq = el('b', 'nbk-req', '*');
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
    fileBtn.className = 'act stbtn';
    fileBtn.type = 'button';
    fileBtn.textContent = '选文件…';
    fileBtn.id = 'nbk-bmpick';
    fileBtn.title = '打开系统文件窗口，挑本机一份书档（不用手打路径）';
    const where = el('em', 'nbk-count', '');
    where.id = 'nbk-bmpath';
    bookRow.append(input, fileBtn, where);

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
                const b = el('button', `nbk-sb${on ? ' on' : ''}`, key);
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

    async function pickFile(): Promise<void> {
        fileBtn.disabled = true;
        const before = fileBtn.textContent;
        fileBtn.textContent = '选择中…';
        try {
            const out = await requestApi('POST /api/book', { op: 'pick', pickKind: 'file' });
            if (out.pickError !== '') {
                deps.notify(out.pickError, 'warn');
            }
            if (out.picked !== '') {
                pickedPath = out.picked;
                if (input.value.trim() === '') {
                    input.value = baseOf(pickedPath);
                }
                where.textContent = baseOf(pickedPath);
                fileBtn.textContent = '重选…';
            }
        } catch (error) {
            deps.notify(error instanceof Error ? error.message : String(error), 'warn');
        } finally {
            fileBtn.disabled = false;
            if (fileBtn.textContent === '选择中…') {
                fileBtn.textContent = before;
            }
        }
    }

    fileBtn.addEventListener('click', () => void pickFile());
    paintMode();

    function value(): BookFacts {
        const title = input.value.trim();
        const auto = pickedPath === '' ? '' : baseOf(pickedPath);
        const name = title === '' ? auto : title;
        return {
            creationMode: mode,
            benchmarks: name === '' ? [] : [{ title: name, path: pickedPath }],
        };
    }

    function problem(): string {
        if (mode === '二创' && value().benchmarks.length === 0) {
            return '选了「二创」得说对标哪本书——填个书名，或挑本机那份书档';
        }
        return '';
    }

    return { modeRow, bookRow, value, problem };
}
