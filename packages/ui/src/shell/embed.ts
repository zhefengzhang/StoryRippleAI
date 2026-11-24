/** 嵌入协议（页面侧）＝会话侧插件把这一页嵌进 DSH 宿主页的标签里·两侧只走 `postMessage`。
 *  口径照旧平台的 `tools/web/95-embed.js`（三件事）：① URL 认 `?embed=1` 与 `?parent=<编码后的父源>`；
 *  ② 只向那一个父源发（`ev.origin !== parent` 一律拒·缺父源就整个不开这一层），消息体带 `src:'plotflow'`；
 *  ③ 收 `flow:key`／`flow:sessions`／`flow:sessions:done`／`flow:locate`／`flow:hello`／`flow:ask:sent`／`flow:ask:fail`／`flow:reply`／`flow:reply:end`，
 *     发 `flow:ready`／`flow:add`／`flow:status`／`flow:ask`／`flow:sessions:sync`。
 *  这一批多一条：`flow:api`＝插件要写的东西交给页面代发（插件在宿主页里直发平台属跨站·判 3 的同源守卫会拒），
 *  回体走 `flow:api:done`；落点在 `./embedProxy`（一张认得的键表）。
 *  归口：`flow:add`＝「页面划选 → 交给会话」那一条链（右栏「交给 AI」的引用·`ctx.cite()` 接进来）；
 *        `flow:locate`＝按章／拍／段定位，落新平台的深链（`?w=`／`?c=`／`?face=`／`?skview=`）；
 *        `flow:ask`＝右栏「交给 AI」那条投递出口：点名绑定会话（`sessions.bound`）＋引用折成的 refs＋框里那句话；
 *        它的四类回信（`ask:sent`／`ask:fail`／`reply`／`reply:end`）这一层只转发给 `deps.onFlow`·四态怎么显示在 `./aiRailChat`。
 *  装配：由 `ui.ts` 起来（挂壳上·不塞进任何面板内部·面板之间不得互 import）。
 *  限制：卸载时注销 `message` 监听（§四：`unmount()` 里必须注销订阅与监听）；不在页面里存插件的会话状态。 */
import { toChapterRef } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { runProxyCall } from '@ui/shell/embedProxy';

/** 页面发出去的消息都带这个源名（旧协议沿用 `plotflow` 这个名字·插件按它认）。 */
const pageSrc = 'plotflow';
/** 只收这个源发进来的消息（旧 `95-embed.js` 只判源·这里连 `src` 一起判）。 */
const pluginSrc = 'dsh-novel-creator';

/** `flow:locate` 折成的落点（壳据此改深链并重挂那一屏）。 */
export interface EmbedTarget {
    /** 要落到的章（空串＝留在当前章）。 */
    chapter: string;
    /** 要落到的屏（面板 id）。 */
    panel: string;
    /** 工作台的哪一面（`flow`／`skel`／`beat`／`prose`·空＝不改）。 */
    face: string;
    /** 要点的拍（新平台的台面还没认这个参数·先带着·落不到就不跳过头）。 */
    beat: string;
}

/** 一条要带进会话的引用（`flow:add` 的体·字段名照旧协议）。 */
export interface FlowAddItem {
    quote: string;
    loc: string;
    note: string;
    ch: string;
    target: string;
    beatId: string;
    sceneId: string;
    assetPath: string;
    paraId: string;
    field: string;
    did: string;
    noteId: number;
}

/** `flow:ask` 里的一行引用（插件据此能指到那份数据件·`words` 不知道就 0）。 */
export interface FlowAskRef {
    path: string;
    words: number;
    kind: string;
}

/** 一笔要交给会话的处理请求（`flow:ask` 的体·字段名照旧协议）。 */
export interface FlowAskItem {
    /** 页面上那一笔的号：回执按它落定·不猜最近一条（插件那侧截 40 字）。 */
    askId: string;
    /** 点名的会话＝右栏「交给」绑定的那一条（空串不该走到这一层·插件也会拒）。 */
    sid: string;
    refs: FlowAskRef[];
    text: string;
}

