/** 资产屏「按条改」的接线＝`docView` 里那几枚改／删／加钮的落点（`POST /api/factdoc`）。
 *  使用时机：`assetsCard.ts` 渲一份事实档时把回调传下去；图详情面板不传（那一侧只读）。
 *  限制：一次只写一条（写完整取一次新 `rev` 再重画）——锁是那份全文指纹，改下一条要用新的；
 *        409 走共用冲突提示条（先重取／已提醒过仍要写入两条出路·判 2 同一套）。 */
import type { FactDoc, FactDocWriteRequest } from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import * as fv from '@ui/common/factEdits.css';

/** 一次编辑的形状（`index === -1` ＝新增到末尾）。 */
export interface FactEdit {
    list: 'facts' | 'openQuestions';
    index: number;
    patch: { key?: string; value?: string; visibility?: FactDoc['facts'][number]['visibility']; text?: string };
}

/** 三段自由文本（腔调／边界／知情）的整段改。 */
export interface TextEdit {
    field: 'voice' | 'limits' | 'knowledge';
    text: string;
}

export interface FactEditDeps {
    ctx: UiContext;
    /** 当前这张档的路径与现值指纹。 */
    target(): { path: string; rev: string } | null;
    /** 改完重取并重画（拿新 `rev`）。 */
    reload(): void;
    /** 409 时那条提示条钉在哪。 */
    anchor(): Element | null;
}

/** 逐条写入（不整份覆盖：只动点名的那一条）。 */
export async function sendFactWrite(deps: FactEditDeps, edit: FactEdit, force: boolean): Promise<void> {
    const target = deps.target();
    if (target === null) {
        deps.ctx.notify('还没读到这份档', 'warn');
        return;
    }
    const body: FactDocWriteRequest = {
        path: target.path,
        list: edit.list,
        index: edit.index,
        op: 'update',
        patch: edit.patch,
        rev: target.rev,
        force,
    };
    const done = await writeVia(deps.ctx, 'factdoc', () => requestApi('POST /api/factdoc', body), {
        notify: (message, level) => deps.ctx.notify(message, level),
        forceRetry: () => void sendFactWrite(deps, edit, true),
        reload: () => deps.reload(),
        anchor: () => deps.anchor(),
    });
    if (done === null) {
        return;
    }
    deps.ctx.notify(edit.index === -1 ? '已加一条' : '已改这一条');
    deps.reload();
}

/** 删一条（端口只认下标与全文指纹）。 */
export async function sendFactDelete(
    deps: FactEditDeps,
    list: 'facts' | 'openQuestions',
    index: number,
    force: boolean
): Promise<void> {
    const target = deps.target();
    if (target === null) {
        deps.ctx.notify('还没读到这份档', 'warn');
        return;
    }
    const done = await writeVia(
        deps.ctx,
        'factdoc',
        () =>
            requestApi('POST /api/factdoc', {
                path: target.path,
                list,
                index,
                op: 'delete',
                patch: {},
                rev: target.rev,
                force,
            }),
        {
            notify: (message, level) => deps.ctx.notify(message, level),
            forceRetry: () => void sendFactDelete(deps, list, index, true),
            reload: () => deps.reload(),
            anchor: () => deps.anchor(),
        }
    );
    if (done === null) {
        return;
    }
    deps.ctx.notify('已删这一条');
    deps.reload();
}

/** 整段改一张文本块（腔调／边界／知情）：空串＝清空那一段。 */
export async function sendTextWrite(deps: FactEditDeps, edit: TextEdit, force: boolean): Promise<void> {
    const target = deps.target();
    if (target === null) {
        deps.ctx.notify('还没读到这份档', 'warn');
        return;
    }
    const done = await writeVia(
        deps.ctx,
        'factdoc',
        () =>
            requestApi('POST /api/factdoc', {
                path: target.path,
                list: edit.field,
                index: -1,
                op: 'update',
                patch: {},
                text: edit.text,
                rev: target.rev,
                force,
            }),
        {
            notify: (message, level) => deps.ctx.notify(message, level),
            forceRetry: () => void sendTextWrite(deps, edit, true),
            reload: () => deps.reload(),
            anchor: () => deps.anchor(),
        }
    );
    if (done === null) {
        return;
    }
    deps.ctx.notify(edit.text.trim() === '' ? '已清空这一段' : '已改这一段');
    deps.reload();
}

/** 在卡面上展开一张就地编辑面（`md` 顶上一块）；`op === 'delete'` 就直接发删。
 *  从 `assetsCard.ts` 搬到这一件：那边已经贴到行数软上限，而这段是纯「表单开合 + 发请求」。 */
