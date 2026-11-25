/** 结构化格的一行编辑器＝就地开一张小表单（一行几格·保存走 `POST /api/factdoc` 的按条改）。
 *  口径：类名全用现成的（`.inl` 就地框＋`.act` 钮）·不新增一条 CSS；`onOk` 回 false＝这一笔没成（框留着·报错由调用侧显性报）。
 *  限制：字段表只从 `docViewGrids.ts` 那份列定义来（一处定义·别在界面里再列一遍字段名）。 */
import type { GridColumn } from '@ui/common/docViewGrids';

export interface RowEditInput {
    /** 表单插在哪（就地：卡面正文那一块）。 */
    host: HTMLElement;
    title: string;
    columns: readonly GridColumn[];
    /** 当前这一行的值（新行给空表）。 */
    current: Record<string, string>;
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 保存：回 false＝没成（报错文案自己 notify·框不关）。 */
    onOk(values: Record<string, string>): boolean | Promise<boolean>;
}

/** 就地开一行编辑框。 */
export function openFactRowEdit(input: RowEditInput): void {
    const box = document.createElement('div');
    box.className = 'inl';
    const head = document.createElement('div');
    head.textContent = input.title;
    const fields: Record<string, HTMLInputElement | HTMLTextAreaElement> = {};
    for (const column of input.columns) {
        const label = document.createElement('div');
        label.textContent = column.label;
        const field = column.multiline === true ? document.createElement('textarea') : document.createElement('input');
        field.value = input.current[column.key] ?? '';
        fields[column.key] = field;
        box.append(label, field);
    }
    const acts = document.createElement('div');
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'act pri';
    ok.textContent = '保存';
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'act';
    no.textContent = '取消';
    acts.append(ok, no);
    box.append(head, acts);
    input.host.append(box);
    box.scrollIntoView({ block: 'nearest' });
    no.onclick = () => {
        box.remove();
    };
    ok.onclick = () => {
        const values: Record<string, string> = {};
        for (const [key, field] of Object.entries(fields)) {
            values[key] = field.value.trim();
        }
        void Promise.resolve(input.onOk(values)).then((done) => {
            if (done) {
                box.remove();
            }
        });
    };
}
