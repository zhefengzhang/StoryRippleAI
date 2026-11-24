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

/** 一个分组的形状＝一个工作区名＋它那一组会话（§4 L）。 */
export interface RailSettingsGroup {
    readonly name: string;
    readonly rows: readonly { sid: string; title: string; role: string; archived?: boolean }[];
    /** 默认展开与否（§4 L：只默认展开当前工作区那一组·其余点标题才摊开）。 */
    readonly expanded?: boolean;
}

/** 认不出归属（上报里 `ws` 空串）的会话归这一组。 */
const ungroupedName = '未分组';

/** 归一工作区根（旧基线里 `slice.ws` 存的其实是绑定会话的 `cwd`·反斜杠单截归一路径口径）。 */
function normRoot(value: string): string {
    return value.replace(/\\/g, '/').replace(/\/+$/, '');
}

/** 按归属 `ws` 分组：当前工作区排第一并默认展开——旧基线里 `slice.ws` 是个**根路径**而不是名字，
 *  所以名字对上、或该组里任一行的 `wsPath` 对上都算当前区；一个都对不上就展开排第一的那一组
 *  （不让面板打开是一片全收起）。其余按名字排、默认收起。 */
function groupsOf(slice: SessionsSlice): RailSettingsGroup[] {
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
    const names = [...byName.keys()].sort((a, b) => {
        if (a === ungroupedName) return 1;
        if (b === ungroupedName) return -1;
        return a < b ? -1 : a > b ? 1 : 0;
    });
    const openedName =
        names.find((name) => {
            const bucket = byName.get(name);
            return name === slice.ws || (want !== '' && (bucket?.roots.has(want) ?? false));
        }) ??
        names[0] ??
        '';
    return names.map((name) => ({ name, rows: byName.get(name)?.rows ?? [], expanded: name === openedName }));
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

    /** 一行会话（点一行＝绑·已绑的那行标「当前」再点＝解绑·旧 `bind` 空 sid 同口径）。 */
    function sessRow(row: { sid: string; title: string; role: string; archived?: boolean }): HTMLElement {
        const line = el('div', 'ar-set-row');
        line.setAttribute('role', 'button');
        line.tabIndex = 0;
        const label = `${row.role === '' ? '' : `${row.role} · `}${row.title === '' ? row.sid : row.title}`;
        const name = el('b', null, label);
        const chip = el('span', row.sid === boundSid ? 'ar-set-cur' : 'ar-set-sid', row.sid === boundSid ? '当前' : '');
        chip.title = `会话 id：${row.sid}`;
        if (row.archived === true) {
            line.classList.add('arch');
            chip.textContent = '归档';
        }
        line.append(name);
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

    function groupBlock(group: RailSettingsGroup): HTMLElement {
        const block = el('div', 'ar-set-grp');
        const head = el('div', 'ar-set-grp-h', group.name);
        const body = el('div', 'ar-set-grp-b');
        const rows = group.rows.filter((row) => row.archived !== true);
        // 默认只展开当前工作区那一组（§4 L）：收起的组只当一行标题用·点标题再摊开（不用新样式·直接收 body）。
        let open = group.expanded !== false;
        const paintHead = (): void => {
            head.textContent = `${open ? '▾' : '▸'} ${group.name}（${rows.length}）`;
            body.hidden = !open;
            head.setAttribute('aria-expanded', String(open));
        };
        head.addEventListener('click', () => {
            open = !open;
            paintHead();
        });
        head.setAttribute('role', 'button');
        paintHead();
        block.append(head);
        if (rows.length === 0) {
            body.append(el('div', 'ar-set-empty', '这一组还没有会话（重启宿主后点旁边那枚刷新拉最新的）'));
        } else {
            for (const row of rows) {
                body.append(sessRow(row));
            }
        }
        block.append(body);
        return block;
    }

    async function paint(): Promise<void> {
        boundSid = deps.boundSid();
        const slice = await deps.slice().catch(() => null);
        pop.replaceChildren(el('div', 'ar-set-h', '交给哪条会话'));
        if (slice === null) {
            pop.append(el('div', 'ar-set-empty', '会话清单还没取到（重启宿主后这一屏要插件上报才有）'));
            return;
        }
        // §4 L：按上报带来的归属 `ws` 分组（认不出的归「未分组」），默认只展开当前工作区那一组。
        for (const group of groupsOf(slice)) {
            pop.append(groupBlock(group));
        }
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

    return { button, pop, toggle, close, paint, destroy: close };
}
