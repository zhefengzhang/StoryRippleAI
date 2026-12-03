/** 嵌入通道＝「认源、收信、发信、补发就绪」这四件事（页面这一侧的半条管子）。
 *
 *  ## 三层分工
 *  - `embed/protocol.ts`：消息名与形状（纯数据，不认识 DOM）。
 *  - 本件：`window.postMessage` 那一层——认父源、挂 `message` 监听、发消息、就绪补发梯子。
 *  - `embed.ts`：装配件，把本件收到的消息接到壳（换章／深链／代发／`onFlow`）。
 *
 *  ## 认源
 *  `?embed=1` + `?parent=<编码后的父源>` + `window.parent !== window`，三者缺一就整层不开。
 *  **只收那一个父源发进来的消息**（`event.origin !== parentOrigin` 一律拒）——这一条是嵌页模式的
 *  全部安全性：没有它，任何页面都能往这一页发 `flow:api` 让它代发写回。
 *
 *  ## 限制
 *  不带业务判断：收到什么都不解释，原样交给回调。也不管 `destroy()` 之后的迟来信（`destroy` 会把
 *  监听一起摘掉，迟到的消息根本收不到）。
 */
import type { FlowEvent } from '@ui/shell/embed/protocol';
import {
    buildAsk,
    buildApiDone,
    buildReady,
    buildSessync,
    pageSrc,
    parseFromPlugin,
    pluginSrc,
} from '@ui/shell/embed/protocol';
import type { EmbedTarget, FlowAskItem } from '@ui/shell/embed/protocol';

/** 补发就绪的梯子（插件的监听可能比这一页晚一拍·补发几次不算错）。 */
const readyLadder: readonly number[] = [0, 400, 1200, 3000];

export interface ChannelDeps {
    /** 一条解析好的消息（`navigate`／`event`／`api` 三类各由装配件处置）。 */
    readonly onNavigate: (kind: 'key' | 'locate', chapter: string, body: Record<string, unknown>) => void;
    readonly onEvent: (event: FlowEvent) => void;
    /** 代发一笔（装配件把它转给 `embed/proxy.ts`）。 */
    readonly onApi: (call: { id: string; key: string; input: Record<string, unknown> }) => Promise<unknown>;
}

export interface Channel {
    /** 这一页是不是被嵌进来的（认不出父源就整层不开）。 */
    readonly embedded: boolean;
    /** 父源（没嵌＝空串）。 */
    readonly parentOrigin: string;
    /** 发一条就绪。 */
    ready(): void;
    /** 带补发梯子的就绪。 */
    announce(): void;
    /** 一笔处理请求交给会话（`false`＝这一屏没嵌在会话标签里·发不出去）。 */
    ask(item: FlowAskItem): boolean;
    /** 要插件现在扫一遍宿主会话目录再上报。 */
    sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean;
    /** 摘监听与定时器。 */
    destroy(): void;
}

/** URL 里的 `?embed=1` 与 `?parent=<编码后的父源>`（旧 `95-embed.js:2-3` 同口径·尾部斜杠抹平）。 */
export function readEmbed(): { embedded: boolean; parentOrigin: string } {
    const params = new URLSearchParams(window.location.search);
    const embedded = params.get('embed') === '1';
    const raw = params.get('parent') ?? '';
    const parentOrigin = raw === '' ? '' : decodeURIComponent(raw).replace(/\/+$/, '');
    const inFrame = window.parent !== window;
    return { embedded: embedded && inFrame && parentOrigin !== '', parentOrigin };
}

export function createChannel(deps: ChannelDeps): Channel {
    const { embedded, parentOrigin } = readEmbed();
    let destroyed = false;
    const readyTimers: number[] = [];

    function post(message: Record<string, unknown>): void {
        if (!embedded || destroyed) {
            return;
        }
        try {
            window.parent.postMessage({ src: pageSrc, ...message }, parentOrigin);
        } catch {
            // 父窗口不在了就算了（插件那边有重连钮）
        }
    }

    async function onMessage(event: MessageEvent): Promise<void> {
        if (!embedded || destroyed) {
            return;
        }
        // 只认那一个父源发进来的（缺父源就不开这一层·不接受任意来源的消息）。
        if (parentOrigin === '' || event.origin !== parentOrigin) {
            return;
        }
        const data: unknown = event.data;
        if (typeof data !== 'object' || data === null) {
            return;
        }
        // 先判 `src`：不是我们那一份插件发的，连解析都不做。
        if ((data as Record<string, unknown>)['src'] !== pluginSrc) {
            return;
        }
        const parsed = parseFromPlugin(data);
        if (parsed === null) {
            return;
        }
        if (parsed.kind === 'navigate') {
            deps.onNavigate(parsed.data.kind, parsed.data.chapter, parsed.data.body);
            return;
        }
        if (parsed.kind === 'event') {
            deps.onEvent(parsed.data);
            return;
        }
        // `api`：代发一笔，回体走 `flow:api:done`。
        const { id, key, input } = parsed.data;
        let out: { id: string; ok: boolean; data?: unknown; error?: string };
        try {
            out = { id, ok: true, data: await deps.onApi({ id, key, input }) };
        } catch (error) {
            out = { id, ok: false, error: error instanceof Error ? error.message : String(error) };
        }
        post(buildApiDone(out));
    }

    const listener = (event: MessageEvent): void => {
        void onMessage(event);
    };

    if (embedded) {
        window.addEventListener('message', listener);
    }

    return {
        embedded,
        parentOrigin,
        ready(): void {
            post(buildReady());
        },
        /** 带补发梯子的就绪（旧页面的 `snReady()`：插件的监听可能比这一页晚一拍·补发几次不算错）。 */
        announce(): void {
            if (!embedded || destroyed) {
                return;
            }
            for (const delay of readyLadder) {
                readyTimers.push(window.setTimeout(() => post(buildReady()), delay));
            }
        },
        ask(item: FlowAskItem): boolean {
            if (!embedded || destroyed) {
                return false;
            }
            post(buildAsk(item));
            return true;
        },
        sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean {
            if (!embedded || destroyed) {
                return false;
            }
            post(buildSessync(scope, ws));
            return true;
        },
        destroy(): void {
            destroyed = true;
            for (const timer of readyTimers) {
                window.clearTimeout(timer);
            }
            readyTimers.length = 0;
            if (embedded) {
                window.removeEventListener('message', listener);
            }
        },
    };
}

/** `EmbedTarget` 在本层的别名（装配件用它给 `locate` 回调签名）。 */
export type { EmbedTarget };
