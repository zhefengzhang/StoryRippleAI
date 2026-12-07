/** 改稿抽屉＝旧 `#pedit`（骨架真源 `tools/platform_page.py:389-394`·行为真源 `tools/web/20-prose.js` 的 `openEdit()`／`saveEdit()`／`diffWord()`／`updEditCnt()`）。
 *  口径：类名与 id 照旧（`.sheet.wide#pedit`·`.rz#pe-rz`·`.sh`（`.dt#petitle`＋`.dp#pepath`＋`#pecancel`）·`.ctxbar#pectx`·
 *        `.editgrid`（textarea `#pebody`＋`.pv#pepv`）·`.sf`（`#pesave`＋`#pecnt`＋口径注））·样式全在逐字节件 `shell-legacy-2.css:26-40`；
 *        一开抽屉右半就有词级 diff（旧 `:253`）·划选一句会自动带进左框（旧 `:248`＋`:252`）；
 *        写回走 `POST /api/para`（带这一段的内容指纹做 `rev`·409 走共用冲突提示条·Ctrl+S 同保存钮·旧 `70-keys.js:21`）。
 *  限制：旧抽屉上那颗「外部已改·先保存或关抽屉看更新」的标记（`markExt`）不在这一件里——它跟 live 的脏态挂起是同一件事（另议）。 */
import type { ProseRowView } from '@contracts';
import { el } from '@ui/runtime/dom';
import { writeVia } from '@ui/common/writeButton';
import { makeResizable } from '@ui/common/sheetResize';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import * as sh from '@ui/design-system/sheet.css';
import * as eg from '@ui/design-system/editGrid.css';
import * as es from '@ui/desk/deskEditSheet.css';
import { ctxBar } from '@ui/desk/deskPanel.css';

export interface DeskEditSheetDeps {
    ctx(): UiContext | null;
    chapter(): string;
    rows(): readonly ProseRowView[];
    /** 写回成功后台面重取（段指纹与验收态都跟着回屏）。 */
    reload(): void;
}

export interface DeskEditSheet {
    readonly element: HTMLElement;
    open(index: number): void;
    close(): void;
    /** 抽屉开着没有（手上有没落的字时台面不重画——重画会把抽屉里的字带走）。 */
    isOpen(): boolean;
    destroy(): void;
}

/** 旧 `diffWord()`（`20-prose.js:261`）：按空白切词·掐掉头尾相同的部分·中间给 `del`／`ins`。 */
function paintWordDiff(host: HTMLElement, before: string, after: string): void {
    const a = before.split(/(\s+)/);
    const b = after.split(/(\s+)/);
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) {
        i += 1;
    }
    let ea = a.length;
    let eb = b.length;
    while (ea > i && eb > i && a[ea - 1] === b[eb - 1]) {
        ea -= 1;
        eb -= 1;
    }
    host.replaceChildren(
        document.createTextNode(a.slice(0, i).join('')),
        Object.assign(document.createElement('del'), { textContent: a.slice(i, ea).join(' ') }),
        Object.assign(document.createElement('ins'), { textContent: b.slice(i, eb).join(' ') }),
        document.createTextNode(a.slice(ea).join(''))
    );
}

