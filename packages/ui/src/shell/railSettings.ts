/** 右栏设置钮＝右上角 `#ar-set` 的弹出式小面板（绑定会话在这里做·负责人 2026-11-26：对话窗只做对话）。
 *  使用时机：`aiRail.ts` 把这颗钮挂进栏头；点开＝按工作区分组（§4 L：一次上报跳几个区就有几组·认不出归属的归「未分组」
 *  ·默认只展开当前工作区那一组）＋该组下的会话列表，点一行即绑（旧平台 `.ar-qpop` 的教训：往下摆会盖住输入框和发送键——
 *  这里贴栏右缘、钮下展开，面板自身封顶 `380×520`，盖不到输入区）。
 *  限制：绑定走 `POST /api/sessions/bind`（判 2·锁＝分区件现值指纹）；写回失败收口走共用冲突条；
 *        这里只管选择与绑定，投递闸门（没嵌／没绑定）仍在 `aiRailAsk.ts` 一处。 */
import type { SessionsSlice } from '@contracts';
import { el } from '@ui/common/cells';
import { requestApi } from '@ui/common/requestApi';
import { handleWriteFailure } from '@ui/common/conflictBar';

/** 一个工作区桶＝区名＋它那一区的会话＋可绑条数（§4 L：面板先选区、再只列选中那区的会话）。 */
export interface RailSettingsGroup {
    readonly name: string;
    readonly rows: readonly { sid: string; title: string; role: string; archived?: boolean }[];
    /** 这一区里可绑（未归档）的会话条数·选择器那一行带它。 */
    readonly count: number;
}

/** 认不出归属（上报里 `ws` 空串）的会话归这一组。 */
const ungroupedName = '未分组';

/** 归一工作区根（旧基线里 `slice.ws` 存的其实是绑定会话的 `cwd`·反斜杠单截归一路径口径）。 */
function normRoot(value: string): string {
    return value.replace(/\\/g, '/').replace(/\/+$/, '');
}

/** 按上报带来的归属 `ws` 切桶（不是展示用的分组：面板只列选中那一桶）·当前工作区排第一——旧基线里 `slice.ws` 是个**根路径**而不是名字，
 *  所以名字对上、或该组里任一行的 `wsPath` 对上都算当前区；一个都对不上就默认选排第一的那一桶
 *  （面板打开不会是一片空白）。其余按名字排、「未分组」永远排最后。 */
function workspacesOf(slice: SessionsSlice): RailSettingsGroup[] {
    type Bucket = { rows: { sid: string; title: string; role: string; archived?: boolean }[]; roots: Set<string> };
    const byName = new Map<string, Bucket>();
    for (const row of slice.rows) {
        const name = row.ws === '' ? ungroupedName : row.ws;
        const bucket = byName.get(name) ?? { rows: [], roots: new Set<string>() };
        bucket.rows.push({ sid: row.sid, title: row.title, role: row.role, archived: row.archived });
        if (row.wsPath !== '') {
            bucket.roots.add(normRoot(row.wsPath));
        }
        byName.set(name, bucket);
    }
    const want = normRoot(slice.ws);
    const isCurrent = (name: string): boolean => {
        const bucket = byName.get(name);
        return name === slice.ws || (want !== '' && (bucket?.roots.has(want) ?? false));
    };
    const names = [...byName.keys()].sort((a, b) => {
        if (isCurrent(a) !== isCurrent(b)) {
            return isCurrent(a) ? -1 : 1;
        }
        if (a === ungroupedName) return 1;
        if (b === ungroupedName) return -1;
        return a < b ? -1 : a > b ? 1 : 0;
    });
    return names.map((name) => {
        const rows = byName.get(name)?.rows ?? [];
        return { name, rows, count: rows.filter((row) => row.archived !== true).length };
    });
}

export interface RailSettingsDeps {
    /** 当前绑定的会话 id（空串＝未绑定·列表里把它标出来）。 */
    boundSid(): string;
    /** 绑定变化（含解绑）后壳要做的事（重取、回显·面板收起由这里自己收）。 */
    refresh(): Promise<void>;
    /** 状态条一行（成功与失败都显性）。 */
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 判 2 的锁：绑定写回要带分区件现值指纹·这里按需现取。 */
    slice(): Promise<SessionsSlice | null>;
    /** 面板顶部那枚「向宿主拉一次」：要接这一屏的插件现在扫一遍宿主会话目录再上报（`flow:sessions:sync`）。
     *  成／败与原因由插件回一句 `flow:sessions:done`·壳收到后回灌 `setReport`（禁静默）。 */
    scan(): void;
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
    /** 插件回了一句上报结果（成／败与原因）：面板顶部那一行跟着说·不把失败咽下去。 */
    setReport(ok: boolean, count: number, touched: number, reason: string): void;
    destroy(): void;
}

