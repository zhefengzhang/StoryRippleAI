/** 把一批批注归到某个会话分区（旧基线 `viz_server.py:844 _post_api_notes_bind` 同口径）。
 *  使用时机：批注面的「归到绑定会话／解除绑定」（`POST /api/note/bind`·只页面同源）。
 *  限制：只改 `sid/stit/srole` 与 `updated`，别的字段一律不动（也不给旧条目添默认字段·§九）；
 *        `sid` 空＝清掉这三个字段（件里不留空字段）；没点到的条目原样留着。 */
import type { ChapterNotesFile, NoteRow } from '@contracts';

export interface NoteBindPlanInput {
    /** 本章批注件里原物。 */
    readonly current: ChapterNotesFile;
    readonly ids: readonly number[];
    readonly sid: string;
    readonly stit: string;
    readonly srole: string;
    /** 落盘时刻（`nowStamp()`）。 */
    readonly at: string;
}

export interface NoteBindPlan {
    /** 空串＝可写；否则给用户看的错误（调用方折成 404）。 */
    readonly error: string;
    readonly next: ChapterNotesFile;
    /** 实际改到的 id。 */
    readonly bound: number[];
    /** 要改但本章件里没有的 id（跨章批量时给界面交代）。 */
    readonly missing: number[];
}

/** 清掉三个绑定字段（件里不留空字段·旧基线 `pop` 同口径）。
 *  重建而不是 `delete`（D-12·§十七 6）：删属性会让对象从快模式转成字典模式，
 *  后续同形状的写入与指纹遍历全部去优化。`exactOptionalPropertyTypes` 开着，不能拿 `undefined` 占位。 */
function clearBinding(note: NoteRow): NoteRow {
    // 重建而非 `delete`（D-12·§十七 6：删属性会让对象从快模式转字典模式）；
    // 解构写法在仓里基线下要拿双重断言或下划线变量过关，都不如这一份直白。
    const keep: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(note)) {
        if (name !== 'sid' && name !== 'stit' && name !== 'srole') {
            keep[name] = value;
        }
    }
    return keep as NoteRow;
}

/** 算出改绑后的批注件（纯函数·不改入参）。 */
export function planNoteBind(input: NoteBindPlanInput): NoteBindPlan {
    const want = new Set(input.ids);
    const sid = input.sid.trim();
    const stit = input.stit.trim();
    const srole = input.srole.trim();
    const next: ChapterNotesFile = [];
    const bound: number[] = [];
    for (const note of input.current) {
        if (!want.has(note.id)) {
            next.push(note);
            continue;
        }
        const patched: NoteRow =
            sid === ''
                ? { ...clearBinding(note), updated: input.at }
                : { ...note, sid, stit, updated: input.at, ...(srole === '' ? {} : { srole }) };
        next.push(patched);
        bound.push(note.id);
    }
    if (bound.length === 0) {
        return { error: '这批 id 不在本章批注件里', next: input.current, bound: [], missing: [...want] };
    }
    const missing = input.ids.filter((id) => !bound.includes(id));
    return { error: '', next, bound, missing };
}