export function createDeskEditSheet(deps: DeskEditSheetDeps): DeskEditSheet {
    const sheet = el('div', { class: `${sh.box} wide` });
    sheet.id = 'pedit';
    const grip = el('div', { class: sh.rz });
    grip.id = 'pe-rz';
    grip.title = '拖宽';
    const head = el('div', { class: sh.sh });
    const title = el('span', { class: sh.dt, text: '改稿' });
    title.id = 'petitle';
    const path = el('span', { class: sh.dp });
    path.id = 'pepath';
    const cancel = el('button', { class: 'act', text: '✕' });
    cancel.id = 'pecancel';
    cancel.style.marginLeft = 'auto';
    cancel.setAttribute('aria-label', '关闭');
    head.append(title, path, cancel);

    const ctxbar = el('div', { class: ctxBar });
    ctxbar.id = 'pectx';

    const grid = el('div', { class: eg.grid });
    const area = document.createElement('textarea');
    area.id = 'pebody';
    area.spellcheck = false;
    const preview = el('div', { class: es.preview });
    preview.id = 'pepv';
    grid.append(area, preview);

    const foot = el('div', { class: sh.sf });
    const save = el('button', { class: 'act pri', text: '保存修改 Ctrl+S' });
    save.id = 'pesave';
    const counts = el('span');
    counts.id = 'pecnt';
    const note = el('span');
    note.style.marginLeft = 'auto';
    note.append(
        document.createTextNode('保存写回 '),
        Object.assign(document.createElement('code'), { textContent: 'POST /api/para' }),
        document.createTextNode('（写前自动备份 tmp/备份/）')
    );
    foot.append(save, counts, note);

    sheet.append(grip, head, ctxbar, grid, foot);
    makeResizable(grip, sheet, 460, 1100);

    let index = -1;
    let original = '';
    let row: ProseRowView | null = null;

    /** 旧 `updEditCnt()`：去空白字数＋行数。 */
    function paintCounts(): void {
        const text = area.value;
        counts.textContent = `${text.replace(/\s/g, '').length} 字 · ${text.split('\n').length} 行`;
    }

    /** 旧 `:251` 那一排：预览词级 diff／上一段／下一段＋「默认选择修改」那句。 */
    function paintCtx(): void {
        const rows = deps.rows();
        ctxbar.replaceChildren();
        const prevBtn = el('button', { class: 'act', text: '预览词级 diff' });
        prevBtn.id = 'peprev';
        prevBtn.addEventListener('click', () => {
            paintWordDiff(preview, original, area.value);
        });
        ctxbar.append(prevBtn);
        for (const at of [index - 1, index + 1]) {
            if (at < 0 || at >= rows.length) {
                continue;
            }
            const b = el('button', { class: 'act', text: at < index ? '上一段' : '下一段' });
            b.dataset.para = String(at);
            b.addEventListener('click', () => open(at));
            ctxbar.append(b);
        }
        ctxbar.append(el('span', { text: '默认选择修改：选中一句会自动带入' }));
    }

    function open(at: number): void {
        const rows = deps.rows();
        const target = rows[at];
        if (target === undefined) {
            return;
        }
        index = at;
        row = target;
        original = target.text;
        title.textContent = `改稿 第${target.paraIndex}段`;
        path.textContent = `章节创作/${deps.chapter()}正文.json · 第 ${at + 1}/${rows.length} 段`;
        paintCtx();
        const selection = String(window.getSelection() ?? '').trim();
        area.value = selection !== '' && target.text.includes(selection) ? selection : target.text;
        paintWordDiff(preview, original, area.value);
        paintCounts();
        sheet.classList.add('on');
        area.focus();
    }

    function close(): void {
        sheet.classList.remove('on');
    }

    /** 抽屉开着＝手上有没落的字（`open()` 加 `on`·`close()` 摘掉）。 */
    function isOpen(): boolean {
        return sheet.classList.contains('on');
    }

    /** 旧 `saveEdit()`：清空不写（要删整段走段旁 ✕）·带这一段的指纹做 `rev`·写成后台面重取。 */
    function send(force: boolean): void {
        const ctx = deps.ctx();
        const target = row;
        if (ctx === null || target === null) {
            return;
        }
        const text = area.value.trim();
        if (text === '') {
            ctx.notify('正文不得清空——要删整段用段旁的 ✕', 'warn');
            return;
        }
        void writeVia(
            ctx,
            'para',
            () =>
                requestApi('POST /api/para', {
                    chapter: deps.chapter(),
                    pid: target.paraId,
                    text,
                    rev: target.hash,
                    ...(force ? { force: true } : {}),
                }),
            {
                notify: (message, level) => deps.ctx()?.notify(message, level),
                forceRetry: () => send(true),
                reload: () => deps.reload(),
                anchor: () => sheet.querySelector(`.${sh.sf}`),
            }
        ).then((result) => {
            if (result === null) {
                return;
            }
            close();
            ctx.notify(
                `第${target.paraIndex}段 已写回（改前已备份 ${result.backupRel === '' ? '无' : result.backupRel}）${
                    result.reviewCleared ? '·这一段的验收判定已自动撤销' : ''
                }`
            );
            deps.reload();
        });
    }

    const onKey = (event: KeyboardEvent): void => {
        if (!sheet.classList.contains('on')) {
            return;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
            return;
        }
        if ((event.ctrlKey || event.metaKey) && (event.key === 's' || event.key === 'S')) {
            event.preventDefault();
            send(false);
        }
    };
    document.addEventListener('keydown', onKey);

    area.addEventListener('input', () => {
        paintWordDiff(preview, original, area.value);
        paintCounts();
    });
    cancel.addEventListener('click', close);
    save.addEventListener('click', () => send(false));

    return {
        element: sheet,
        open,
        close,
        isOpen,
        destroy(): void {
            document.removeEventListener('keydown', onKey);
            sheet.remove();
        },
    };
}