/** 插件推回页面的回信（投递回执／会话回话／那一轮结束／会话清单变了与刷新的成・败）＋握手（这一层不解释状态·只把形状收拢）。 */
export type FlowEvent =
    | { type: 'hello'; ver: string; sid: string }
    | { type: 'ask:sent'; askId: string; sid: string }
    | { type: 'ask:fail'; askId: string; sid: string; reason: string }
    | { type: 'reply'; sid: string; text: string; at: number }
    | { type: 'replyEnd'; sid: string; got: number }
    | { type: 'sessions' }
    | { type: 'sessions:done'; ok: boolean; count: number; touched: number; scope: string; reason: string };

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
    /** 一条引用交给会话（右栏「交给 AI」那条链的出口）。 */
    add(item: Partial<FlowAddItem>): void;
    /** 批注账变了（状态／正文／删／改绑）→ 会话侧批注栏跟着重拉。 */
    status(chapter: string): void;
    /** 一笔处理请求交给会话（右栏「交给 AI」的出口·`false`＝这一屏没嵌在会话标签里·发不出去）。 */
    ask(item: FlowAskItem): boolean;
    /** 要插件现在扫一遍宿主会话目录再上报（栏头那枚刷新＝整份、面板那两枚＝只取区名单／只取选中那一区）。 */
    sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean;
    /** 接这一屏的插件报的版本（`flow:hello`·没听到＝空串：投递没回执时要把这一句说出来）。 */
    bridgeVer(): string;
    destroy(): void;
}

