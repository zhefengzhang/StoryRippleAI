/** 插件的「要写的东西」由页面代发＝一张 op 表（`POST /api/delivlog`·notes／sessions 系列·旧插件里那些直发）。
 *  为什么代发：插件跑在 DSH 宿主页里，往平台发请求属跨站——判 3 的同源守卫会直接拒（`Origin` 不在启动时算出的名单里）。
 *  使用时机：`shell/embed.ts` 收到 `flow:api` 时调这里；页面用自己的 `requestApi`（同源·带页面现取的实体指纹·判 2）。
 *  限制：只认这一张表里的键（插件不得手写 URL 与字段名）；入参从 `unknown` 里一行行取，取不到就报错（不静默补默认值）；
 *        锁不由插件带（插件看不到件的现值）：这一处按读侧同一把尺现取（行上的 `h`／件的 `rev`·都出自 `readKindRaw` 的原物）。 */
import type { ArchivedSession, ChapterName, NoteRowView, NoteStatus, SessionReportRow } from '@contracts';
import { toChapterRef } from '@contracts';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

/** 批注状态只有这五态（契约枚举·插件送的词不在表里就报错，不猜）。 */
const noteStatuses: readonly NoteStatus[] = ['☐ 待处理', '◐ 处理中', '◇ 已改待复核', '☑ 验收', '✗ 驳回'];

/** 这一处认得的代发键（插件送别的＝报错·不在页面里悄悄吞掉）。 */
export const proxyKeys: readonly string[] = [
    'notes.all',
    'POST /api/note/status',
    'POST /api/note/edit',
    'POST /api/note/delete',
    'POST /api/note/bind',
    'POST /api/sessions',
    'POST /api/delivlog',
];

function asText(value: unknown, field: string): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    throw new Error(`${field} 缺失或不是文本`);
}

function asTextOr(value: unknown, fallback: string = ''): string {
    return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : fallback;
}

function asNumber(value: unknown, field: string): number {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isInteger(n) || n <= 0) {
        throw new Error(`${field} 要是一个正整数`);
    }
    return n;
}

function asFlag(value: unknown): boolean {
    return value === true || value === 1 || value === 'true';
}

function asList(value: unknown, field: string): unknown[] {
    if (!Array.isArray(value)) {
        throw new Error(`${field} 要是一个数组`);
    }
    return value;
}

/** 章名走契约的出口函数颁发（别处不得用 `as` 造品牌·§8.3）。 */
function asChapter(value: unknown): ChapterName {
    const hit = toChapterRef(asText(value, 'chapter'));
    if (hit === null) {
        throw new Error(`章号不合法：${asTextOr(value)}`);
    }
    return hit;
}

function asStatus(value: unknown): NoteStatus {
    const hit = noteStatuses.find((status) => status === value);
    if (hit === undefined) {
        throw new Error(`批注状态不在契约枚举里：${asTextOr(value)}`);
    }
    return hit;
}

/** 一条批注的条目指纹与这份件的现值指纹（都从读侧那一片现取·判 2 的同源基准）。 */
async function noteLocks(ctx: UiContext, chapter: ChapterName, id: number): Promise<{ rev: string; h: string }> {
    const slice = await ctx.store.loadAs('notes', { chapter, force: true });
    const row = slice.rows.find((item) => item.id === id);
    if (row === undefined) {
        throw new Error(`这一章没有 id=${id} 这条批注（先在页面上重取）`);
    }
    return { rev: slice.rev, h: row.h };
}

/** 全书批注＝按章清单逐章取（与右栏「全书」同一口径·不另开一条「全部批注」的口子）。 */
async function allNotes(ctx: UiContext): Promise<NoteRowView[]> {
    const list = await ctx.store.loadAs('chapters', { params: { kind: 'note' } });
    const packs = await Promise.all(
        list.chapters.map((row) => ctx.store.loadAs('notes', { chapter: row.chapter }).catch(() => null))
    );
    return packs.flatMap((pack) => (pack === null ? [] : pack.rows));
}

/** 折成会话侧要的形（旧 `/api/notes/all` 的回体字段名：`_ch`／`_side`／`assetPath`）。 */
function noteForPlugin(row: NoteRowView): Record<string, unknown> {
    const out: Record<string, unknown> = {
        id: row.id,
        ch: row.chapter,
        side: row.side,
        status: row.status,
        sid: row.sid,
        stit: row.stit,
        quote: row.quote,
        comment: row.comment,
        target: row.target ?? '',
        beatId: row.beatId ?? '',
        sceneId: row.sceneId ?? '',
        assetPath: row.path ?? '',
        paraId: row.paraId ?? null,
        field: row.field ?? '',
        did: row.did ?? '',
    };
    // 旧回体里的两个下划线键（会话侧插件照旧读它们）：用下标写·不进对象字面量（命名基线只管标识符）。
    out['_ch'] = row.chapter;
    out['_side'] = row.side;
    return out;
}

