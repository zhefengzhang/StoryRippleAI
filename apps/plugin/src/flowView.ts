/** 会话区标签「小说创作平台」＝内嵌新平台页面（旧 `client.js:1050-1200` 那一份·四个槽里的第一个）。
 *  这一处还是页面消息的唯一入口：`flow:ready`（回会话分键）／`flow:add`（划选批注·确认即入册）／
 *  `flow:status`（批注账变了→重拉本会话分区）／`flow:ask`（页面点名投递）／`flow:sessions:sync`（页面点「刷新会话清单」
 *  →现在扫一遍宿主目录再上报）／`flow:api:done`（这一批多的代发回执）。
 *  限制：只认这一页那一源（源不符就报警不处理）；`postMessage` 的 targetOrigin 未知时不投递；
 *        卸载时注销 `message` 监听与补发定时器（§四）。 */
import { takeApiReply, postToPage } from './bridge';
import { deliverAsk, replayReplies } from './delivery';
import { currentSessionId, focusComposerInput, hostSessionRecord, rememberSession, storedBase } from './host';
import { activeRows, addPending } from './pending';
import { h, useCallback, useEffect, useRef, useState } from './react';
import {
    askBlock,
    buildSrc,
    defaultBase,
    normalizeBase,
    originOf,
    pageSrc,
    parseFlowMessage,
    pluginVer,
    readyMs,
} from './protocol';
import { lsKeys, lsSet, setFlowFrame, setLastSrc, subscribe, flowFrame } from './state';
import { pushSyncAllowed, syncFlowAnnotations, delivLog, reportSessions } from './writes';
import type { ViewProps } from './types';

interface Toast {
    text: string;
    bad: boolean;
}

