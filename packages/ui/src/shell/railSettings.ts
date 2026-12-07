/** 右栏设置钮＝右上角 `#ar-set` 的弹出式小面板（绑定会话在这里做·负责人 2026-11-26：对话窗只做对话）。
 *  使用时机：`aiRail.ts` 把这颗钮挂进栏头；点开＝按工作区分组（§4 L：一次上报跳几个区就有几组·认不出归属的归「未分组」
 *  ·默认只展开当前工作区那一组）＋该组下的会话列表，点一行即绑（旧平台 `.ar-qpop` 的教训：往下摆会盖住输入框和发送键——
 *  这里贴栏右缘、钮下展开，面板自身封顶 `380×520`，盖不到输入区）。
 *  限制：绑定走 `POST /api/sessions/bind`（判 2·锁＝分区件现值指纹）；写回失败收口走共用冲突条；
 *        这里只管选择与绑定，投递闸门（没嵌／没绑定）仍在 `aiRailAsk.ts` 一处。 */
import type { SessionsSlice } from '@contracts';
import { el } from '@ui/runtime/dom';
import { wireDismiss } from '@ui/spatial/dismiss';
import { requestApi } from '@ui/common/requestApi';
import { writeVia } from '@ui/common/writeButton';
import type { WriteStore } from '@ui/runtime/writeStore';
import { ungroupedName, workspacesOf, wsKeyOf } from '@ui/shell/railGroups';
import { localGet, localSet } from '@ui/common/uiState';
import {
    countPill,
    curTag,
    emptyBox,
    ghostBtn,
    roleTag,
    scanBtn as scanBtnCls,
    setBtn,
    setGroup,
    setGroupBody,
    setGroupHead,
    setHead,
    setNote,
    setPop,
    setRow,
    setTop,
    sidTag,
} from '@ui/shell/railSettings.css';

/** 上一回选的工作区（落本机·重载后接着它）。 */
const wsLsKey = 'novel-platform:sess:ws';

export interface RailSettingsDeps {
    /** 当前绑定的会话 id（空串＝未绑定·列表里把它标出来）。 */
    boundSid(): string;
    /** 绑定变化（含解绑）后壳要做的事（重取、回显·面板收起由这里自己收）。 */
    refresh(): Promise<void>;
    /** 状态条一行（成功与失败都显性）。 */
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 判 2 的锁：绑定写回要带分区件现值指纹·这里按需现取。 */
    slice(): Promise<SessionsSlice | null>;
    /** 写回状态机（可选：不给就不推状态）。壳建它时把 `ctx.writes` 递进来。 */
    writes?: WriteStore | undefined;
    /** 面板顶部那两枚：`scope`＝只取区名单（`wsOnly`）／只取选中那一区的会话（`ws`）／整份（`all`），`ws`＝那一区的真名。
     *  成／败与原因由插件回一句 `flow:sessions:done`·壳收到后回灌 `setReport`（禁静默）。 */
    scan(scope: 'all' | 'ws' | 'wsOnly', ws: string): void;
}

export interface RailSettings {
    /** 那颗钮（挂在栏头·id `ar-set`）。 */
    readonly button: HTMLButtonElement;
    /** 弹出面板（挂在 `#airail` 上·默认 `hidden`）。 */
    readonly pop: HTMLElement;
    /** 点设置钮＝开合（点外面与绑定成功走 `close`）。 */
    toggle(): void;
    close(): void;
    /** 会话清单或绑定换了就重画（列表里重新标「当前」）。 */
    paint(): Promise<void>;
    /** 上报进行中／结束：面板顶部那枚钮跟着转与置灰（两处入口共用一笔·由 `aiRail` 那一侧驱动）。 */
    scanBusy(on: boolean): void;
    /** 插件回了一句上报结果（成／败与原因、这一笔是哪一圈）：面板顶部那一行跟着说·不把失败咽下去。 */
    setReport(ok: boolean, count: number, touched: number, reason: string, scope: string): void;
    destroy(): void;
}

