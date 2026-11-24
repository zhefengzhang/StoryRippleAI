/** 宿主面适配＝这一份插件从 cordis 上下文里能摸到的那几样（会话清单、输入框句柄、工作区成员、按会话装载）。
 *  为什么单独一份：这些面没有公开约定（旧件里散在六处·按可见字段宽松认）·集中一处才看得出哪一面对不上。
 *  限制：拿不到就退回 DOM（`[data-conversation-session]`）·不静默猜；每条取数都包 `try`（宿主内部结构会变）；
 *        上报宿主会话目录那一笔不在这里（归 `writes.ts`·它要代发）。 */
import { sidFrom } from './protocol';
import { hostCtx, lsKeys, lsGet, seenSessionId, setNoticeTarget, setSeenSid } from './state';
import type {
    ComposerInput,
    DraftSnapshot,
    GatewayReply,
    ListService,
    SessionRecord,
    SessionReference,
    SessionsService,
} from './types';

/** 把「红字该落谁的 notice」接上（`state.notifyFail` 用它·卸载时交回空函数）。 */
export function installNoticeTarget(): void {
    setNoticeTarget(() => inputForSession(currentSessionId()));
}

export function uninstallNoticeTarget(): void {
    setNoticeTarget(() => null);
}

/** 会话容器上的那个 `data-conversation-session`（宿主内部缝·没有公开替代 API）。 */
export function domSessionId(): string {
    if (typeof document === 'undefined') {
        return '';
    }
    const host = document.querySelector<HTMLElement>('[data-conversation-session]');
    return (host && host.dataset ? host.dataset.conversationSession : '') || '';
}

function sessionsService(): SessionsService | null {
    const ctx = hostCtx();
    if (!ctx || typeof ctx.get !== 'function') {
        return null;
    }
    try {
        const raw: unknown = ctx.get('sessions');
        if (typeof raw !== 'object' || raw === null) {
            return null;
        }
        const cand = raw as Partial<SessionsService>;
        if (!cand.list || typeof cand.list.getSnapshot !== 'function') {
            return null;
        }
        return cand as SessionsService;
    } catch {
        return null;
    }
}

function listSnapshot(): ReturnType<ListService['getSnapshot']> | null {
    const sess = sessionsService();
    if (sess === null) {
        return null;
    }
    try {
        return sess.list.getSnapshot();
    } catch {
        return null;
    }
}

/** 当前会话 id：先看这一轮见过的 → 宿主清单的 `current` → DOM。 */
export function currentSessionId(): string {
    const seen = seenSessionId();
    if (seen !== '') {
        return seen;
    }
    const st = listSnapshot();
    const hit = st ? sidFrom(st.current) : '';
    if (hit !== '') {
        return hit;
    }
    return domSessionId();
}

/** 输入框句柄（宿主 CAS 面·`insertText` 带 `draftRev`）。 */
export function inputForSession(sid: string): ComposerInput | null {
    const ctx = hostCtx();
    if (!ctx || typeof ctx.get !== 'function' || sid === '') {
        return null;
    }
    try {
        const convRaw: unknown = ctx.get('conversation');
        if (typeof convRaw !== 'object' || convRaw === null) {
            return null;
        }
        const conv = convRaw as { input?: { for?(scope: unknown): ComposerInput | null } };
        if (!conv.input || typeof conv.input.for !== 'function') {
            return null;
        }
        const sess = sessionsService();
        const scope = sess && typeof sess.scope === 'function' ? sess.scope(sid) : null;
        if (!scope) {
            return null;
        }
        return conv.input.for(scope) || null;
    } catch {
        return null;
    }
}

export function focusComposerInput(sid: string): void {
    try {
        const input = inputForSession(sid);
        if (input && typeof input.focus === 'function') {
            input.focus();
        }
    } catch {
        /* 聚焦不成不影响入册 */
    }
}

export function snap(input: ComposerInput | null): DraftSnapshot | null {
    if (input === null) {
        return null;
    }
    try {
        const state: unknown = input.state.getSnapshot();
        if (typeof state !== 'object' || state === null) {
            return null;
        }
        const draft = (state as { draft?: unknown }).draft;
        return typeof draft === 'string' ? (state as DraftSnapshot) : null;
    } catch {
        return null;
    }
}

export function readDraft(input: ComposerInput | null): string {
    const state = snap(input);
    return state === null ? '' : state.draft;
}

/** 宿主目录里有没有这个会话（页面点名投递前先验存在·查不到就如实报错，不悄悄改道）。 */
export function hostSessionRecord(sid: string): SessionRecord | null {
    if (sid === '') {
        return null;
    }
    const st = listSnapshot();
    if (!st || !st.byId) {
        return null;
    }
    return st.byId[String(sid)] ?? null;
}

