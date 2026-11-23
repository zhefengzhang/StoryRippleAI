/** 会话请求条目的归一（旧 `_post_api_sessreq`（`viz_server.py:1403-1447`）的字段上限与默认值口径）。
 *  使用时机：写回前把入参归一；读侧算切片指纹也走这一份（两侧同尺·409 不会假报）。
 *  限制：种类与状态取受控词（旧 `REQ_KINDS`／四态）；条目上限 12；字段按旧上限截长。
 *  与旧口径的一处差别：旧的对 name 跑 `safe_name`（章名归一），会把非章名（世界观条目名、资产路径）改形；
 *  这里只做 trim＋截长，章名归一交给按章取数的那一侧（`toChapterRef`）。 */
import type { ContentHash, SessReqItem, SessReqKind, SessReqState } from '@contracts';
import { isSessReqKind, sessReqStates } from '@contracts';
import { digest } from '@runtime/core';

/** 队列条目上限（旧 `viz_server.py:1414` 的 `items[:12]`）。 */
export const sessReqMaxItems = 12;

/** 落盘时写的件形状（旧件就是这个形状·`schemaVersion` 1）。 */
export interface SessReqFileDraft {
    schemaVersion: number;
    updatedAt: string;
    items: SessReqItem[];
}

function clip(text: unknown, max: number): string {
    return typeof text === 'string' ? text.trim().slice(0, max) : '';
}

function toInt(text: unknown): number {
    const n = typeof text === 'number' ? text : Number(typeof text === 'string' ? text : NaN);
    return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
}

/** 种类守卫复用契约那一份（D-30）：受控词只在 `sessreqFile.ts` 里定一处，这里不再写名单也不再 `as`。 */
function kindOf(raw: unknown): SessReqKind | null {
    return isSessReqKind(raw) ? raw : null;
}

function stateOf(raw: unknown): SessReqState {
    const st = typeof raw === 'string' ? raw.trim() : '';
    return (sessReqStates as readonly string[]).includes(st) ? (st as SessReqState) : 'sent';
}

/** 归一一条；种类不认或缺对象名＝回 null（旧口径＝静默跳过这一条）。
 *  `atFallback`：没给投递时刻时补什么——写回侧补当前秒（旧 `int(time.time())` 同口径），
 *  读侧算指纹时补 0（不能拿当下时间当默认·否则两次读的队列指纹会飘）。 */
export function normalizeSessReqItem(raw: unknown, atFallback: number = 0): SessReqItem | null {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        return null;
    }
    const record = raw as Record<string, unknown>;
    const kind = kindOf(record.kind);
    const name = clip(record.name, 120);
    if (kind === null || name === '') {
        return null;
    }
    const at = toInt(record.at) || atFallback;
    const baseRaw = record.base;
    const base = baseRaw === null || baseRaw === undefined ? null : toInt(baseRaw);
    const idRaw = clip(record.id, 40);
    return {
        id: idRaw === '' ? `r${at}` : idRaw,
        kind,
        name,
        title: clip(record.title, 120) || name,
        at,
        state: stateOf(record.state),
        base,
        expect: clip(record.expect, 160),
        expectId: clip(record.expectId, 40),
        sid: clip(record.sid, 80),
        askId: clip(record.askId, 40),
        note: clip(record.note, 200),
        ask: typeof record.ask === 'string' ? record.ask.trim().slice(0, 4000) : '',
        reason: clip(record.reason, 300),
        who: clip(record.who, 120),
    };
}

/** 归一整个队列（截到上限·数出被丢掉的条目数）。`atFallback` 同上：写回侧传当前秒·读侧传 0。 */
export function normalizeSessReqItems(
    raw: readonly unknown[],
    atFallback: number = 0
): { items: SessReqItem[]; dropped: number } {
    const items: SessReqItem[] = [];
    let dropped = 0;
    // 超出上限的尾部条目＝旧口径「取前 12 条」（旧 `viz_server.py:1414` 的 `items[:12]`）·不静默丢
    for (const entry of raw.slice(0, sessReqMaxItems)) {
        const one = normalizeSessReqItem(entry, atFallback);
        if (one === null) {
            dropped += 1;
            continue;
        }
        items.push(one);
    }
    // 上限之外的尾部条目也计入（上面只归一窗口内的·这一行补上窗口外的数）
    dropped += Math.max(0, raw.length - sessReqMaxItems);
    return { items, dropped };
}

/** 队列内容指纹（写回 409 的锁·读侧与写侧同一把尺）。 */
export function sessReqRevOf(items: readonly SessReqItem[]): ContentHash {
    return digest(items);
}