export function openFactEditNear(
    md: HTMLElement,
    doc: FactDoc,
    list: 'facts' | 'openQuestions',
    index: number,
    op: 'edit' | 'delete',
    deps: FactEditDeps,
    onCancel: () => void
): void {
    if (op === 'delete') {
        void sendFactDelete(deps, list, index, false);
        return;
    }
    const current =
        list === 'facts'
            ? {
                  key: doc.facts[index]?.key ?? '',
                  value: doc.facts[index]?.value ?? '',
                  visibility: doc.facts[index]?.visibility ?? 'written',
              }
            : { text: doc.openQuestions[index] ?? '' };
    const form = createFactEditForm(
        current,
        (patch) => void sendFactWrite(deps, { list, index, patch }, false),
        onCancel
    );
    md.querySelectorAll(`.${fv.holder}`).forEach((node) => node.remove());
    const host = document.createElement('div');
    host.className = fv.holder;
    host.append(form.node);
    md.prepend(host);
    form.focus();
}

export interface FactEditForm {
    node: HTMLElement;
    /** 聚焦到第一个输入框。 */
    focus(): void;
}

/** 在卡面上展开「改一整段文本」的面（多行）——腔调／边界／知情用这个。 */
export function openTextEditNear(
    md: HTMLElement,
    label: string,
    field: TextEdit['field'],
    text: string,
    deps: FactEditDeps,
    onCancel: () => void
): void {
    const box = document.createElement('div');
    box.className = fv.edit;
    const head = document.createElement('div');
    head.className = fv.row;
    const name = document.createElement('span');
    name.textContent = label;
    head.append(name);
    const area = document.createElement('textarea');
    area.value = text;
    area.rows = Math.min(14, Math.max(4, Math.ceil(text.length / 40)));
    area.className = fv.area;
    const actions = document.createElement('div');
    actions.className = fv.acts;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'act pri';
    ok.textContent = '保存这一段';
    ok.addEventListener('click', () => void sendTextWrite(deps, { field, text: area.value }, false));
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'act dan';
    clear.textContent = '清空这一段';
    clear.addEventListener('click', () => void sendTextWrite(deps, { field, text: '' }, false));
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'act';
    cancel.textContent = '不改了';
    cancel.addEventListener('click', onCancel);
    actions.append(ok, clear, cancel);
    box.append(head, area, actions);
    md.querySelectorAll(`.${fv.holder}`).forEach((node) => node.remove());
    const host = document.createElement('div');
    host.className = fv.holder;
    host.append(box);
    md.prepend(host);
    area.focus();
}

/** 造一张编辑面：field 名／正文／可见档（`openQuestions` 只有正文一处）。 */
export function createFactEditForm(
    entry: { key: string; value: string; visibility: string } | { text: string },
    onSubmit: (patch: FactEdit['patch']) => void,
    onCancel: () => void
): FactEditForm {
    const box = document.createElement('div');
    box.className = fv.edit;
    const field = (label: string, value: string): HTMLInputElement => {
        const wrap = document.createElement('label');
        wrap.className = fv.row;
        const name = document.createElement('span');
        name.textContent = label;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = value;
        wrap.append(name, input);
        box.append(wrap);
        return input;
    };
    const isFact = 'key' in entry;
    const keyInput = isFact ? field('字段', entry.key) : null;
    const valueInput = field(isFact ? '内容' : '问题', isFact ? entry.value : entry.text);
    let visibility = isFact ? entry.visibility : 'written';
    if (isFact) {
        const wrap = document.createElement('label');
        wrap.className = fv.row;
        const name = document.createElement('span');
        name.textContent = '可见档';
        const select = document.createElement('select');
        for (const [value, label] of [
            ['written', '正文'],
            ['author-only', '作者侧'],
            ['to-reveal', '待揭示'],
            ['undecided', '未定'],
        ] as const) {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = label;
            option.selected = value === visibility;
            select.append(option);
        }
        select.addEventListener('change', () => {
            visibility = select.value;
        });
        wrap.append(name, select);
        box.append(wrap);
    }
    const actions = document.createElement('div');
    actions.className = fv.acts;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'act pri';
    ok.textContent = '保存这一条';
    ok.addEventListener('click', () => {
        if (isFact) {
            onSubmit({
                key: keyInput!.value,
                value: valueInput.value,
                visibility: visibility as FactDoc['facts'][number]['visibility'],
            });
        } else {
            onSubmit({ text: valueInput.value });
        }
    });
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'act';
    cancel.textContent = '不改了';
    cancel.addEventListener('click', onCancel);
    actions.append(ok, cancel);
    box.append(actions);
    return {
        node: box,
        focus: () => (keyInput ?? valueInput).focus(),
    };
}