export function createRailSettings(deps: RailSettingsDeps): RailSettings {
    const button = el<HTMLButtonElement>('button', { class: setBtn });
    button.id = 'ar-set';
    button.type = 'button';
    button.title = '会话设置：选工作区里的一条会话绑给「交给」（绑定即改绑·旧的自然解掉）';
    button.setAttribute('aria-haspopup', 'true');
    button.setAttribute('aria-expanded', 'false');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('fill', 'none');
    group.setAttribute('stroke', 'currentColor');
    group.setAttribute('stroke-width', '1.5');
    group.setAttribute('stroke-linecap', 'round');
    group.setAttribute('stroke-linejoin', 'round');
    for (const d of ['M3 4.6h10', 'M3 8h10', 'M3 11.4h10']) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        group.append(path);
    }
    for (const [cx, cy] of [
        [6.2, 4.6],
        [10.6, 8],
        [7.6, 11.4],
    ]) {
        const knob = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        knob.setAttribute('cx', String(cx));
        knob.setAttribute('cy', String(cy));
        knob.setAttribute('r', '1.7');
        knob.setAttribute('fill', 'var(--layer)');
        group.append(knob);
    }
    svg.append(group);
    button.append(svg);

    const pop = el('div', { class: setPop });
    pop.id = 'ar-setpop';
    pop.hidden = true;
    pop.setAttribute('role', 'group');
    pop.setAttribute('aria-label', '会话设置');

    let open = false;
    let boundSid = '';

    /** 收掉「点外面收」（打开时由 `wireDismiss` 给）。 */
    let offDismiss: (() => void) | null = null;

    function close(): void {
        if (!open) {
            return;
        }
        open = false;
        pop.hidden = true;
        button.classList.remove('on');
        button.setAttribute('aria-expanded', 'false');
        offDismiss?.();
        offDismiss = null;
    }

    function toggle(): void {
        if (open) {
            close();
            return;
        }
        open = true;
        pop.hidden = false;
        button.classList.add('on');
        button.setAttribute('aria-expanded', 'true');
        // 点浮层与那枚钮以外的地方就收（判身份用 `closest`：里面重画换掉节点也不误判）。
        offDismiss = wireDismiss({
            isInside: (target) =>
                !(target instanceof Element) ||
                target.closest('#ar-setpop') !== null ||
                target.closest('#ar-set') !== null,
            onDismiss: close,
            // 这一层只听点外面（它里面有自己的 Esc 语义），维持旧行为。
            escape: false,
        });
        void paint();
    }

    /** 选中的工作区（面板内状态·换区只重画这一片、不重取清单）。重载后接着上一回的区
     *  （负责人 2026-11-24：刷新页面就看不到之前绑的会话）。 */
    let chosenWs = localGet(wsLsKey);

    /** 顶部那枚钮的「进行中」态与上一次上报的结果（都只在这一片里显·禁静默）。 */
    let busy = false;
    let report: { ok: boolean; count: number; touched: number; reason: string; scope: string } | null = null;
    /** 上一次画进面板的那份清单（换态重画不必再取一次数）。 */
    let lastSlice: SessionsSlice | null = null;

    /** 一行会话（点一行＝绑·已绑的那行标「当前」再点＝解绑·旧 `bind` 空 sid 同口径）。 */
    function sessRow(row: { sid: string; title: string; role: string; archived?: boolean }): HTMLElement {
        const line = el('div', { class: setRow });
        line.setAttribute('role', 'button');
        line.tabIndex = 0;
        const label = `${row.role === '' ? '' : `${row.role} · `}${row.title === '' ? row.sid : row.title}`;
        if (row.role !== '') {
            line.append(el('i', { class: roleTag, text: row.role }));
        }
        line.append(el('b', { text: row.title === '' ? row.sid : row.title }));
        const chip = el('span', {
            class: row.sid === boundSid ? curTag : sidTag,
            text: row.sid === boundSid ? '当前' : '',
        });
        chip.title = `会话 id：${row.sid}`;
        if (row.sid === boundSid) {
            line.classList.add('bound');
        }
        if (row.archived === true) {
            line.classList.add('arch');
            chip.textContent = '归档';
        }
        if (chip.textContent !== '') {
            line.append(chip);
        }
        const pick = (): void => {
            void bind(row.sid === boundSid ? '' : row.sid, label);
        };
        line.addEventListener('click', pick);
        line.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                pick();
            }
        });
        return line;
    }

    /** 顶部两枚钮的公共形（两枚同一套·等的时候都置灰·不动尺寸）。 */
    function scanBtn(className: string, text: string, title: string, on: () => void): HTMLButtonElement {
        const btn = el<HTMLButtonElement>('button', { class: className, text: busy ? '拉取中…' : text });
        btn.type = 'button';
        btn.disabled = busy;
        btn.title = title;
        btn.addEventListener('click', on);
        return btn;
    }

    /** 面板顶部：标题＋两枚钮（「获取工作区」只取区名单、「刷新工作区会话」只取选中那一区的会话）；
     *  上一次上报的结果另起一小行（报成了要看得见、没报上更要看得见）。 */
    function headRows(): HTMLElement[] {
        const top = el('div', { class: setTop });
        top.append(el('div', { class: setHead, text: '交给哪条会话' }));
        top.append(
            scanBtn(ghostBtn, '获取工作区', '让插件把宿主那边有哪些工作区报上来（只动区名单·会话一行不动）', () => {
                deps.scan('wsOnly', '');
            }),
            scanBtn(
                scanBtnCls,
                '刷新工作区会话',
                '让插件只把选中这一区的会话重新报一遍（没选区时这一枚点不动）',
                () => {
                    deps.scan('ws', wsKeyOf(chosenWs));
                }
            )
        );
        const sess = top.lastElementChild as HTMLButtonElement;
        sess.disabled = busy || chosenWs === '';
        if (report === null) {
            return [top];
        }
        let note: string;
        if (report.ok !== true) {
            note = `没报上：${report.reason}`;
        } else if (report.scope === 'wsOnly') {
            note = `刚取了 ${report.count} 个工作区`;
        } else {
            note = `刚报了 ${report.count} 条会话·改到 ${report.touched} 条`;
        }
        return [top, el('div', { class: report.ok === true ? setNote : `${setNote} bad`, text: note })];
    }

    /** 清单还没取到时那一屏（顶部那一枚照样给·点了就是让插件去拉）。 */
    function renderEmpty(): void {
        lastSlice = null;
        pop.replaceChildren(
            ...headRows(),
            el('div', {
                class: emptyBox,
                text: '会话清单还没取到（重启宿主后这一屏要插件上报才有·上面那枚就是拉它）',
            })
        );
    }

    /** 换了「进行中」或上一次上报的结果就原地重画（数还在手上·不再取一次）。 */
    function repaintCurrent(): void {
        if (lastSlice !== null) {
            renderPanel(lastSlice);
        } else {
            renderEmpty();
        }
    }

    function scanBusy(on: boolean): void {
        if (busy === on) {
            return;
        }
        busy = on;
        repaintCurrent();
    }

    function setReport(ok: boolean, count: number, touched: number, reason: string, scope: string): void {
        report = { ok, count, touched, reason, scope };
        repaintCurrent();
    }

    /** 面板＝工作区选择器（一行一个区、选中那行带「已选」）＋选中那一区的会话列表。
     *  默认不选区：没选就没有可选的会话（选完自动去拉那一区）。换区不重取数·只重画这一片。 */
    function renderPanel(slice: SessionsSlice): void {
        const buckets = workspacesOf(slice);
        if (chosenWs === '' || !buckets.some((one) => one.name === chosenWs)) {
            // 没选过、或上一回那个区这会儿不在了：认到「已绑那条所在的区」（重载后绑定不会看不见）；
            // 没绑定也认不出才留空（留空＝不列会话、也不去拉）。
            const bound = slice.rows.find((one) => one.sid === slice.bound);
            chosenWs = bound === undefined ? '' : bound.ws === '' ? ungroupedName : bound.ws;
        }
        lastSlice = slice;
        pop.replaceChildren(...headRows());

        const picker = el('div', { class: setGroup });
        const pickerHead = el('div', { class: setGroupHead });
        const shown = buckets.filter((one) => one.count > 0 || one.known || one.name === chosenWs);
        pickerHead.append(el('span', { text: '工作区' }), el('span', { class: countPill, text: String(shown.length) }));
        picker.append(pickerHead);
        const pickerBody = el('div', { class: setGroupBody });
        if (buckets.length === 0) {
            pickerBody.append(
                el('div', {
                    class: emptyBox,
                    text: '还没有工作区可挑（点上面那枚「获取工作区」让插件把区名单报上来）',
                })
            );
        }
        for (const bucket of shown) {
            const line = el('div', { class: setRow });
            line.setAttribute('role', 'button');
            line.tabIndex = 0;
            line.append(el('b', { text: bucket.name }));
            line.append(el('span', { class: countPill, text: String(bucket.count) }));
            if (bucket.name === chosenWs) {
                line.classList.add('cur');
                line.append(el('span', { class: `${curTag} pick`, text: '已选' }));
            }
            const pick = (): void => {
                chosenWs = bucket.name;
                localSet(wsLsKey, bucket.name);
                renderPanel(slice);
                // 选完就自动拉这一区：面板不靠人再点一次（负责人 2026-11-24：选区之后自动拉该区的会话）。
                deps.scan('ws', wsKeyOf(bucket.name));
            };
            line.addEventListener('click', pick);
            line.addEventListener('keydown', (event: KeyboardEvent) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    pick();
                }
            });
            pickerBody.append(line);
        }
        picker.append(pickerBody);
        pop.append(picker);

        const chosen = buckets.find((one) => one.name === chosenWs) ?? null;
        const rows = chosen === null ? [] : chosen.rows.filter((row) => row.archived !== true);
        const list = el('div', { class: `${setGroup} sessions` });
        const listHead = el('div', { class: setGroupHead });
        listHead.append(
            el('span', { text: chosenWs === '' ? '会话' : chosenWs }),
            el('span', { class: countPill, text: String(rows.length) })
        );
        list.append(listHead);
        const body = el('div', { class: setGroupBody });
        if (chosenWs === '') {
            body.append(el('div', { class: emptyBox, text: '先选一个工作区（选完自动去拉那一区的会话）' }));
        } else if (rows.length === 0) {
            body.append(
                el('div', {
                    class: emptyBox,
                    text: '这个工作区这会儿没有可绑的会话（点上面那枚「刷新工作区会话」拉最新的）',
                })
            );
        } else {
            for (const row of rows) {
                body.append(sessRow(row));
            }
        }
        list.append(body);
        pop.append(list);
    }

    async function paint(): Promise<void> {
        boundSid = deps.boundSid();
        const slice = await deps.slice().catch(() => null);
        if (slice === null) {
            renderEmpty();
            return;
        }
        renderPanel(slice);
    }

    /** 绑定（空 sid＝解绑）·判 2 锁＝分区件现值指纹·409 走共用冲突条。绑定成功即收面板。 */
    async function bind(sid: string, label: string, force = false): Promise<void> {
        const slice = await deps.slice().catch(() => null);
        if (slice === null) {
            deps.notify('会话清单还没取到·绑不了（先拉一次清单）', 'warn');
            return;
        }
        const done = await writeVia(
            deps.writes === undefined ? null : { writes: deps.writes },
            'sessions-bind',
            () => requestApi('POST /api/sessions/bind', { sid, title: sid === '' ? '' : label, rev: slice.rev, force }),
            {
                notify: (message, level) => deps.notify(message, level),
                forceRetry: () => void bind(sid, label, true),
                reload: () => void deps.refresh(),
                anchor: () => pop,
            }
        );
        if (done === null) {
            return;
        }
        deps.notify(sid === '' ? '已解绑（这一屏的批注回到未绑定分区）' : `已绑定：${label}`, 'info');
        close();
        await deps.refresh();
    }

    button.addEventListener('click', () => {
        toggle();
    });

    return { button, pop, toggle, close, paint, scanBusy, setReport, destroy: close };
}
