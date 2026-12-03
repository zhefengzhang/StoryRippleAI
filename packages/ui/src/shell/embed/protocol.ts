/** 嵌入协议（页面侧）的**唯一事实源**：源名、消息名、两个方向的消息形状与解析器。
 *
 *  ## 为什么单开一件
 *  协议在两侧各有一份镜像：页面这一份在这里，插件那一份在 `apps/plugin/src/protocol.ts`。
 *  两份不共享代码（插件要能独立装进 DSH，不能引平台的包），所以只能靠**名字清单 + 一道对账闸门**
 *  保持一致（`scripts/ci-arch-embed.mts`）。这一件因此只放「名字与形状」，不放任何业务与 DOM。
 *
 *  ## 三个导出面
 *  - `flowKindsFromPlugin` / `flowKindsToPlugin`：两个方向各认得哪些消息名（闸门抠的就是这两组）。
 *  - `parseFromPlugin(raw)`：插件 → 页面。认不出＝`null`（整条丢，不在这里报错）。
 *  - `buildToPlugin(...)`：页面 → 插件。把消息体拼出来，`src` 由调用方补（它知道发去哪个源）。
 *
 *  ## 口径
 *  - 字段取不到一律给「空值」（空串／0），不抛：协议对面是另一份独立部署的插件，字段缺一个
 *    不该让整条消息炸掉页面（与 `embed/proxy.ts` 里那套「入参不合法就抛」是两种语义，别混）。
 *  - 数字用 `Number(x) || 默认`：`NaN` 与 `0` 都退到默认值（`at` 这类时间戳退到 `Date.now()`）。
 *  - 不在这一层解释业务（「这一条回执对应哪个 askId」归 `aiRailAsk`）。
 *
 *  ## 限制
 *  `flow:locate` 的落点映射不在这里——那是「插件的话怎么翻译成平台的深链」，属业务，
 *  留在 `channel.ts`（它认识 `EmbedTarget`）。
 */

/** 页面发出去的消息都带这个源名（旧协议沿用 `plotflow` 这个名字·插件按它认）。 */
export const pageSrc = 'plotflow';

/** 只收这个源发进来的消息（旧 `95-embed.js` 只判源·这里连 `src` 一起判）。 */
export const pluginSrc = 'dsh-novel-creator';

/** 插件发来的消息名（页面这边认得的全集）。改这一份要同步改 `apps/plugin/src/protocol.ts`。 */
export const flowKindsFromPlugin = [
    'flow:key',
    'flow:locate',
    'flow:sessions',
    'flow:sessions:done',
    'flow:hello',
    'flow:ask:sent',
    'flow:ask:fail',
    'flow:reply',
    'flow:reply:end',
    'flow:live',
    'flow:api',
] as const;

/** 页面发给插件的消息名（插件那边认得的全集）。 */
export const flowKindsToPlugin = ['flow:ready', 'flow:ask', 'flow:sessions:sync', 'flow:api:done'] as const;

export type FlowKindFromPlugin = (typeof flowKindsFromPlugin)[number];
export type FlowKindToPlugin = (typeof flowKindsToPlugin)[number];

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

/** 插件推回页面的回信（投递回执／会话回话／那一轮结束／会话清单变了与刷新的成・败）＋握手。 */
export type FlowEvent =
    | { type: 'hello'; ver: string; sid: string }
    | { type: 'ask:sent'; askId: string; sid: string }
    | { type: 'ask:fail'; askId: string; sid: string; reason: string }
    | { type: 'reply'; sid: string; text: string; at: number }
    | { type: 'replyEnd'; sid: string; got: number; reason: string; why: string }
    /** 接收方现场状态（`state`＝start／thinking／tool／writing／idle·`name`＝工具名·`idle`＝清掉）。 */
    | { type: 'live'; sid: string; state: string; turn: number; step: number; name: string }
    | { type: 'sessions' }
    | { type: 'sessions:done'; ok: boolean; count: number; touched: number; scope: string; reason: string };

/** 插件 → 页面：换章（`flow:key`）与深链落点（`flow:locate`）——这两条要动壳，不归 `onFlow`。 */
export interface FlowNavigate {
    readonly kind: 'key' | 'locate';
    /** 消息里给的章（原样，未归一）。 */
    readonly chapter: string;
    /** `flow:locate` 的原始体（落点映射在 `channel.ts`）。 */
    readonly body: Record<string, unknown>;
}

/** 插件 → 页面：代发一笔（`flow:api`）。 */
export interface FlowApiCall {
    readonly id: string;
    readonly key: string;
    readonly input: Record<string, unknown>;
}

/** 解析出来的一条消息。 */
export type FromPlugin =
    | { readonly kind: 'navigate'; readonly data: FlowNavigate }
    | { readonly kind: 'event'; readonly data: FlowEvent }
    | { readonly kind: 'api'; readonly data: FlowApiCall };