function textOf(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

/** URL 里的 `?embed=1` 与 `?parent=<编码后的父源>`（旧 `95-embed.js:2-3` 同口径·尾部斜杠抹平）。 */
function readEmbed(): { embedded: boolean; parentOrigin: string } {
    const params = new URLSearchParams(window.location.search);
    const embedded = params.get('embed') === '1';
    const raw = params.get('parent') ?? '';
    const parentOrigin = raw === '' ? '' : decodeURIComponent(raw).replace(/\/+$/, '');
    const inFrame = window.parent !== window;
    return { embedded: embedded && inFrame && parentOrigin !== '', parentOrigin };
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

/** 「交给 AI」那条引用折成 `flow:add` 的体：右栏 `cite()` 递进来的标签形如 `第18章·拍3.2`（台面与骨架面就是那个写法）。
 *  带得出拍号就按拍报（会话侧据此能定位），带不出就按整章报。 */
export function citeFlowAdd(label: string, chapter: string): FlowAddItem {
    const beat = /·拍(\d+(?:\.\d+)*)/.exec(label)?.[1] ?? '';
    return {
        quote: label,
        loc: label,
        note: '',
        ch: chapter,
        target: beat === '' ? 'chapter' : 'beat',
        beatId: beat,
        sceneId: '',
        assetPath: '',
        paraId: '',
        field: '',
        did: '',
        noteId: 0,
    };
}

export function createEmbed(deps: EmbedDeps): Embed {
    const { embedded, parentOrigin } = readEmbed();
    const ctx = deps.ctx;
    let destroyed = false;
    let helloVer = '';
    const readyTimers: number[] = [];
    const readyLadder: readonly number[] = [0, 400, 1200, 3000];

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
        if (!parentOrigin || event.origin !== parentOrigin) {
            return;
        }
        const data: unknown = event.data;
        if (typeof data !== 'object' || data === null) {
            return;
        }
        const body = data as Record<string, unknown>;
        if (body['src'] !== pluginSrc) {
            return;
        }
        const type = textOf(body['type']);
        if (type === 'flow:key' || type === 'flow:locate') {
            const rawChapter = type === 'flow:key' ? textOf(body['key']) : textOf(body['ch']);
            const chapter = rawChapter === '' ? '' : (toChapterRef(rawChapter) ?? '');
            if (chapter !== '' && chapter !== ctx.chapter.current()) {
                ctx.chapter.set(chapter);
            }
            if (type === 'flow:key') {
                return;
            }
            deps.locate(locateTarget(body));
            return;
        }
        if (type === 'flow:sessions') {
            // 插件刚上报完宿主会话目录：重取分区清单（不再只能显裸会话 id）。
            try {
                await ctx.store.load('sessions', { force: true });
            } catch (error) {
                ctx.notify(`会话清单重取失败：${error instanceof Error ? error.message : String(error)}`, 'warn');
            }
            deps.onFlow({ type: 'sessions' });
            return;
        }
        if (type === 'flow:sessions:done') {
            deps.onFlow({
                type: 'sessions:done',
                ok: body['ok'] === true,
                count: Number(body['count']) || 0,
                touched: Number(body['touched']) || 0,
                scope: textOf(body['scope']),
                reason: textOf(body['reason']),
            });
            return;
        }
        if (type === 'flow:hello') {
            helloVer = textOf(body['ver']);
            deps.onFlow({ type: 'hello', ver: helloVer, sid: textOf(body['sid']) });
            return;
        }
        if (type === 'flow:ask:sent' || type === 'flow:ask:fail') {
            deps.onFlow({
                type: type === 'flow:ask:sent' ? 'ask:sent' : 'ask:fail',
                askId: textOf(body['askId']),
                sid: textOf(body['sid']),
                reason: type === 'flow:ask:fail' ? textOf(body['reason']) : '',
            });
            return;
        }
        if (type === 'flow:reply') {
            deps.onFlow({
                type: 'reply',
                sid: textOf(body['sid']),
                text: textOf(body['text']),
                at: Number(body['at']) || Date.now(),
            });
            return;
        }
        if (type === 'flow:reply:end') {
            deps.onFlow({ type: 'replyEnd', sid: textOf(body['sid']), got: Number(body['got']) || 0 });
            return;
        }
        if (type === 'flow:api') {
            const id = textOf(body['id']);
            const key = textOf(body['key']);
            const rawInput: unknown = body['input'];
            const input: Record<string, unknown> =
                typeof rawInput === 'object' && rawInput !== null ? (rawInput as Record<string, unknown>) : {};
            let out: Record<string, unknown>;
            try {
                out = { id, ok: true, data: await runProxyCall(ctx, key, input) };
            } catch (error) {
                out = { id, ok: false, error: error instanceof Error ? error.message : String(error) };
            }
            post({ type: 'flow:api:done', ...out });
        }
    }

    const listener = (event: MessageEvent): void => {
        void onMessage(event);
    };

    if (embedded) {
        window.addEventListener('message', listener);
    }

    return {
        embedded,
        ready(): void {
            post({ type: 'flow:ready' });
        },
        /** 带补发梯子的就绪（旧页面的 `snReady()`：插件的监听可能比这一页晚一拍·补发几次不算错）。 */
        announce(): void {
            if (!embedded || destroyed) {
                return;
            }
            for (const delay of readyLadder) {
                readyTimers.push(window.setTimeout(() => post({ type: 'flow:ready' }), delay));
            }
        },
        add(item: Partial<FlowAddItem>): void {
            const quote = textOf(item.quote);
            if (quote === '') {
                return;
            }
            post({
                type: 'flow:add',
                noteId: item.noteId ?? 0,
                loc: item.loc ?? '',
                quote,
                note: item.note ?? '',
                field: item.field ?? '',
                did: item.did ?? '',
                beatId: item.beatId ?? '',
                sceneId: item.sceneId ?? '',
                assetPath: item.assetPath ?? '',
                paraId: item.paraId ?? '',
                ch: item.ch ?? ctx.chapter.current(),
                target: item.target ?? 'chapter',
            });
        },
        status(chapter: string): void {
            post({ type: 'flow:status', ch: chapter });
        },
        ask(item: FlowAskItem): boolean {
            if (!embedded || destroyed) {
                return false;
            }
            // 引用只带得出 `path` 的（插件那侧同样只认带 path 的·上限 8 条·两边一个尺）。
            const refs = item.refs
                .filter((row) => row.path !== '')
                .slice(0, 8)
                .map((row) => ({ path: row.path, words: row.words || 0, kind: row.kind }));
            post({ type: 'flow:ask', askId: item.askId, sid: item.sid, refs, text: item.text });
            return true;
        },
        sessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): boolean {
            if (!embedded || destroyed) {
                return false;
            }
            post({ type: 'flow:sessions:sync', scope, ws });
            return true;
        },
        bridgeVer(): string {
            return helloVer;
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
