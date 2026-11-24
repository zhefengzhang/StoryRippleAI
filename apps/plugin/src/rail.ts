/** 输入框上方那一层＝四个槽里的另外三个：待带入 dock（`conversation.input.dock`）、输入条工具位入口钮
 *  （`conversation.input.left`·HANDLE_ID）与批注栏面板（旧 `client.js:1368-1588` 那一份·形态照 dsh-sidenote）。
 *  行本体（`ItemCard`／`RailItem`／`RailMirrorItem`）在 `./railItems`（拆出来只为守单文件行数上限）。
 *  限制：面板的浮层走 portal（宿主给了 `react-dom` 才走·否则原地渲染）；开合状态由 `state.ts` 那一对函数共享；
 *        定位用的 `resize`／`scroll` 监听与 `ResizeObserver`、轮询定时器都在重挂与卸载时注销（§四）。 */
import { composerCard, handleEl } from './dom';
import { currentSessionId, rememberSession } from './host';
import { clearActiveRows, loadPending, railRows } from './pending';
import { h, hasPortal, portalTo, useEffect, useLayoutEffect, useRef, useState } from './react';
import { sidFrom } from './protocol';
import { RailItem, RailMirrorItem, stopper } from './railItems';
import {
    lastFail,
    lsGet,
    lsKeys,
    lsSet,
    railIsOpen,
    railWantedNow,
    reg,
    setRailOpen,
    setRailWanted,
    subscribe,
} from './state';
import { loadMirrorNotes, reportSessions, syncFlowAnnotations } from './writes';
import type { PageNote, SessionSlotProps } from './types';

/** 输入条工具位上的入口（跟 dsh-prompt 的 Prompt 钮同一排）。 */
export function RailHandle(props: SessionSlotProps): unknown {
    const [, force] = useState(0);
    useEffect(() => subscribe(() => force((n) => n + 1)), []);
    const sid = sidFrom(props.sessionId) || sidFrom(props.session?.sessionId) || currentSessionId();
    if (sid !== '') {
        rememberSession(sid);
    }
    const rows = sid === '' ? [] : loadPending(sid);
    const active = rows.filter((row) => (row.state || 'active') === 'active').length;
    const open = railIsOpen();
    return h(
        'button',
        {
            type: 'button',
            className: 'ncr-seat' + (open ? ' on' : ''),
            'data-novel-creator-handle': '',
            'aria-expanded': open,
            title: open ? '收起批注栏（批注集中管理）' : '打开批注栏（批注集中管理）',
            onClick: (event: { preventDefault(): void; stopPropagation(): void }) => {
                try {
                    event.preventDefault();
                    event.stopPropagation();
                } catch {
                    /* 事件不可停就算了 */
                }
                setRailWanted(!open);
                setRailOpen(!open);
            },
        },
        h(
            'span',
            { className: 'ncr-seat-ic', 'aria-hidden': 'true' },
            h(
                'svg',
                { viewBox: '0 0 16 16', width: 13, height: 13 },
                h('path', {
                    d: 'M2.6 3.9h10.8v6.4H6.4L3.6 12.6V10.3H2.6z',
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: 1.4,
                    strokeLinejoin: 'round',
                }),
                h('path', {
                    d: 'M5.4 6.1h5.2M5.4 8.1h3.4',
                    stroke: 'currentColor',
                    strokeWidth: 1.2,
                    strokeLinecap: 'round',
                })
            )
        ),
        h('span', { className: 'ncr-seat-t' }, '批注'),
        rows.length > 0
            ? h('span', { className: 'ncr-seat-n' + (active ? ' warn' : '') }, String(active || rows.length))
            : null
    );
}

type RailTab = 'active' | 'processing' | 'accepted' | 'parked';