/** 从 `unknown` 里取文本（取不到给空串·不抛）。 */
export function textOf(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

/** 从 `unknown` 里取数字（取不到或非有限数给 `fallback`）。 */
function numberOf(value: unknown, fallback: number): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

/** 从 `unknown` 里取对象（取不到给空对象）。 */
function objectOf(value: unknown): Record<string, unknown> {
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

/** 这个 `src` 与 `type` 是不是我们认得的插件消息（先粗判，避免对无关消息做解析）。 */
export function isFromPlugin(raw: unknown): boolean {
    if (typeof raw !== 'object' || raw === null) {
        return false;
    }
    const body = raw as Record<string, unknown>;
    if (body['src'] !== pluginSrc) {
        return false;
    }
    const type = textOf(body['type']);
    return (flowKindsFromPlugin as readonly string[]).includes(type);
}

/**
 * 解析一条插件发来的消息。
 *
 * 认不出（`src` 不对、`type` 不在清单里）＝`null`。认得但字段缺＝给空值，仍然返回一条——
 * 对面的插件版本可能比这份页面旧（新字段没有），整条丢掉会让「回执永远不落定」这种更难查的问题出现。
 */
export function parseFromPlugin(raw: unknown): FromPlugin | null {
    if (!isFromPlugin(raw)) {
        return null;
    }
    const body = raw as Record<string, unknown>;
    const type = textOf(body['type']);

    if (type === 'flow:key' || type === 'flow:locate') {
        return {
            kind: 'navigate',
            data: {
                kind: type === 'flow:key' ? 'key' : 'locate',
                chapter: type === 'flow:key' ? textOf(body['key']) : textOf(body['ch']),
                body,
            },
        };
    }
    if (type === 'flow:sessions') {
        return { kind: 'event', data: { type: 'sessions' } };
    }
    if (type === 'flow:sessions:done') {
        return {
            kind: 'event',
            data: {
                type: 'sessions:done',
                ok: body['ok'] === true,
                count: numberOf(body['count'], 0),
                touched: numberOf(body['touched'], 0),
                scope: textOf(body['scope']),
                reason: textOf(body['reason']),
            },
        };
    }
    if (type === 'flow:hello') {
        return { kind: 'event', data: { type: 'hello', ver: textOf(body['ver']), sid: textOf(body['sid']) } };
    }
    if (type === 'flow:ask:sent' || type === 'flow:ask:fail') {
        return {
            kind: 'event',
            data: {
                type: type === 'flow:ask:sent' ? 'ask:sent' : 'ask:fail',
                askId: textOf(body['askId']),
                sid: textOf(body['sid']),
                reason: type === 'flow:ask:fail' ? textOf(body['reason']) : '',
            },
        };
    }
    if (type === 'flow:reply') {
        return {
            kind: 'event',
            data: {
                type: 'reply',
                sid: textOf(body['sid']),
                text: textOf(body['text']),
                at: numberOf(body['at'], Date.now()),
            },
        };
    }
    if (type === 'flow:reply:end') {
        return {
            kind: 'event',
            data: {
                type: 'replyEnd',
                sid: textOf(body['sid']),
                got: numberOf(body['got'], 0),
                reason: textOf(body['reason']),
                why: textOf(body['why']),
            },
        };
    }
    if (type === 'flow:live') {
        return {
            kind: 'event',
            data: {
                type: 'live',
                sid: textOf(body['sid']),
                state: textOf(body['state']),
                turn: numberOf(body['turn'], 0),
                step: numberOf(body['step'], 0),
                name: textOf(body['name']),
            },
        };
    }
    // 只剩 `flow:api`（清单里最后一条，前面都判过了）。
    return {
        kind: 'api',
        data: { id: textOf(body['id']), key: textOf(body['key']), input: objectOf(body['input']) },
    };
}

/** 页面 → 插件：就绪。 */
export function buildReady(): Record<string, unknown> {
    return { type: 'flow:ready' satisfies FlowKindToPlugin };
}

/** 页面 → 插件：一笔处理请求。 */
export function buildAsk(item: FlowAskItem): Record<string, unknown> {
    // 引用只带得出 `path` 的（插件那侧同样只认带 path 的·条数不设上限·两边一个尺）。
    const refs = item.refs
        .filter((row) => row.path !== '')
        .map((row) => ({ path: row.path, words: row.words || 0, kind: row.kind }));
    return {
        type: 'flow:ask' satisfies FlowKindToPlugin,
        askId: item.askId,
        sid: item.sid,
        refs,
        text: item.text,
    };
}

/** 页面 → 插件：要它扫一遍宿主会话目录。 */
export function buildSessync(scope: 'all' | 'ws' | 'wsOnly', ws: string): Record<string, unknown> {
    return { type: 'flow:sessions:sync' satisfies FlowKindToPlugin, scope, ws };
}

/** 页面 → 插件：代发回执。 */
export function buildApiDone(out: {
    id: string;
    ok: boolean;
    data?: unknown;
    error?: string;
}): Record<string, unknown> {
    return { type: 'flow:api:done' satisfies FlowKindToPlugin, ...out };
}