export function createRailSettings(deps: RailSettingsDeps): RailSettings {
    const button = el('button', 'ar-set') as HTMLButtonElement;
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

    const pop = el('div', 'ar-setpop');
    pop.id = 'ar-setpop';
    pop.hidden = true;
    pop.setAttribute('role', 'group');
    pop.setAttribute('aria-label', '会话设置');

    let open = false;
    let boundSid = '';

    /** 点外面就收（capture·不让外部菜单先吃掉这一下）。 */
    const onOutside = (event: MouseEvent): void => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        if (target.closest('#ar-setpop') !== null || target.closest('#ar-set') !== null) {
            return;
        }
        close();
    };

    function close(): void {
        if (!open) {
            return;
        }
        open = false;
        pop.hidden = true;
        button.classList.remove('on');
        button.setAttribute('aria-expanded', 'false');
        document.removeEventListener('click', onOutside, true);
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
        document.addEventListener('click', onOutside, true);
        void paint();
    }

    /** 选中的工作区（面板内状态·换区只重画这一片、不重取清单）。 */
    let chosenWs = '';

    /** 顶部那枚钮的「进行中」态与上一次上报的结果（都只在这一片里显·禁静默）。 */
    let busy = false;
    let report: { ok: boolean; count: number; touched: number; reason: string } | null = null;
    /** 上一次画进面板的那份清单（换态重画不必再取一次数）。 */
    let lastSlice: SessionsSlice | null = null;

    /** 一行会话（点一行＝绑·已绑的那行标「当前」再点＝解绑·旧 `bind` 空 sid 同口径）。 */
    function sessRow(row: { sid: string; title: string; role: string; archived?: boolean }): HTMLElement {
        const line = el('div', 'ar-set-row');
        line.setAttribute('role', 'button');
        line.tabIndex = 0;
        const label = `${row.role === '' ? '' : `${row.role} · `}${row.title === '' ? row.sid : row.title}`;
        if (row.role !== '') {
            line.append(el('i', 'ar-set-role', row.role));
        }
        line.append(el('b', null, row.title === '' ? row.sid : row.title));
        const chip = el('span', row.sid === boundSid ? 'ar-set-cur' : 'ar-set-sid', row.sid === boundSid ? '当前' : '');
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

    /** 面板顶部：标题＋「向宿主拉一次」同一行；上一次上报的结果另起一小行（报成了要看得见、没报上更要看得见）。 */
    function headRows(): HTMLElement[] {
        const top = el('div', 'ar-set-top');
        top.append(el('div', 'ar-set-h', '交给哪条会话'));
        const btn = el('button', 'ar-set-scan-btn', busy ? '拉取中…' : '向宿主拉一次') as HTMLButtonElement;
        btn.type = 'button';
        btn.disabled = busy;
        btn.title =
            '让接这一屏的插件现在扫一遍宿主会话目录再上报（刚重启宿主、刚换工作区，或这一屏的会话看着不对，就点这一枚）';
        btn.addEventListener('click', () => {
            deps.scan();
        });
        top.append(btn);
        if (report === null) {
            return [top];
        }
        const note =
            report.ok === true ? `刚报了 ${report.count} 条·改到 ${report.touched} 条` : `没报上：${report.reason}`;
        return [top, el('div', report.ok === true ? 'ar-set-note' : 'ar-set-note bad', note)];
    }

    /** 清单还没取到时那一屏（顶部那一枚照样给·点了就是让插件去拉）。 */
    function renderEmpty(): void {
        lastSlice = null;
        pop.replaceChildren(
            ...headRows(),
            el('div', 'ar-set-empty', '会话清单还没取到（重启宿主后这一屏要插件上报才有·上面那枚就是拉它）')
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

    function setReport(ok: boolean, count: number, touched: number, reason: string): void {
        report = { ok, count, touched, reason };
        repaintCurrent();
    }

    /** 面板＝工作区选择器（一行一个区、选中那行带「已选」）＋选中那一区的会话列表。
     *  换区不重取数（清单已在手上）·只重画这一片。 */
    function renderPanel(slice: SessionsSlice): void {
        const buckets = workspacesOf(slice);
        if (!buckets.some((one) => one.name === chosenWs)) {
            chosenWs = buckets[0]?.name ?? '';
        }
        lastSlice = slice;
        pop.replaceChildren(...headRows());

        const picker = el('div', 'ar-set-grp');
        const pickerHead = el('div', 'ar-set-grp-h');
        pickerHead.append(el('span', null, '工作区'), el('span', 'ar-set-n', String(buckets.length)));
        picker.append(pickerHead);
        const pickerBody = el('div', 'ar-set-grp-b');
        if (buckets.length === 0) {
            pickerBody.append(el('div', 'ar-set-empty', '还没有工作区可挑（宿主上报过之后这里才有）'));
        }
        for (const bucket of buckets) {
            if (bucket.count === 0 && bucket.name !== chosenWs) {
                // 区里一条可绑的都没有就不占一行（这一屏是挑会话绑的，不是看盘点的）。
                continue;
            }
            const line = el('div', 'ar-set-row');
            line.setAttribute('role', 'button');
            line.tabIndex = 0;
            line.append(el('b', null, bucket.name));
            line.append(el('span', 'ar-set-n', String(bucket.count)));
            if (bucket.name === chosenWs) {
                line.classList.add('cur');
                line.append(el('span', 'ar-set-cur pick', '已选'));
            }
            const pick = (): void => {
                chosenWs = bucket.name;
                renderPanel(slice);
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
        const list = el('div', 'ar-set-grp sessions');
        const listHead = el('div', 'ar-set-grp-h');
        listHead.append(
            el('span', null, chosenWs === '' ? '会话' : chosenWs),
            el('span', 'ar-set-n', String(rows.length))
        );
        list.append(listHead);
        const body = el('div', 'ar-set-grp-b');
        if (rows.length === 0) {
            body.append(
                el('div', 'ar-set-empty', '这个工作区这会儿没有可绑的会话（点上面那枚「向宿主拉一次」拉最新的）')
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
        try {
            await requestApi('POST /api/sessions/bind', { sid, title: sid === '' ? '' : label, rev: slice.rev, force });
            deps.notify(sid === '' ? '已解绑（这一屏的批注回到未绑定分区）' : `已绑定：${label}`, 'info');
            close();
            await deps.refresh();
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => deps.notify(message, level),
                forceRetry: () => void bind(sid, label, true),
                reload: () => void deps.refresh(),
                anchor: () => pop,
            });
        }
    }

    button.addEventListener('click', () => {
        toggle();
    });

    return { button, pop, toggle, close, paint, scanBusy, setReport, destroy: close };
}
