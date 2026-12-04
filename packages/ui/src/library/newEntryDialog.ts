/** 「新建一条」的弹窗＝世界观这类规则层加条目的唯一入口（负责人 2026-11-25：不要屏内那几排「加一条」。
 *  使用时机：`libraryFactPanel` 顶上那枚「＋ 新建世界观」；将来的标准库/规则库若要新建也能复用。
 *  限制：弹窗只管收三样（标题／内容／可见档）并调 `onSubmit`，不自己发请求；
 *        提交失败把错显示在弹窗里（不关窗、不丢已填的字）。 */
import type { UiContext } from '@ui/common/panelSlot';
import * as view from '@ui/library/libraryView.css';

export interface NewEntryValues {
    key: string;
    value: string;
    visibility: 'written' | 'author-only' | 'to-reveal' | 'undecided';
}

export interface NewEntryOptions {
    /** 弹窗标题（默认「新建一条」）。 */
    title?: string;
    /** 三个输入框的占位（世界观用「节号，如 §7」「这一节讲什么」）。 */
    keyPlaceholder?: string;
    valuePlaceholder?: string;
    /** 提交：抛错＝留在弹窗里显错。 */
    onSubmit(values: NewEntryValues): Promise<void>;
}

/** 打开弹窗（挂在 `document.body`·`Esc` 关·点遮罩关）。 */
export function openNewEntryDialog(ctx: UiContext, options: NewEntryOptions): void {
    const mask = document.createElement('div');
    mask.className = view.dialogMask;
    const box = document.createElement('div');
    box.className = view.dialogBox;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');

    const head = document.createElement('div');
    head.className = view.dialogHead;
    head.textContent = options.title ?? '新建一条';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'act';
    close.textContent = '✕';
    close.setAttribute('aria-label', '关闭');
    head.append(close);

    const field = (label: string, placeholder: string, multiline: boolean): HTMLInputElement | HTMLTextAreaElement => {
        const wrap = document.createElement('label');
        wrap.className = view.dialogRow;
        const name = document.createElement('span');
        name.textContent = label;
        const input = multiline ? document.createElement('textarea') : document.createElement('input');
        if (multiline) {
            (input as HTMLTextAreaElement).rows = 6;
        } else {
            (input as HTMLInputElement).type = 'text';
        }
        input.placeholder = placeholder;
        wrap.append(name, input);
        box.append(wrap);
        return input;
    };

    const keyInput = field('标题', options.keyPlaceholder ?? '这一条的标题', false) as HTMLInputElement;
    const valueInput = field('内容', options.valuePlaceholder ?? '这一条讲什么', true) as HTMLTextAreaElement;

    const visWrap = document.createElement('label');
    visWrap.className = view.dialogRow;
    const visName = document.createElement('span');
    visName.textContent = '可见档';
    const visSelect = document.createElement('select');
    for (const [value, label] of [
        ['written', '正文'],
        ['author-only', '作者侧'],
        ['to-reveal', '待揭示'],
        ['undecided', '未定'],
    ] as const) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        visSelect.append(option);
    }
    visWrap.append(visName, visSelect);
    box.append(visWrap);

    const error = document.createElement('div');
    error.className = view.dialogError;
    error.hidden = true;
    box.append(error);

    const foot = document.createElement('div');
    foot.className = view.dialogFoot;
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'act';
    cancel.textContent = '取消';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'act pri';
    ok.textContent = '创建';
    foot.append(cancel, ok);
    box.append(foot);
    mask.append(box);
    document.body.append(mask);

    const dismiss = (): void => {
        document.removeEventListener('keydown', onKey, true);
        mask.remove();
    };
    const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            dismiss();
        }
    };
    document.addEventListener('keydown', onKey, true);
    close.addEventListener('click', dismiss);
    cancel.addEventListener('click', dismiss);
    mask.addEventListener('mousedown', (event) => {
        if (event.target === mask) {
            dismiss();
        }
    });

    ok.addEventListener('click', () => {
        const key = keyInput.value.trim();
        const value = valueInput.value.trim();
        if (key === '') {
            error.textContent = '标题不能空';
            error.hidden = false;
            keyInput.focus();
            return;
        }
        if (value === '') {
            error.textContent = '内容不能空';
            error.hidden = false;
            valueInput.focus();
            return;
        }
        ok.disabled = true;
        error.hidden = true;
        void options
            .onSubmit({ key, value, visibility: visSelect.value as NewEntryValues['visibility'] })
            .then(() => {
                ctx.notify(`已新建：${key}`);
                dismiss();
            })
            .catch((failure: unknown) => {
                error.textContent = failure instanceof Error ? failure.message : String(failure);
                error.hidden = false;
                ok.disabled = false;
            });
    });

    keyInput.focus();
}
