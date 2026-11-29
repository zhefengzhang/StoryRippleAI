/** 协议层＝页面↔插件那几条消息（＋这一批多的代发回执）与嵌页地址、处理请求块的形状（纯逻辑·不碰 DOM）。
 *  消息表（两边一字不差·旧 `client.js:11-15` 与旧页面 `tools/web/95-embed.js` 对照）：
 *    页→父 `{src:'plotflow', type:'flow:ready'}`／`{type:'flow:ask', askId, sid, refs, text}`／`{type:'flow:sessions:sync'}`（页面点「刷新会话清单」：要插件现在扫一遍宿主目录再上报）
 *    页→父 `{src:'plotflow', type:'flow:api:done', id, ok, data|error}`（这一批新增·代发回执）
 *    父→页 `{src:'dsh-novel-creator', type:'flow:key', key}`／`{type:'flow:sessions'}`／`{type:'flow:sessions:done', ok, count, touched, reason}`／`{type:'flow:api', id, key, input}`
 *  `flow:add`／`flow:status`／`flow:locate` 与「随消息发出」那一段批注块已随会话侧批注剥到独立插件·这里不再收也不再发。
 *  限制：只认我们页面发的、结构完整的消息；`postMessage` 的 targetOrigin 未知时不投递（不回落 `'*'`）。 */
import type { FlowMessage, SessionRecord } from './types';

/** 会话区标签的槽 id（照旧·宿主按这个认）。输入框上方 dock 与输入条工具位入口钮两条槽已随剥离交给独立插件。 */
export const viewId = 'novel-creator';
/** 页面发来的消息都带这个源名（旧协议沿用 `plotflow`）。 */
export const pageSrc = 'plotflow';
/** 我们发出去的消息都带这个源名（页面据此只收这一份插件的）。 */
export const pluginSrc = 'dsh-novel-creator';
/** 新平台的页面地址（旧件写死 8765 的 `/studio`·新平台是 8766 的 `/<屏>`·默认落工作台）。 */
export const defaultBase = 'http://127.0.0.1:8766/desk';
/** 页面靠这一句认出插件能不能对号回执（带 askId 的投递回执从 v3.1 起·现场状态 `flow:live` 从 v3.2 起）。 */
export const pluginVer = 'v3.2';
/** 等多久没等到 `flow:ready` 就报「页面没响应」。 */
export const readyMs = 12000;

export function originOf(url: string): string {
    try {
        const m = /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/?#]+)/.exec(String(url ?? ''));
        return m ? (m[1] ?? '') : '';
    } catch {
        return '';
    }
}

/** 旧插件在本机存过 `http://127.0.0.1:8765/studio`（Python 可视化服务那一档）·换平台后那个端口没人应答：源整个换成默认的（8766）。 */
function legacyVizOrigin(origin: string): string {
    const low = String(origin ?? '').toLowerCase();
    return low === 'http://127.0.0.1:8765' || low === 'http://localhost:8765' ? originOf(defaultBase) : origin;
}