/** 批注栏本体（四个页签＋本会话／全书两个分区）。 */
export function AnnotationRail(props: SessionSlotProps): unknown {
    const [, force] = useState(0);
    const [tab, setTab] = useState<RailTab>('active');
    const [scope, setScope] = useState(lsGet(lsKeys.railScope) || 'me');
    const [mirror, setMirror] = useState<PageNote[] | null>(null);
    const [pos, setPos] = useState<Record<string, string>>({ visibility: 'hidden' });
    const root = useRef<HTMLDivElement | null>(null);
    const syncedRef = useRef('');
    const lastSyncRef = useRef(0);
    const scopeRef = useRef(scope);
    scopeRef.current = scope;
    useEffect(
        () =>
            subscribe(() => {
                force((n) => n + 1);
                if (scopeRef.current === 'all') {
                    setMirror(null);
                }
            }),
        []
    );
    const sid = sidFrom(props.session?.sessionId) || sidFrom(props.sessionId) || currentSessionId();
    const open = railIsOpen();
    const all = sid === '' ? [] : loadPending(sid);
    const counts: Record<RailTab, number> = {
        active: all.filter((row) => (row.state || 'active') === 'active').length,
        processing: all.filter((row) => row.state === 'processing').length,
        accepted: all.filter((row) => row.state === 'accepted').length,
        parked: all.filter((row) => row.state === 'parked').length,
    };
    const rows = sid === '' ? [] : railRows(sid, tab);
    const failText = lastFail.text && Date.now() - lastFail.at < 15000 ? lastFail.text : '';
    useEffect(() => {
        if (sid === '' || syncedRef.current === sid) {
            return undefined;
        }
        syncedRef.current = sid;
        lastSyncRef.current = Date.now();
        void syncFlowAnnotations(sid);
        // 挂载那一笔走 `force`：这一笔不能吞在 4 秒节流里（刚重启宿主、页面刚开，就指这一笔把登记里的会话名字带回来）。
        void reportSessions(sid, true);
        return undefined;
    }, [sid]);
    useEffect(() => {
        if (scope !== 'all' || mirror !== null) {
            return undefined;
        }
        void loadMirrorNotes().then((notes) => {
            if (notes !== null) {
                setMirror(notes);
            }
        });
        return undefined;
    }, [scope, mirror]);
    useEffect(() => {
        if (!open || sid === '' || typeof window === 'undefined' || typeof document === 'undefined') {
            return undefined;
        }
        const poll = (): void => {
            const now = Date.now();
            if (now - lastSyncRef.current < 4000) {
                return;
            }
            lastSyncRef.current = now;
            void syncFlowAnnotations(sid);
        };
        const onVisible = (): void => {
            if (document.visibilityState === 'visible') {
                poll();
            }
        };
        window.addEventListener('focus', poll);
        document.addEventListener('visibilitychange', onVisible);
        const timer = setInterval(poll, 10000); // 栏开着就定时重拉：页面上新加的批注（含另开标页里的提交）都能进本会话分区
        return () => {
            window.removeEventListener('focus', poll);
            document.removeEventListener('visibilitychange', onVisible);
            clearInterval(timer);
        };
    }, [open, sid]);
    useEffect(() => {
        if (!open || typeof document === 'undefined') {
            return undefined;
        }
        const esc = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setRailOpen(false);
            }
        };
        document.addEventListener('keydown', esc);
        return () => document.removeEventListener('keydown', esc);
    }, [open]);
    useLayoutEffect(() => {
        if (!open || root.current === null || typeof window === 'undefined') {
            return undefined;
        }
        let tries = 0;
        let retryTimer: number | null = null;
        const place = (): void => {
            const vw = window.innerWidth || 1200;
            const vh = window.innerHeight || 800;
            const width = Math.min(320, Math.max(260, vw - 24));
            const btn = handleEl();
            if (btn !== null) {
                const rect = btn.getBoundingClientRect();
                if (!(rect.width === 0 && rect.height === 0 && rect.left === 0 && rect.top === 0)) {
                    let left = rect.left;
                    if (left + width > vw - 12) {
                        left = Math.max(12, vw - width - 12);
                    }
                    if (left < 12) {
                        left = 12;
                    }
                    const maxHeight = Math.min(430, Math.max(220, rect.top - 20));
                    setPos({
                        position: 'fixed',
                        left: left + 'px',
                        bottom: vh - rect.top + 8 + 'px',
                        width: width + 'px',
                        maxHeight: maxHeight + 'px',
                    });
                    return;
                }
            } else if (retryTimer === null && tries < 12) {
                tries += 1;
                retryTimer = window.setTimeout(() => {
                    retryTimer = null;
                    place();
                }, 120);
            }
            const card = composerCard();
            if (card === null) {
                setPos({
                    position: 'fixed',
                    right: '18px',
                    bottom: '18px',
                    width: '320px',
                    maxHeight: 'min(430px,45vh)',
                });
                return;
            }
            const rect = card.getBoundingClientRect();
            const gap = 12;
            let left = rect.right + gap;
            if (left + width > vw - 12) {
                left = Math.max(12, rect.right - width - gap);
            }
            const bottom = Math.max(12, vh - rect.bottom);
            const maxHeight = Math.min(430, Math.max(220, vh - bottom - 24));
            setPos({
                position: 'fixed',
                left: left + 'px',
                bottom: bottom + 'px',
                width: width + 'px',
                maxHeight: maxHeight + 'px',
            });
        };
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        let observer: ResizeObserver | null = null;
        try {
            const card = composerCard();
            const btn = handleEl();
            if (typeof ResizeObserver !== 'undefined' && (card !== null || btn !== null)) {
                observer = new ResizeObserver(place);
                if (card !== null) {
                    observer.observe(card);
                }
                if (btn !== null) {
                    observer.observe(btn);
                }
            }
        } catch {
            /* 没有 ResizeObserver 就不重定位 */
        }
        return () => {
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
            if (retryTimer !== null) {
                try {
                    window.clearTimeout(retryTimer);
                } catch {
                    /* 已清 */
                }
            }
            if (observer !== null) {
                try {
                    observer.disconnect();
                } catch {
                    /* 已断 */
                }
            }
        };
    }, [open, sid, tab, all.length]);
    if (all.length === 0 && scope === 'me' && !railWantedNow()) {
        return null;
    }
    const tabBtn = (id: RailTab, label: string): unknown =>
        h(
            'button',
            {
                type: 'button',
                className: 'ncr-tab' + (tab === id ? ' active' : ''),
                'aria-selected': tab === id,
                onClick: stopper(() => setTab(id)),
            },
            label + ' ' + counts[id]
        );
    const rail = h(
        'div',
        {
            ref: root,
            className: 'ncr-rail',
            'data-novel-creator-rail': '',
            style: pos,
            role: 'complementary',
            'aria-label': '批注侧栏',
        },
        h(
            'div',
            { className: 'ncr-head' },
            h(
                'div',
                { className: 'ncr-titlerow' },
                h('span', { className: 'ncr-title' }, '批注'),
                h('span', { className: 'ncr-count' }, String(all.length)),
                h(
                    'div',
                    { className: 'ncr-tools' },
                    h(
                        'button',
                        {
                            type: 'button',
                            className: 'ncr-act',
                            title: '收起批注侧栏（入口在输入条那一排的「批注」钮）',
                            onClick: stopper(() => setRailOpen(false)),
                        },
                        '收起'
                    )
                )
            ),
            h(
                'div',
                { className: 'ncr-scope', role: 'group', 'aria-label': '批注分区' },
                h(
                    'button',
                    {
                        type: 'button',
                        className: 'ncr-sbtn' + (scope === 'me' ? ' active' : ''),
                        title: '只列本会话分区的批注（可操作）',
                        onClick: stopper(() => {
                            setScope('me');
                            lsSet(lsKeys.railScope, 'me');
                        }),
                    },
                    '本会话'
                ),
                h(
                    'button',
                    {
                        type: 'button',
                        className: 'ncr-sbtn' + (scope === 'all' ? ' active' : ''),
                        title: '全书批注（只读）·包括未绑定与其他会话的批注',
                        onClick: stopper(() => {
                            setScope('all');
                            lsSet(lsKeys.railScope, 'all');
                        }),
                    },
                    '全书'
                )
            ),
            scope === 'all'
                ? null
                : h(
                      'div',
                      { className: 'ncr-tabs', role: 'tablist', 'aria-label': '批注状态筛选' },
                      tabBtn('active', '待发送'),
                      tabBtn('processing', '处理中'),
                      tabBtn('accepted', '已验收'),
                      tabBtn('parked', '已移出')
                  )
        ),
        h(
            'div',
            { className: 'ncr-list', role: 'list' },
            scope === 'all'
                ? mirror === null
                    ? h('div', { className: 'ncr-empty' }, '正在读全书批注…')
                    : mirror.length > 0
                      ? mirror.map((note) =>
                            h(RailMirrorItem, {
                                key: String(note._ch || '') + '#' + String(note.id),
                                note,
                                sid,
                                onBound: () => {
                                    setMirror(null);
                                    void syncFlowAnnotations(sid);
                                },
                            })
                        )
                      : h('div', { className: 'ncr-empty' }, '全书没有批注')
                : rows.length > 0
                  ? rows.map((item) => h(RailItem, { key: item.number, item, sid }))
                  : h(
                        'div',
                        { className: 'ncr-empty' },
                        all.length > 0
                            ? '没有这个状态的批注'
                            : '这一会话还没有批注：在页面上划选一段文字、或在输入框里划选，就会落进这里。切「全书」能看到其他会话与未绑定的批注。'
                    )
        ),
        h(
            'div',
            { className: 'ncr-foot' },
            scope === 'all'
                ? h('span', {}, '全书 ' + (mirror || []).length + ' 条·只读·要点「在本会话处理」才进本会话批次')
                : h('span', {}, 'Enter 会发送这批 ' + counts.active + ' 条'),
            scope === 'all'
                ? null
                : h(
                      'button',
                      {
                          type: 'button',
                          className: 'ncr-act',
                          title: '清空待发送批次（保留处理中/已验收/已移出记录）',
                          onClick: stopper(() => clearActiveRows(sid)),
                      },
                      '清空待发送'
                  ),
            failText !== '' ? h('div', { className: 'ncr-error' }, failText) : null
        )
    );
    if (!open) {
        if (reg.handle) {
            // 入口在输入条工具位上（`conversation.input.left`）·这里不再挂浮空 chip。
            return null;
        }
        const edge = h(
            'button',
            {
                type: 'button',
                className: 'ncr-edge',
                title: '打开批注侧栏',
                onClick: stopper(() => setRailOpen(true)),
            },
            '批注 ' + all.length + ' 条'
        );
        return hasPortal() && typeof document !== 'undefined' ? portalTo(edge, document.body) : edge;
    }
    return hasPortal() && typeof document !== 'undefined' ? portalTo(rail, document.body) : rail;
}

/** dock 槽上挂的就是批注栏本体（旧 `PendingBar` 同义）。 */
export function PendingBar(props: SessionSlotProps): unknown {
    return AnnotationRail(props);
}
