/** 嵌入协议的装配件＝把「通道」接到「壳」上（这一件只做接线，不实现任何一层）。
 *
 *  ## 三层
 *  - `embed/protocol.ts`：消息名、形状、双向解析器（纯数据）。
 *  - `embed/channel.ts`：`postMessage` 那一层（认父源、收信、发信、补发就绪）。
 *  - `embed/proxy.ts`：插件要写的东西由页面代发（白名单 + 逐字段校验 + 现取锁）。
 *  - **本件**：把上面三件接到 `UiContext` 与壳的回调（换章、深链、`onFlow`）。
 *
 *  ## 归口
 *  - `flow:key`／`flow:locate` 要动壳（换章、改深链、重挂那一屏）→ 走 `deps.locate`。
 *  - `flow:sessions` 要重取分区清单 → 这里先 `store.load('sessions')`，再交给 `deps.onFlow`。
 *  - 其余回信（`hello`／`ask:*`／`reply*`／`live`／`sessions:done`）原样转给 `deps.onFlow`。
 *  - `flow:api` 交给 `embed/proxy.ts` 的 `runProxyCall`。
 *
 *  ## 装配
 *  由 `ui.ts` 起来（挂壳上·不塞进任何面板内部·面板之间不得互 import）。
 *  限制：卸载时注销 `message` 监听（§四：`unmount()` 里必须注销订阅与监听）；不在页面里存插件的会话状态。
 */
import { toChapterRef } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { createChannel } from '@ui/shell/embed/channel';
import type { EmbedTarget, FlowAskItem, FlowEvent } from '@ui/shell/embed/protocol';
import { textOf } from '@ui/shell/embed/protocol';
import { runProxyCall } from '@ui/shell/embed/proxy';

export type { EmbedTarget, FlowAskItem, FlowAskRef, FlowEvent } from '@ui/shell/embed/protocol';

export interface EmbedDeps {
    readonly ctx: UiContext;
    /** 投递回执与会话回话（`flow:ask:sent|fail`／`flow:reply|reply:end`／`flow:hello`／`flow:sessions`）转给右栏。 */
    onFlow(event: FlowEvent): void;
    /** 落点由壳实现：改 `?w=`／`?face=`／`?c=` 并重挂那一屏（面板的挂载归壳·不归这里）。 */
    locate(target: EmbedTarget): void;
}

export interface Embed {
    /** 这一页是不是被嵌进来的（认不出父源就整层不开）。 */
    readonly embedded: boolean;
    /** 页面就绪（带补发梯子·插件据此回会话分键）。 */
    ready(): void;
    /** 带补发梯子的就绪（插件的监听可能比这一页晚一拍）。 */
    announce(): void;
    /** 一笔处理请求交给会话（右栏「交给 AI」的出口·`false`＝这一屏没嵌在会话标签里·发不出去）。 */
    ask(item: FlowAskItem): boolean;
    /** 要插件现在扫一遍宿主会话目录再上报（栏头那枚刷新＝整份、面板那两枚＝只取区名单／只取选中那一区）。 */
    sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean;
    /** 接这一屏的插件报的版本（`flow:hello`·没听到＝空串：投递没回执时要把这一句说出来）。 */
    bridgeVer(): string;
    destroy(): void;
}

/** `flow:locate` 的落点映射（旧 `95-embed.js:25-40` 的判序：资产 → 段 → 拍 → 骨架 → 整章）。 */
function locateTarget(data: Record<string, unknown>): EmbedTarget {
    const chapter = textOf(data['ch']);
    const target = textOf(data['target']);
    const beatId = textOf(data['beatId']);
    const sceneId = textOf(data['sceneId']);
    const assetPath = textOf(data['assetPath']);
    const paraId = data['paraId'];
    if (target === 'asset' && assetPath !== '') {
        return { chapter, panel: 'assets', face: '', beat: '' };
    }
    if (paraId !== undefined && paraId !== null && paraId !== '') {
        return { chapter, panel: 'desk', face: 'prose', beat: '' };
    }
    if (beatId !== '') {
        return { chapter, panel: 'desk', face: 'beat', beat: beatId };
    }
    if (target === 'scene' || sceneId !== '') {
        return { chapter, panel: 'desk', face: 'skel', beat: '' };
    }
    return { chapter, panel: 'desk', face: 'beat', beat: '' };
}

export function createEmbed(deps: EmbedDeps): Embed {
    const ctx = deps.ctx;
    let helloVer = '';

    const channel = createChannel({
        onNavigate: (kind, rawChapter, body): void => {
            const chapter = rawChapter === '' ? '' : (toChapterRef(rawChapter) ?? '');
            if (chapter !== '' && chapter !== ctx.chapter.current()) {
                ctx.chapter.set(chapter);
            }
            if (kind === 'key') {
                return;
            }
            deps.locate(locateTarget(body));
        },
        onEvent: (event): void => {
            if (event.type === 'hello') {
                helloVer = event.ver;
            }
            if (event.type === 'sessions') {
                // 插件刚上报完宿主会话目录：重取分区清单（不再只能显裸会话 id）。
                void ctx.store.load('sessions', { force: true }).catch((error: unknown) => {
                    ctx.notify(`会话清单重取失败：${error instanceof Error ? error.message : String(error)}`, 'warn');
                });
            }
            deps.onFlow(event);
        },
        onApi: (call) => runProxyCall(ctx, call.key, call.input),
    });

    return {
        embedded: channel.embedded,
        ready(): void {
            channel.ready();
        },
        announce(): void {
            channel.announce();
        },
        ask(item: FlowAskItem): boolean {
            return channel.ask(item);
        },
        sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean {
            return channel.sessync(scope, ws);
        },
        bridgeVer(): string {
            return helloVer;
        },
        destroy(): void {
            channel.destroy();
        },
    };
}
