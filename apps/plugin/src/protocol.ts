/** 协议层＝页面↔插件那三条（＋这一批多的代发回执）与「随消息发出」的那一段文本形状（纯逻辑·不碰 DOM）。
 *  消息表（两边一字不差·旧 `client.js:11-15` 与旧页面 `tools/web/95-embed.js` 对照）：
 *    页→父 `{src:'plotflow', type:'flow:ready'}`／`{type:'flow:add', noteId, loc, quote, note, field, did, beatId, sceneId, paraId, ch, target}`／`{type:'flow:status', ch}`／`{type:'flow:ask', askId, sid, refs, text}`／`{type:'flow:sessions:sync'}`（页面点「刷新会话清单」：要插件现在扫一遍宿主目录再上报）
 *    页→父 `{src:'plotflow', type:'flow:api:done', id, ok, data|error}`（这一批新增·代发回执）
 *    父→页 `{src:'dsh-novel-creator', type:'flow:key', key}`／`{type:'flow:locate', ch, beatId, did, field, sceneId, assetPath, paraId, target}`／`{type:'flow:sessions'}`／`{type:'flow:sessions:done', ok, count, touched, reason}`／`{type:'flow:api', id, key, input}`
 *  限制：只认我们页面发的、结构完整的消息；`postMessage` 的 targetOrigin 未知时不投递（不回落 `'*'`）。 */
import type { FlowMessage, SessionRecord } from './types';

/** 会话区标签／输入框上方 dock／输入条工具位入口钮的槽 id（照旧·宿主按这些认）。 */
export const viewId = 'novel-creator';
export const dockId = 'novel-creator-pending';
export const handleId = 'novel-creator-rail-handle';
/** 页面发来的消息都带这个源名（旧协议沿用 `plotflow`）。 */
export const pageSrc = 'plotflow';
/** 我们发出去的消息都带这个源名（页面据此只收这一份插件的）。 */
export const pluginSrc = 'dsh-novel-creator';
/** 新平台的页面地址（旧件写死 8765 的 `/studio`·新平台是 8766 的 `/<屏>`·默认落工作台）。 */
export const defaultBase = 'http://127.0.0.1:8766/desk';
/** 页面靠这一句认出插件能不能对号回执（带 askId 的投递回执从 v3.1 起）。 */
export const pluginVer = 'v3.1';
/** 等多久没等到 `flow:ready` 就报「页面没响应」。 */
export const readyMs = 12000;
/** 已发出／已验收那两站最多留几条（再多就从清单里摘掉）。 */
export const sentKeep = 40;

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
    if (body['type'] === 'flow:status') {
        return { kind: 'status', ch: textOf(body['ch']) };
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
            refs: Array.isArray(rawRefs) ? rawRefs.filter(refLike).slice(0, 8).map(toRef) : [],
            text: textOf(body['text']).trim(),
        };
    }
    if (body['type'] === 'flow:add') {
        const quote = textOf(body['quote']).trim();
        if (quote === '') {
            return null;
        }
        return {
            kind: 'add',
            quote,
            noteId: Number(body['noteId']) || 0,
            loc: textOf(body['loc']),
            note: textOf(body['note']),
            field: textOf(body['field']),
            did: textOf(body['did']),
            beatId: textOf(body['beatId']),
            sceneId: textOf(body['sceneId']),
            assetPath: textOf(body['assetPath']),
            paraId: textOf(body['paraId']),
            ch: textOf(body['ch']),
            target: textOf(body['target']),
        };
    }
    return null;
}