export function FlowView(props: ViewProps): unknown {
    const sessionId = props.sessionId ?? '';
    if (sessionId !== '') {
        rememberSession(sessionId);
    }
    const stored = normalizeBase(storedBase() || defaultBase);
    const [base, setBase] = useState(stored);
    const [draftBase, setDraftBase] = useState(stored);
    const [ready, setReady] = useState(false);
    const [toast, setToast] = useState<Toast | null>(null);
    const [count, setCount] = useState((): number => activeRows(sessionId).length);
    const frameRef = useRef<HTMLIFrameElement | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const readyRef = useRef(false);
    const parentOrigin = typeof location !== 'undefined' ? location.origin : '';
    const src = buildSrc(base, parentOrigin, sessionId);
    const pageOrigin = originOf(base);
    setLastSrc(src);

    const note = useCallback((text: string, bad?: boolean): void => {
        setToast({ text, bad: bad === true });
        if (toastTimer.current) {
            clearTimeout(toastTimer.current);
        }
        toastTimer.current = setTimeout(() => setToast(null), 3200);
    }, []);

    useEffect(() => {
        return () => {
            if (toastTimer.current) {
                clearTimeout(toastTimer.current);
            }
        };
    }, []);

    useEffect(() => {
        const refresh = (): void => setCount(activeRows(sessionId).length);
        const off = subscribe(refresh);
        refresh();
        return off;
    }, [sessionId]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }
        const onMessage = (event: MessageEvent): void => {
            if (
                event &&
                event.data &&
                (event.data as { src?: string }).src === pageSrc &&
                pageOrigin &&
                event.origin &&
                event.origin !== pageOrigin
            ) {
                try {
                    console.warn('[novel-creator] 收到页面消息但源不符：', event.origin, '≠', pageOrigin);
                } catch {
                    /* 没有 console 环境就算了 */
                }
            }
            const msg = parseFlowMessage(event.data, pageOrigin, event.origin ?? '');
            if (msg === null) {
                return;
            }
            if (msg.kind === 'api') {
                takeApiReply(msg.id, msg.ok, msg.data, msg.error);
                return;
            }
            if (msg.kind === 'ready') {
                setReady(true);
                readyRef.current = true;
                try {
                    setToast(null);
                } catch {
                    /* 提示收不掉不拦正事 */
                }
                // 浏览位置按会话分键＋握手（带版本号·页面据此知道这一份插件能不能对号回执）。
                postToPage({ type: 'flow:key', key: 'flow_last:' + sessionId });
                postToPage({ type: 'flow:hello', ver: pluginVer, sid: sessionId || currentSessionId() });
                replayReplies();
                void syncFlowAnnotations(sessionId || currentSessionId());
                return;
            }
            if (msg.kind === 'ask') {
                // 页面点名优先：建章／选型这类请求必须落到绑定的剧情总监，而不是负责人正打字的那个会话。
                if (msg.sid === '') {
                    // 没点名＝不发：退到「承载标签的会话」就是「卡上写已送到、绑定会话没收到」的根。
                    postToPage({
                        type: 'flow:ask:fail',
                        askId: msg.askId,
                        reason: '页面没点名绑定会话·这一笔不发到别的会话（在右侧「交给」里选一条再发）',
                    });
                    try {
                        console.warn('[novel-creator] 收到没点名的投递·已拒');
                    } catch {
                        /* 没有 console 环境就算了 */
                    }
                    return;
                }
                const target = hostSessionRecord(msg.sid);
                if (target === null) {
                    postToPage({
                        type: 'flow:ask:fail',
                        askId: msg.askId,
                        reason: '点名的会话不在宿主目录里（可能已归档或刚重启过）·在右侧「交给」里重新绑一次',
                    });
                    delivLog({ kind: 'ask-refused', sid: String(msg.sid ?? ''), reason: '点名的会话不在宿主目录里' });
                    try {
                        console.warn('[novel-creator] 页面点名的会话查不到：' + String(msg.sid).slice(0, 20));
                    } catch {
                        /* 没有 console 环境就算了 */
                    }
                    return;
                }
                const block = askBlock(msg.refs, msg.text);
                void (async () => {
                    const out = await deliverAsk(msg.sid, block);
                    postToPage({
                        type: out.ok ? 'flow:ask:sent' : 'flow:ask:fail',
                        askId: msg.askId,
                        reason: out.ok ? '' : String(out.reason ?? ''),
                    });
                    delivLog({
                        kind: 'ask',
                        askId: String(msg.askId ?? ''),
                        sid: msg.sid,
                        ok: out.ok,
                        via: String(out.via ?? ''),
                        reason: String(out.reason ?? ''),
                        words: block.length,
                    });
                    if (!out.ok) {
                        try {
                            console.warn('[novel-creator] 投递没落地：' + String(out.reason ?? ''));
                        } catch {
                            /* 没有 console 环境就算了 */
                        }
                    }
                })();
                return;
            }
            if (msg.kind === 'status') {
                // 页面批注账变了（状态／正文／删／改绑）：拉一次本会话分区·不再靠手点同步钮。
                const sid = sessionId || currentSessionId();
                if (sid === '' || !pushSyncAllowed()) {
                    return;
                }
                void syncFlowAnnotations(sid);
                return;
            }
            if (msg.kind === 'sessync') {
                // 页面点「刷新会话清单」：现在扫一遍宿主目录并上报（上报完回 `flow:sessions` 让页面重取·这一句只把成／败与条数说回去）。
                const sid = sessionId || currentSessionId();
                void (async () => {
                    const out = await reportSessions(sid, true);
                    postToPage({
                        type: 'flow:sessions:done',
                        ok: out.ok,
                        count: out.count,
                        touched: out.touched,
                        reason: out.reason,
                    });
                    if (!out.ok) {
                        try {
                            console.warn('[novel-creator] 会话清单刷新没成：' + out.reason);
                        } catch {
                            /* 没有 console 环境就算了 */
                        }
                    }
                })();
                return;
            }
            const targetSid = sessionId || currentSessionId();
            if (targetSid === '') {
                return;
            }
            const row = addPending(targetSid, {
                noteId: msg.noteId,
                loc: msg.loc,
                quote: msg.quote,
                note: msg.note,
                field: msg.field,
                did: msg.did,
                beatId: msg.beatId,
                sceneId: msg.sceneId,
                assetPath: msg.assetPath,
                paraId: msg.paraId,
                ch: msg.ch,
                target: msg.target,
            });
            focusComposerInput(targetSid);
            note(
                '已加到右侧批注栏（第 ' +
                    row.number +
                    ' 处·共 ' +
                    activeRows(targetSid).length +
                    ' 条）·输入框已聚焦，按 Enter 就一起发出'
            );
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, [pageOrigin, sessionId, note]);

    useEffect(() => {
        const current = frameRef.current;
        setFlowFrame(current);
        return () => {
            // 换 `src` 时旧帧的清理别把新帧的引用带走。
            if (flowFrame() === current) {
                setFlowFrame(null);
            }
        };
    }, [src]);

    useEffect(() => {
        setReady(false);
        readyRef.current = false;
        if (typeof window === 'undefined') {
            return undefined;
        }
        const timer = setTimeout(() => {
            if (!readyRef.current) {
                note(
                    '页面没响应：地址要指到新平台的屏（如 /desk）。现在这个＝' + src + '。新窗口打开它看得到那一屏吗？',
                    true
                );
            }
        }, readyMs);
        return () => clearTimeout(timer);
    }, [src, note]);

    return h(
        'div',
        { className: 'ncv' },
        h(
            'div',
            { className: 'ncv-bar' },
            h('span', { className: 'ncv-dot' + (ready ? ' on' : ''), title: ready ? '页面已连上' : '页面未响应' }),
            h('input', {
                value: draftBase,
                title: '本书平台页地址（要指到 /desk 这类屏）',
                onChange: (event: { target: HTMLInputElement }) => setDraftBase(event.target.value),
            }),
            h(
                'button',
                {
                    type: 'button',
                    className: 'ncv-btn',
                    onClick: () => {
                        const next = normalizeBase(draftBase) || defaultBase;
                        setBase(next);
                        lsSet(lsKeys.base, next);
                        setDraftBase(next);
                        setReady(false);
                        note('已重连');
                    },
                },
                '重连'
            ),
            h(
                'a',
                { className: 'ncv-btn', href: normalizeBase(base), target: '_blank', rel: 'noreferrer' },
                '新窗口打开'
            ),
            h(
                'span',
                { className: 'ncv-hint', title: ready ? '页面已连上 ' + base : '页面未响应' },
                ready ? '已连上 ' + pageOrigin : '未连上'
            )
        ),
        h(
            'div',
            { className: 'ncv-body' },
            h('iframe', { ref: frameRef, src, title: '小说创作平台', allow: 'clipboard-read; clipboard-write' }),
            toast !== null ? h('div', { className: 'ncv-toast' + (toast.bad ? ' bad' : '') }, toast.text) : null
        ),
        count > 0
            ? h(
                  'div',
                  { className: 'ncv-foot' },
                  h('span', {}, h('b', {}, '这批 ' + count + ' 条'), '·在输入框按 Enter 随消息发出')
              )
            : null
    );
}
