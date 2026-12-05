/** 建书卡片里的「目录」那一行＝真系统文件夹窗口选出来的**父目录**（不让用户手打路径）。
 *  使用时机：新建作品卡片（`common/newBookCard.ts` 把它那一行拼进右栏）·点「选择…」→ 走 `POST /api/book`
 *            的 `op:'pick'`（服务端弹系统窗口·页面没有系统权限）→ 选中的绝对路径回填到只读输入框。
 *  口径：选的是**父目录**·书目录建在它下面·以书名命名（负责人 2026-11-26 判：选了目录就该看见一个以书名命名的文件夹）；
 *        不选＝父目录是项目内的 `books`（书目录 `books/<书名>`·旧口径）。
 *  限制：这一行只显示与回填·不自己校验路径（在项目里还是在工作区之外·都由服务端那条建书链判）；
 *        取消＝框里保持原样·不当错误（用户没选就是没选·不是失败）；弹窗起不来＝显性报错·不静默。
 *        macOS 这一版服务端明确回「不支持」（负责人 2026-11-26 判：先不做 macOS）。 */
import { el } from '@ui/runtime/dom';
import { requestApi } from '@ui/common/requestApi';
import {
    count as cssCount,
    field as cssField,
    pickBtn as cssPickBtn,
    required as cssRequired,
} from '@ui/common/newBookForm.css';

/** 这一行的外框（与卡片里其它单行输入同一排版：`78px | 输入 | 右侧位`）。 */
export interface DirRow {
    readonly row: HTMLElement;
    /** 只读输入框：装选中的父目录（空＝默认用项目内的 `books`）。 */
    readonly input: HTMLInputElement;
    /** 弹系统文件夹窗口（服务端起窗·页面只发一笔）。 */
    pick(): Promise<void>;
}

/** 目录这一行：标签＋只读框＋「选择…」钮。`notify`＝把出错的理由说出来（禁静默）。 */
export function createDirRow(deps: { notify(message: string, level?: 'info' | 'warn' | 'error'): void }): DirRow {
    const row = el('div', { class: cssField });
    const label = document.createElement('span');
    label.textContent = '目录 ';
    label.append(el('b', { class: cssRequired, text: '*' }));
    row.append(label);

    const input = document.createElement('input');
    input.className = 'inl';
    input.id = 'nbk-dir';
    input.type = 'text';
    input.readOnly = true;
    input.maxLength = 260;
    input.placeholder = '点右边「选择…」挑一个文件夹';
    input.title = '这本书要有个存放处：选一个文件夹·书目录会以书名命名建在它下面（可以选到工作区之外）';
    row.append(input);

    const button = document.createElement('button');
    button.className = cssPickBtn;
    button.type = 'button';
    button.id = 'nbk-dirpick';
    button.textContent = '选择…';
    button.title = '打开系统文件夹窗口挑一个父目录（可以当场新建一个）';
    const dirHint = el('em', { class: cssCount, text: '必填' });
    row.append(button, dirHint);

    const pick = async (): Promise<void> => {
        button.disabled = true;
        const before = button.textContent;
        button.textContent = '选择中…';
        try {
            const result = await requestApi('POST /api/book', { op: 'pick' });
            if (result.pickError !== '') {
                deps.notify(result.pickError, 'warn');
                return;
            }
            if (result.picked === '') {
                // 用户取消了：框里保持原样（不是错误·不当错误报出去）。
                return;
            }
            input.value = result.picked;
            deps.notify(`目录选好了：书会建在 ${result.picked} 下面`, 'info');
        } catch (error) {
            deps.notify(error instanceof Error ? error.message : String(error), 'error');
        } finally {
            button.disabled = false;
            button.textContent = before;
        }
    };

    button.addEventListener('click', () => {
        void pick();
    });

    return { row, input, pick };
}