export interface HostSessionRow {
    sid: string;
    title: string;
    cwd: string;
    updatedAt: string;
    running: boolean;
    /** 这一笔属于哪个工作区（名与根路径·认不出＝空串）。§4 L：跨工作区的会话也要能报上去、能绑。 */
    ws: string;
    wsPath: string;
}

export interface HostDirectory {
    /** 全部未归档会话（不再只限承载会话那一组·每条带自己的归属 `ws`／`wsPath`·空白会话、subagent 派生会话、已归档会话不报）。 */
    items: HostSessionRow[];
    archived: { sid: string; title: string }[];
    wsName: string;
}

/** 工作区成员表按可见字段宽松识别（宿主的 workspace 结构没有公开约定）·一次取 snapshot 给两处用。 */
function workspaceRows(): Record<string, unknown>[] | null {
    const ctx = hostCtx();
    if (!ctx || typeof ctx.get !== 'function') {
        return null;
    }
    try {
        const wsRaw: unknown = ctx.get('workspaces');
        if (typeof wsRaw !== 'object' || wsRaw === null) {
            return null;
        }
        const ws = wsRaw as { list?: { getSnapshot(): { items?: unknown[] } } };
        const wst = ws.list && typeof ws.list.getSnapshot === 'function' ? ws.list.getSnapshot() : null;
        // 宿主真源是 `WorkspaceSnapshot.items`（`api/workspace-controller/src/client/model.ts`）——
        // 早先猜的 `workspaces`／`groups`／`list` 三个都不存在，所以 rows 永远 null、每条会话 `ws` 空串。
        const rows = wst?.items ?? null;
        return Array.isArray(rows) ? (rows as Record<string, unknown>[]) : null;
    } catch {
        return null;
    }
}

/** sid 所在的那一组（承载会话那一组的工作区名还在用它）。 */
function workspaceOf(sid: string): { ids: string[]; name: string } | null {
    if (sid === '') {
        return null;
    }
    const rows = workspaceRows();
    if (rows === null) {
        return null;
    }
    for (const group of rows) {
        const ids = memberIds(group);
        if (ids.indexOf(sid) >= 0) {
            return { ids, name: firstText(group, ['name', 'title', 'label']) };
        }
    }
    return null;
}

/** 整份工作区表一次建成 `sid → { 名, 根路径 }`（§4 L：逐条查归属·不每条调一次 `ctx.get()`）。同名 sid 落在多组时按表里先出现的·不猜。 */
function workspaceTable(): Map<string, { name: string; path: string }> {
    const table = new Map<string, { name: string; path: string }>();
    const rows = workspaceRows();
    if (rows === null) {
        return table;
    }
    for (const group of rows) {
        const name = firstText(group, ['name', 'title', 'label']);
        const root = firstText(group, ['path', 'rootPath', 'root', 'dir', 'cwd']);
        for (const id of memberIds(group)) {
            if (!table.has(id)) {
                table.set(id, { name, path: root });
            }
        }
    }
    return table;
}

/** 一个工作区条目里的成员 id（宿主给的形式不统一：id 串数组或对象数组）。 */
function memberIds(group: Record<string, unknown>): string[] {
    const out: string[] = [];
    for (const key of ['sessionIds', 'ids', 'sessions', 'children']) {
        const value: unknown = group[key];
        if (Array.isArray(value)) {
            for (const entry of value) {
                const id = entryId(entry);
                if (id !== '') {
                    out.push(id);
                }
            }
        }
    }
    return out;
}

function entryId(value: unknown): string {
    if (typeof value === 'string' || typeof value === 'number') {
        return String(value);
    }
    if (typeof value === 'object' && value !== null) {
        const row = value as Record<string, unknown>;
        const id: unknown = row['id'] ?? row['sid'];
        return typeof id === 'string' || typeof id === 'number' ? String(id) : '';
    }
    return '';
}

/** 取第一个不是空串的文本字段（宿主给的名字字段不统一）。 */
function firstText(group: Record<string, unknown>, keys: readonly string[]): string {
    for (const key of keys) {
        const value: unknown = group[key];
        if (typeof value === 'string' && value !== '') {
            return value;
        }
    }
    return '';
}

