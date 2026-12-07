/** 会话分区屏＝哪条批注交给哪个会话处理·平台现在绑着谁（旧平台「会话管理」那一面的对应面）。
 *  使用时机：导航选到「会话」时挂载；批注面的「归到绑定会话」读的就是这里的绑定。
 *  限制：会话清单由插件上报宿主（`POST /api/sessions`）——这一屏只写两样：平台绑定（`bound`）
 *        与本章未绑定批注落到哪个分区；两处写都只页面同源（AI 会话不得代写·旧基线同口径）；
 *        批注计数由服务端每次现聚（真源在批注档里·这里不落第二份计数）。 */
import type { SessionRowView, SessionsSlice } from '@contracts';
import { el } from '@ui/runtime/dom';
import { requestApi } from '@ui/common/requestApi';
import { bindSlice } from '@ui/runtime/bindSlice';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import * as css from '@ui/sessions/sessions.css';
import * as parts from '@ui/common/panelParts.css';

/** 会话 id 的短显示（旧基线 `sessShortId` 同口径：取 id 里第一段十六进制）。 */
function shortSid(sid: string): string {
    const found = /([0-9a-f]{6,})/i.exec(sid.replace(/^session-/, ''));
    const hex = found === null ? '' : (found[1] ?? '');
    return hex === '' ? `#${sid.slice(-6)}` : `#${hex.slice(0, 8)}`;
}

function rowTitle(row: SessionRowView): string {
    return row.title === '' ? `未命名会话 ${shortSid(row.sid)}` : row.title;
}