/** 地址归一：只留源＋路径；旧件里存的 `/studio`·`/flow`（旧平台的单页写法）一律换成新平台的 `/desk`。 */
export function normalizeBase(base: string): string {
    let b = String(base ?? '').trim();
    if (b === '') {
        return defaultBase;
    }
    if (!/^https?:\/\//i.test(b)) {
        b = 'http://' + b;
    }
    const m = /^(https?:\/\/[^/?#]+)(\/[^?#]*)?/.exec(b);
    if (m === null) {
        return defaultBase;
    }
    const origin = legacyVizOrigin(m[1] ?? '');
    const path = m[2] ?? '';
    if (
        path === '' ||
        path === '/' ||
        path === '/studio' ||
        path === '/studio/' ||
        path === '/flow' ||
        path === '/flow/'
    ) {
        return origin + '/desk';
    }
    return origin + path;
}

/** 拼嵌页地址：新平台认 `?embed=1` 与 `?parent=<编码后的父源>`（`shell/embed.ts`），`s=` 是给页面认会话用的。 */
export function buildSrc(base: string, parentOrigin: string, sessionId: string): string {
    const clean = normalizeBase(base).replace(/[?#].*$/, '');
    const q = ['embed=1'];
    if (parentOrigin !== '') {
        q.push('parent=' + encodeURIComponent(parentOrigin));
    }
    if (sessionId !== '') {
        q.push('s=' + encodeURIComponent(sessionId));
    }
    return clean + (clean.indexOf('?') >= 0 ? '&' : '?') + q.join('&');
}

function textOf(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

/** 只收带 `path` 的引用行（页面送错形就不进这一批）。 */
function refLike(value: unknown): boolean {
    return (
        typeof value === 'object' &&
        value !== null &&
        typeof (value as { path?: unknown }).path === 'string' &&
        (value as { path: string }).path !== ''
    );
}

function toRef(value: unknown): AskRef {
    const row = value as { path?: unknown; words?: unknown; kind?: unknown };
    return {
        path: typeof row.path === 'string' ? row.path : '',
        words: typeof row.words === 'number' ? row.words : 0,
        kind: typeof row.kind === 'string' ? row.kind : '',
    };
}

/** 只认我们页面发的、结构完整的消息。 */
export function parseFlowMessage(data: unknown, allowedOrigin: string, eventOrigin: string): FlowMessage | null {
    if (!data || typeof data !== 'object') {
        return null;
    }
    const body = data as Record<string, unknown>;
    if (body['src'] !== pageSrc) {
        return null;
    }
    if (allowedOrigin !== '' && eventOrigin !== '' && allowedOrigin !== eventOrigin) {
        return null;
    }
    if (body['type'] === 'flow:ready') {
        return { kind: 'ready' };
    }
    if (body['type'] === 'flow:sessions:sync') {
        // 台面点名要拉哪一圈：`wsOnly`＝只取区名单、`ws`＝只取那一区的会话（`ws` 空串＝未分组那一区）。
        const scope = textOf(body['scope']);
        return {
            kind: 'sessync',
            scope: scope === 'ws' || scope === 'wsOnly' ? scope : 'all',
            ws: textOf(body['ws']),
        };
    }
    if (body['type'] === 'flow:api:done') {
        const rawError = body['error'];
        return {
            kind: 'api',
            id: textOf(body['id']),
            ok: body['ok'] === true,
            data: body['data'],
            error: typeof rawError === 'string' ? rawError : '',
        };
    }
    if (body['type'] === 'flow:ask') {
        const rawRefs: unknown = body['refs'];
        return {
            kind: 'ask',
            sid: textOf(body['sid']).trim(),
            askId: textOf(body['askId']).trim().slice(0, 40),
            refs: Array.isArray(rawRefs) ? rawRefs.filter(refLike).map(toRef) : [],
            text: textOf(body['text']).trim(),
        };
    }
    return null;
}

export function escAttr(value: unknown): string {
    return textOf(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** 处理请求块里的逐级引用。 */
export interface AskRef {
    path?: string;
    words?: number;
    kind?: string;
}

/** 处理请求块：@ 逐级引用（path/words）＋ 用户指令。与 annotation 同一信封风格，模型直接读。 */
export function askBlock(refs: readonly AskRef[], text: string): string {
    const head = '小说创作平台发来一个处理请求：';
    const body = refs
        .map((row) => {
            const words = Number(row.words) || 0;
            return (
                '<ref path="' +
                escAttr(row.path ?? '') +
                '"' +
                (words ? ' words="' + words + '"' : '') +
                (row.kind ? ' kind="' + escAttr(row.kind) + '"' : '') +
                '/>'
            );
        })
        .join('\n');
    return head + '\n' + body + '\n<ask>' + textOf(text) + '</ask>';
}

/** 会话 id 归一（宿主给的可能是一个对象，也可能直接是串）。 */
export function sidFrom(value: unknown): string {
    if (typeof value === 'string' && value !== '') {
        return value;
    }
    if (value && typeof value === 'object' && typeof (value as SessionRecord).id === 'string') {
        return String((value as SessionRecord).id);
    }
    return '';
}
