/** 通用小对话框＝旧 `tools/web/99b-layer.js:2888-2915` 的 `mkDialog()`（纸墨卡片·回车即确认·点遮罩关闭）——新拍／新段这类「先给一句话」的入口共用。
 *  口径：类名照旧（`.mkmask`›`.mkdlg`（`h3`＋`.mk-sub`＋`input.mk-in`＋`.mk-acts`›`.act.mk-no`／`.act.pri.mk-ok`））·样式全在逐字节件 `legacy-2.css:114-122`；
 *        `onOk` 回 false＝这一笔没成（框留着·报错由调用侧自己显性报）。
 *  限制：旧版那一格草稿位（`dkey`·填一半下次回来还在）新平台还没有草稿系统，这一件不带。 */
import { el } from '@ui/runtime/dom';
import * as mk from '@ui/design-system/mkDialog.css';

export interface MkDialogInput {
    title: string;
    sub?: string;
    value?: string;
    placeholder?: string;
    /** 确认钮的文字（旧默认「建立」·这类入口一般写「交给会话」）。 */
    ok?: string;
    /** 空提交时的提示（旧默认「先填一个名字」）。 */
    emptyTip?: string;
    /** 这一格允许空着确认（旧 `newParaDialog()` 的 placeholder 写着「（可选）先写一句开头」）：
     *  默认必填·不带这一条的入口（新拍这类）照旧拦下。 */
    allowEmpty?: boolean;
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    onOk(value: string): boolean | Promise<boolean>;
}

export function mkDialog(input: MkDialogInput): HTMLElement {
    const mask = el('div', { class: mk.mask });
    const box = el('div', { class: mk.box });
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', input.title);
    box.append(el('h3', { text: input.title }));
    const sub = input.sub ?? '';
    if (sub !== '') {
        box.append(el('div', { class: mk.sub, text: sub }));
    }
    const field = document.createElement('input');
    field.className = mk.field;
    field.type = 'text';
    field.value = input.value ?? '';
    field.placeholder = input.placeholder ?? '';
    field.maxLength = 40;
    const acts = el('div', { class: mk.acts });
    const no = el('button', { class: 'act mk-no', text: '取消' });
    no.setAttribute('type', 'button');
    const yes = el('button', { class: 'act pri mk-ok', text: input.ok ?? '建立' });
    yes.setAttribute('type', 'button');
    acts.append(no, yes);
    box.append(field, acts);
    mask.append(box);
    document.body.append(mask);

    function close(): void {
        mask.remove();
    }

    function go(): void {
        const value = field.value.trim();
        if (value === '' && input.allowEmpty !== true) {
            input.notify(input.emptyTip ?? '先填一个名字', 'warn');
            field.focus();
            return;
        }
        void Promise.resolve(input.onOk(value))
            .then((ok) => {
                if (ok !== false) {
                    close();
                }
            })
            .catch(() => {
                // 报错由 onOk 那一侧显性报（旧版也是这条口径：这里不再报第二遍）。
            });
    }

    no.addEventListener('click', close);
    yes.addEventListener('click', go);
    field.addEventListener('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Enter') {
            go();
        }
    });
    mask.addEventListener('mousedown', (event: MouseEvent) => {
        if (event.target === mask) {
            close();
        }
    });
    window.setTimeout(() => {
        field.focus();
        field.select();
    }, 60);
    return mask;
}