function countsText(counts: { total: number; open: number; closed: number }): string {
    return `批注 ${counts.total} · 未收口 ${counts.open} · 已收口 ${counts.closed}`;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

const panel: PanelModule = {
    // 面板 id 照旧平台窗口 id（`tools/web/00-core.js:22-28`＝`sess` 会话管理）·切片名不改。
    id: 'sess',
    surface: 'content',
    title: '会话',
    slices: ['sessions'],
    writes: ['POST /api/sessions/bind', 'POST /api/note/bind'],
    keymap: [{ keys: 'B', action: '把焦点那一行的会话绑成平台当前会话' }],
    mount(host: HTMLElement, ctx: UiContext): void {
        const wrap = el('div', { class: css.wrap });
        const bar = el('div', { class: parts.bar });
        const summary = el('span', { class: parts.summary, text: '加载中…' });
        const search = document.createElement('input');
        search.type = 'search';
        search.className = css.search;
        search.placeholder = '按标题或 id 过滤会话';
        search.title = '会话清单可以很长（插件会把这个工作区历史上报过的会话都登记下来）·先过滤再看';
        const body = el('div', { class: 'panel-body' });
        let last: SessionsSlice | null = null;
        bar.append(search, summary);
        search.addEventListener('input', () => {
            if (last !== null) {
                paint(last);
            }
        });
        // 切片绑定：取数 / 失效 / 过期响应丢弃都归 bindSlice（以前是本屏自己 subscribe 再 refresh）。
        const binding = bindSlice(ctx.store, 'sessions', {
            render: (slice) => {
                last = slice;
                paint(slice);
            },
            onError: (error) => {
                last = null;
                summary.textContent = `取不到会话分区：${messageOf(error)}`;
            },
        });
        panel.unmount = () => {
            binding.dispose();
        };

        async function bind(sid: string, title: string): Promise<void> {
            try {
                // 判 2：绑定只改这份分区件·锁＝件的现值指纹（本屏切片的 `rev`）。
                const partitionRev = (await ctx.store.loadAs('sessions')).rev;
                const result = await requestApi('POST /api/sessions/bind', { sid, title, rev: partitionRev });
                ctx.store.invalidate(['sessions']);
                ctx.notify(
                    sid === ''
                        ? `已解绑·这一屏回到看全部（写进 ${result.rel}）`
                        : `已绑到「${result.title === '' ? shortSid(sid) : result.title}」（写进 ${result.rel}·写前已备份）`
                );
                await binding.refresh();
            } catch (error) {
                ctx.notify(messageOf(error), 'error');
            }
        }

        /** 把本章未绑定的批注归到这一区（跨章批量不在本期·界面写清范围）。 */
        async function gather(row: SessionRowView): Promise<void> {
            const chapter = ctx.chapter.current();
            try {
                const notes = await ctx.store.loadAs('notes', { chapter, force: true });
                const ids = notes.rows.filter((note) => note.sid === '').map((note) => note.id);
                if (ids.length === 0) {
                    ctx.notify(`${chapter} 没有未绑定的批注`, 'warn');
                    return;
                }
                const result = await requestApi('POST /api/note/bind', {
                    chapter,
                    ids,
                    sid: row.sid,
                    stit: row.title === '' ? row.sid : row.title,
                    srole: row.role,
                    // 判 2：批量改绑的锁＝这份批注件的现值指纹。
                    rev: notes.rev,
                });
                const missingText = result.missing.length === 0 ? '' : `·${result.missing.length} 个 id 不在本章件里`;
                ctx.notify(
                    `已把 ${chapter} 的 ${result.bound.length} 条未绑定批注归到「${rowTitle(row)}」（写前已备份${missingText}）`
                );
                ctx.store.invalidate(['sessions']);
            } catch (error) {
                ctx.notify(messageOf(error), 'error');
            }
        }

        function renderRow(current: SessionsSlice, row: SessionRowView): HTMLElement {
            const line = el('div', { class: row.archived ? `${css.row} ${css.archived}` : css.row });
            line.tabIndex = 0;
            line.dataset.sid = row.sid;
            const head = el('div', { class: css.head });
            head.append(
                el('span', { class: css.name, text: rowTitle(row) }),
                el('span', { class: css.role, text: row.role === '' ? '没标分工' : row.role }),
                el('span', { class: row.running ? css.run : css.idle, text: row.running ? '在跑' : '空闲' }),
                el('span', { class: css.count, text: countsText(row.counts) }),
                el('span', { class: css.time, text: row.lastSeen === '' ? '没见过' : `最近 ${row.lastSeen}` })
            );
            line.append(head);
            const workspace = row.cwd === '' ? '' : ` · ${row.cwd}`;
            line.append(el('div', { class: css.meta, text: `${shortSid(row.sid)}${workspace}` }));
            const acts = el('div', { class: css.acts });
            if (!row.archived && row.sid !== current.bound) {
                const bindBtn = el('button', { class: 'act-btn', text: '绑成当前会话' });
                bindBtn.setAttribute('type', 'button');
                bindBtn.title = '批注面的「归到绑定会话」跟着这一格走（只页面同源·写进登记件）';
                bindBtn.addEventListener('click', () => void bind(row.sid, row.title));
                acts.append(bindBtn);
            }
            if (!row.archived && current.unbound.total > 0) {
                const gatherBtn = el('button', { class: 'act-btn', text: '把本章未绑定归到这里' });
                gatherBtn.setAttribute('type', 'button');
                gatherBtn.title = `只归 ${ctx.chapter.current()} 这一章（跨章批量本期不做·一条一条也能在批注面改）`;
                gatherBtn.addEventListener('click', () => void gather(row));
                acts.append(gatherBtn);
            }
            if (row.sid === current.bound) {
                acts.append(el('span', { class: css.flag, text: '平台现在绑的就是这个' }));
            }
            line.append(acts);
            line.addEventListener('keydown', (event) => {
                if (event.key === 'b' || event.key === 'B') {
                    event.preventDefault();
                    void bind(row.sid, row.title);
                }
            });
            return line;
        }

        function paint(current: SessionsSlice): void {
            body.replaceChildren();
            const boundRow = current.rows.find((row) => row.sid === current.bound) ?? null;
            const head = el('div', { class: css.bound });
            const boundName = boundRow === null ? shortSid(current.bound) : rowTitle(boundRow);
            const wsText = current.ws === '' ? '' : ` · 工作区 ${current.ws}`;
            head.append(
                el('span', {
                    class: css.boundText,
                    text:
                        current.bound === ''
                            ? '平台没有绑定 AI 会话·批注面的「归到绑定会话」用不了'
                            : `平台现在绑到「${boundName}」${wsText}`,
                })
            );
            if (current.bound !== '') {
                const unbind = el('button', { class: 'act-btn act-reject', text: '解除绑定' });
                unbind.setAttribute('type', 'button');
                unbind.title = '解绑后这一屏回到看全部批注（只改登记件顶层的 bound·不动会话清单）';
                unbind.addEventListener('click', () => void bind('', ''));
                head.append(unbind);
            }
            body.append(head);
            const unbound = el('div', { class: `${css.row} ${css.unbound}` });
            unbound.append(
                el('span', { class: css.name, text: '未绑定' }),
                el('span', { class: css.count, text: countsText(current.unbound) }),
                el('span', { class: css.meta, text: '这些批注没有落到任何会话的分区' })
            );
            body.append(unbound);
            const term = search.value.trim().toLowerCase();
            const matched =
                term === ''
                    ? current.rows
                    : current.rows.filter(
                          (row) => row.title.toLowerCase().includes(term) || row.sid.toLowerCase().includes(term)
                      );
            const noisy = matched.filter((row) => row.counts.total > 0);
            const quiet = matched.filter((row) => row.counts.total === 0);
            for (const row of noisy) {
                body.append(renderRow(current, row));
            }
            if (quiet.length > 0) {
                const quietBox = el('div', { class: css.quiet });
                const toggle = el('button', { class: 'act-btn' });
                toggle.setAttribute('type', 'button');
                toggle.title = '这些会话一条批注都没落在自己分区里·默认收起来（不然清单会长到没法看）';
                let showQuiet = false;
                const paintQuiet = (): void => {
                    quietBox.replaceChildren();
                    toggle.textContent = showQuiet
                        ? `收起没有批注的会话（${quiet.length}）`
                        : `展开没有批注的会话（${quiet.length}）`;
                    if (showQuiet) {
                        for (const row of quiet) {
                            quietBox.append(renderRow(current, row));
                        }
                    }
                };
                toggle.addEventListener('click', () => {
                    showQuiet = !showQuiet;
                    paintQuiet();
                });
                paintQuiet();
                body.append(toggle, quietBox);
            }
            if (matched.length === 0) {
                body.append(
                    el('div', {
                        class: 'panel-empty',
                        text:
                            term === ''
                                ? '登记件里没有会话（插件还没上报）'
                                : `没有会话的标题或 id 里有「${search.value.trim()}」`,
                    })
                );
            }
            const archived = current.rows.filter((row) => row.archived).length;
            const boundLabel = current.bound === '' ? '无' : shortSid(current.bound);
            const filterText = term === '' ? '' : ` · 过滤 ${matched.length}/${current.rows.length}`;
            summary.textContent = `登记件 ${current.file} · 会话 ${current.rows.length - archived} · 归档 ${archived} · 有批注的 ${current.rows.filter((row) => row.counts.total > 0).length} · 未绑定批注 ${current.unbound.total}（未收口 ${current.unbound.open}） · 绑定 ${boundLabel}${filterText}`;
        }

        host.append(wrap);
        wrap.append(bar, body);
        void binding.refresh(false);
    },
};

export function createSessionsPanel(): PanelModule {
    return panel;
}