function archivedIds(): string[] {
    const ctx = hostCtx();
    if (!ctx || typeof ctx.get !== 'function') {
        return [];
    }
    try {
        const wsRaw: unknown = ctx.get('workspaces');
        const ws =
            typeof wsRaw === 'object' && wsRaw !== null
                ? (wsRaw as { list?: { getSnapshot(): { archivedSessionIds?: string[] } } })
                : null;
        const wst = ws && ws.list && typeof ws.list.getSnapshot === 'function' ? ws.list.getSnapshot() : null;
        return Array.isArray(wst?.archivedSessionIds) ? wst.archivedSessionIds.map((x) => String(x)) : [];
    } catch {
        return [];
    }
}

/** 宿主会话目录（上报用的那一圈取数·旧 `client.js:502-570` 同一取数路径）。 */
export function hostDirectory(sid: string): HostDirectory {
    const out: HostDirectory = { items: [], archived: [], wsName: '' };
    const st = listSnapshot();
    if (st === null) {
        return out;
    }
    const me: SessionRecord = (sid && st.byId ? st.byId[sid] : null) ?? {};
    const archived = archivedIds();
    out.archived = archived
        .map((x) => {
            const row = st.byId ? st.byId[String(x)] : null;
            return { sid: String(x), title: String((row && (row.displayTitle || row.title)) || '') };
        })
        .filter((row) => row.sid !== '')
        .slice(0, 4000);
    const group = workspaceOf(sid);
    out.wsName = group ? group.name : '';
    const table = workspaceTable();
    const seen = new Set<string>();
    const ids = Array.isArray(st.ids) ? st.ids : [];
    for (const id of ids) {
        const row = st.byId ? st.byId[id] : null;
        if (!row || row.blank || row.origin === 'subagent') {
            continue;
        }
        const key = String(row.id || id);
        if (key === '' || seen.has(key) || archived.indexOf(key) >= 0) {
            continue;
        }
        const owner = table.get(key);
        seen.add(key);
        out.items.push({
            sid: key,
            title: String(row.displayTitle || row.title || ''),
            cwd: String(row.cwd ?? ''),
            updatedAt: String(row.updatedAt ?? ''),
            running: row.running === true,
            ws: owner ? owner.name : '',
            wsPath: owner ? owner.path : '',
        });
    }
    if (out.items.length === 0 && sid !== '') {
        const mine = table.get(String(sid));
        out.items = [
            {
                sid: String(sid),
                title: String(me.displayTitle || me.title || ''),
                cwd: String(me.cwd ?? ''),
                updatedAt: String(me.updatedAt ?? ''),
                running: me.running === true,
                ws: mine ? mine.name : out.wsName,
                wsPath: mine ? mine.path : '',
            },
        ];
    }
    return out;
}

/** 按 sid 把那条会话装载起来·用它自己的 `prompt`（界面上发消息走的就是它·空闲会话会开始一轮）。 */
export function usingSession(
    sid: string,
    fn: (reference: SessionReference) => Promise<unknown>
): Promise<unknown> | null {
    const sess = sessionsService();
    if (sess === null || typeof sess.using !== 'function') {
        return null;
    }
    return sess.using(sid, { source: 'gateway' }, fn);
}

/** 盯住那条会话的事件窗口（回件盯梢）·拿不到面＝null（调用侧如实报错）。 */
export function retainSession(sid: string): SessionReference | null {
    const sess = sessionsService();
    if (sess === null || typeof sess.retain !== 'function') {
        return null;
    }
    try {
        return sess.retain(sid, { source: 'gateway' });
    } catch {
        return null;
    }
}

/** 网关面（跳会话插件 `session_send` 用的就是那条 RPC·会把没在跑的会话唤醒）。 */
export function gatewayPrompt(): ((call: Record<string, unknown>) => Promise<GatewayReply>) | null {
    const ctx = hostCtx();
    if (ctx === null || typeof ctx.get !== 'function') {
        return null;
    }
    try {
        const raw: unknown = ctx.get('remote');
        if (typeof raw !== 'object' || raw === null) {
            return null;
        }
        const gw = raw as { session?: { prompt?: unknown } };
        const prompt = gw.session && gw.session.prompt;
        return typeof prompt === 'function'
            ? (prompt as (call: Record<string, unknown>) => Promise<GatewayReply>)
            : null;
    } catch {
        return null;
    }
}
/** 标签与 dock 都按会话存清单·这一句把「这一轮见过的会话」记住（宿主句柄拿不到时还有 DOM 源）。 */
export function rememberSession(value: unknown): void {
    setSeenSid(sidFrom(value));
}

/** 本机存的页面地址（面板顶部那排可改·旧 `LS_BASE` 同键）。 */
export function storedBase(): string {
    return lsGet(lsKeys.base) ?? '';
}