export function escAttr(value: unknown): string {
    return textOf(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** 随消息发出的那一条里每一行的形状（页面划选与会话划选共用）。 */
export interface ProtocolRow {
    origin?: string;
    loc?: string;
    quote?: string;
    note?: string;
    number?: number;
}

/** 处理请求块里的逐级引用。 */
export interface AskRef {
    path?: string;
    words?: number;
    kind?: string;
}

/** 给模型的形态（对齐 dsh-sidenote wire v3）：首行＋每条一个 XML 块，无注解不写 `<note>`，引文全文不截断。 */
export function protocolBlock(rows: readonly ProtocolRow[]): string {
    const list = rows;
    if (list.length === 0) {
        return '';
    }
    const chat = list.filter((row) => (row.origin ?? 'flow') === 'chat').length;
    const from =
        chat === 0
            ? '来自小说创作平台的划选'
            : chat === list.length
              ? '来自会话内容里的划选'
              : '来自会话内容与小说创作平台的划选';
    const head = '我批注了以下 ' + list.length + ' 处内容（' + from + '）：';
    const body = list
        .map((row, at) => {
            const loc = row.loc ? ' loc="' + escAttr(row.loc) + '"' : '';
            const quote = '<quote>' + textOf(row.quote) + '</quote>';
            const note = textOf(row.note).trim();
            return (
                '<annotation id="' +
                (row.number || at + 1) +
                '"' +
                loc +
                '>\n' +
                quote +
                (note ? '\n<note>' + note + '</note>' : '') +
                '\n</annotation>'
            );
        })
        .join('\n');
    return head + '\n' + body;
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

/** 要插进草稿的那一段（协议块＋后面接正文时的分隔）——与 sidenote 的 prefix 口径一致。 */
export function computePrefix(block: string, restIsBlank: boolean): string {
    if (block === '') {
        return '';
    }
    return block + (restIsBlank ? '' : '\n\n');
}

export function hasReferences(state: unknown): boolean {
    if (typeof state !== 'object' || state === null) {
        return false;
    }
    const occurrences: unknown = (state as { occurrences?: unknown }).occurrences;
    return Array.isArray(occurrences) && occurrences.length > 0;
}

export function brief(text: string, cap?: number): string {
    const t = String(text ?? '')
        .replace(/\s+/g, ' ')
        .trim();
    const limit = cap ?? 46;
    return t.length > limit ? t.slice(0, limit) + '…' : t;
}

/** 页面批注状态词 → 栏里那一行的站（旧 `client.js:348` 同判序）。 */
export function railStateFromPageStatus(status: string, sent: boolean): string {
    const s = String(status ?? '');
    if (s.indexOf('☑') >= 0) {
        return 'accepted';
    }
    if (s.indexOf('✗') >= 0) {
        return 'parked';
    }
    if (s.indexOf('◇') >= 0) {
        return 'processing';
    }
    return sent ? 'processing' : 'active';
}

/** 栏里那一行切站 → 写回页面的状态词（旧 `client.js:356`）。 */
export function pageStatusFromRailState(state: string): string {
    if (state === 'accepted') {
        return '☑ 验收';
    }
    if (state === 'parked') {
        return '✗ 驳回';
    }
    return '☐ 待处理';
}

/** 一条批注落在哪的读数（旧 `flowNoteLoc`·页面没给 `loc` 时现算）。 */
export function flowNoteLoc(note: {
    target?: string;
    beatId?: string;
    field?: string;
    sceneId?: string;
    paraId?: number | string | null;
}): string {
    const target = note.target || 'chapter';
    if (target === 'beat') {
        return '拍 ' + (note.beatId ?? '') + (note.field ? '·' + note.field : '');
    }
    if (target === 'scene') {
        return '批 ' + (note.sceneId ?? '');
    }
    if (target === 'asset') {
        return '资产卡';
    }
    if (target === 'para') {
        return '¶' + (note.paraId === undefined || note.paraId === null ? '?' : note.paraId);
    }
    return '整章';
}

export function stateLabel(state: string): string {
    if (state === 'accepted') {
        return '已验收';
    }
    if (state === 'processing') {
        return '处理中';
    }
    if (state === 'parked') {
        return '已移出';
    }
    return '待发送';
}

export function sourceLabel(row: { origin?: string; target?: string } | null): string {
    if (row && row.origin === 'chat') {
        return '会话';
    }
    if (row && row.target === 'asset') {
        return '资产卡';
    }
    if (row && row.target === 'chapter') {
        return '整章';
    }
    return '小说创作平台';
}

/** 已发消息里的协议块（首行＋逐条 annotation＋可选 note）·兼容 dsh-sidenote 的 reflow 块。 */
export const foldHead = '我批注了以下';
export const headerRe = /^我批注了以下\s*(\d+)\s*处内容[^\n]*：\n/;
export const blockRe =
    /^<annotation id="(\d+)"(?: loc="([^"]*)")?>\n<quote>([\s\S]*?)<\/quote>(?:\n<note>([\s\S]*?)<\/note>)?\n<\/annotation>/;
export const reflowRe = /^<reflow source="([^"]*)"(?: reason="[^"]*")?>\n([\s\S]*?)\n<\/reflow>/;

export interface ProtocolPrefix {
    length: number;
    count: number;
    items: { id: number; loc: string; quote: string; note: string; kind?: string }[];
    reflows: number;
}

/** 协议前缀解析（兼容本插件与 dsh-sidenote 两种首行·卸载 sidenote 后旧消息照样折叠）。 */
export function parseProtocolPrefix(text: string): ProtocolPrefix | null {
    const s = String(text ?? '');
    const head = headerRe.exec(s);
    if (head === null) {
        return null;
    }
    const headText = head[0];
    let pos = headText.length;
    const items: ProtocolPrefix['items'] = [];
    while (pos < s.length) {
        const m = blockRe.exec(s.slice(pos));
        if (m === null) {
            break;
        }
        items.push({ id: Number(m[1]) || items.length + 1, loc: m[2] ?? '', quote: m[3] ?? '', note: m[4] ?? '' });
        pos += m[0].length;
        if (s.charAt(pos) === '\n') {
            pos += 1;
        }
    }
    // 顺带认 dsh-sidenote 的 reflow 块（<reflow source="…" reason="…">…</reflow>）：
    // 功能不搬，但历史消息里若已有这种块，卸载 sidenote 后不能让它以原文摊开。
    let reflows = 0;
    while (pos < s.length) {
        const gap = pos;
        while (pos < s.length && (s.charAt(pos) === '\n' || s.charAt(pos) === '\r')) {
            pos += 1;
        }
        const m = reflowRe.exec(s.slice(pos));
        if (m === null) {
            pos = gap;
            break;
        }
        const body = m[2] ?? '';
        const q = /<问>([\s\S]*?)<\/问>/.exec(body);
        const answer = /<答>([\s\S]*?)<\/答>/.exec(body);
        items.push({
            id: items.length + 1,
            loc: m[1] ?? '',
            kind: 'reflow',
            quote: answer ? (answer[1] ?? '') : body,
            note: q ? (q[1] ?? '') : '',
        });
        reflows += 1;
        pos += m[0].length;
    }
    if (items.length === 0) {
        return null;
    }
    return { length: pos, count: items.length, items, reflows };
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

/** 工作区/路径归一口径（宿主给的反斜杠与大小写不一）。 */
export function normCwd(value: unknown): string {
    return textOf(value).split('\\').join('/').split('/').filter(Boolean).join('/').toLowerCase();
}

export function hhmm(ts: number): string {
    try {
        const d = new Date(Number(ts) || Date.now());
        const p = (n: number): string => (n < 10 ? '0' + n : String(n));
        return p(d.getHours()) + ':' + p(d.getMinutes());
    } catch {
        return '';
    }
}