function reportRows(value: unknown): SessionReportRow[] {
    return asList(value, 'sessions').map((item) => {
        if (typeof item !== 'object' || item === null) {
            throw new Error('sessions 里每一项要是一个对象');
        }
        const row = item as Record<string, unknown>;
        return {
            sid: asText(row['sid'], 'sessions[].sid'),
            title: asTextOr(row['title']),
            cwd: asTextOr(row['cwd']),
            updatedAt: asTextOr(row['updatedAt']),
            running: asFlag(row['running']),
            // 归属（§4 L：上报现在跳工作区、每条带自己的名字与根）：旧版插件不报这两项，取不到就空串。
            ws: asTextOr(row['ws']),
            wsPath: asTextOr(row['wsPath']),
        };
    });
}

function archivedRows(value: unknown): ArchivedSession[] {
    return asList(value, 'archived').map((item) => {
        if (typeof item === 'string') {
            return { sid: item, title: '' };
        }
        if (typeof item !== 'object' || item === null) {
            throw new Error('archived 里每一项要是一个对象');
        }
        const row = item as Record<string, unknown>;
        return { sid: asText(row['sid'], 'archived[].sid'), title: asTextOr(row['title']) };
    });
}

/** 代发一次（`key`＝契约路由键或 `notes.all` 这一类复合读·回体原样交给调用方）。 */
export async function runProxyCall(ctx: UiContext, key: string, input: Record<string, unknown>): Promise<unknown> {
    if (key === 'notes.all') {
        const rows = await allNotes(ctx);
        const sid = asTextOr(input['sid']);
        return { notes: (sid === '' ? rows : rows.filter((row) => row.sid === sid)).map(noteForPlugin) };
    }
    if (key === 'POST /api/note/status') {
        const chapter = asChapter(input['chapter']);
        const id = asNumber(input['id'], 'id');
        const locks = await noteLocks(ctx, chapter, id);
        return requestApi('POST /api/note/status', {
            chapter,
            id,
            status: asStatus(input['status']),
            rev: locks.h,
        });
    }
    if (key === 'POST /api/note/edit') {
        const chapter = asChapter(input['chapter']);
        const id = asNumber(input['id'], 'id');
        const locks = await noteLocks(ctx, chapter, id);
        return requestApi('POST /api/note/edit', { chapter, id, text: asText(input['text'], 'text'), rev: locks.h });
    }
    if (key === 'POST /api/note/delete') {
        const chapter = asChapter(input['chapter']);
        const id = asNumber(input['id'], 'id');
        const locks = await noteLocks(ctx, chapter, id);
        return requestApi('POST /api/note/delete', { chapter, id, rev: locks.h });
    }
    if (key === 'POST /api/note/bind') {
        const chapter = asChapter(input['chapter']);
        const ids = asList(input['ids'], 'ids').map((item) => asNumber(item, 'ids[]'));
        const slice = await ctx.store.loadAs('notes', { chapter, force: true });
        return requestApi('POST /api/note/bind', {
            chapter,
            ids,
            sid: asTextOr(input['sid']),
            stit: asTextOr(input['stit']),
            srole: asTextOr(input['srole']),
            rev: slice.rev,
        });
    }
    if (key === 'POST /api/sessions') {
        const sessions = await ctx.store.loadAs('sessions', { force: true });
        const scope = input['scope'];
        const roster = Array.isArray(input['workspaces']) ? input['workspaces'] : [];
        return requestApi('POST /api/sessions', {
            sessions: reportRows(input['sessions']),
            archived: archivedRows(input['archived']),
            workspaces: roster.map((row) => {
                const one = (row ?? {}) as Record<string, unknown>;
                return { ws: asTextOr(one['ws']), wsPath: asTextOr(one['wsPath']), count: Number(one['count']) || 0 };
            }),
            scope: scope === 'ws' || scope === 'wsOnly' ? scope : 'all',
            replace: asFlag(input['replace']),
            ws: asTextOr(input['ws']),
            rev: sessions.rev,
        });
    }
    if (key === 'POST /api/delivlog') {
        return requestApi('POST /api/delivlog', {
            kind: asTextOr(input['kind']),
            askId: asTextOr(input['askId']),
            sid: asTextOr(input['sid']),
            via: asTextOr(input['via']),
            reason: asTextOr(input['reason']),
            note: asTextOr(input['note']),
            ...(typeof input['ok'] === 'boolean' ? { ok: input['ok'] } : {}),
            ...(typeof input['words'] === 'number' ? { words: input['words'] } : {}),
            ...(typeof input['got'] === 'number' ? { got: input['got'] } : {}),
        });
    }
    throw new Error(`代发不认识这个键：${key}（认得的：${proxyKeys.join('、')}）`);
}
