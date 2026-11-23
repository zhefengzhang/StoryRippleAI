/** 待带入清单＝按会话存在本机的一份（编号不重排·旧 `client.js:181-266` 同口径）。
 *  使用时机：页面划选（`flow:add`）与会话里划选都落这一份；发送时按这份拼协议块。
 *  限制：只存身份与引文，不存正文全文；旧版 `sent`／`awaiting` 两站并进 `processing`（读到就地迁一次）；
 *        同一条页面批注（`ch#noteId`）只入一次；「已发出／已验收」那两站最多留 `sentKeep` 条。 */
import { flowNoteLoc, railStateFromPageStatus, sentKeep } from './protocol';
import { bump, lsGet, lsSet } from './state';
import type { PageNote, PendingRow } from './types';

function pendingKey(sid: string): string {
    return 'dsh-novel-creator:pending:v1' + ':' + String(sid || 'none');
}

/** 页面批注的去重键：`ch#noteId`（旧清单里没有 `noteKey` 的就现算）。 */
export function noteKeyOf(row: PendingRow | null | undefined): string {
    if (!row) {
        return '';
    }
    if (row.noteKey) {
        return String(row.noteKey);
    }
    if (row.noteId && row.ch) {
        return `${String(row.ch)}#${Number(row.noteId)}`;
    }
    return '';
}

function asRow(value: unknown): PendingRow | null {
    if (typeof value !== 'object' || value === null) {
        return null;
    }
    return value as PendingRow;
}

export function loadPending(sid: string): PendingRow[] {
    try {
        const parsed: unknown = JSON.parse(lsGet(pendingKey(sid)) || '[]');
        if (!Array.isArray(parsed)) {
            return [];
        }
        // 旧版 `sent`（已发出）与 `awaiting`（待验收）两站都取消，并进处理中；
        // 同一页面批注的重复行（旧版 bug 造出来的）只留第一行。
        let migrated = 0;
        const seen = new Set<string>();
        const rows: PendingRow[] = [];
        for (const item of parsed) {
            let row = asRow(item);
            if (row === null) {
                continue;
            }
            if (row.state === 'sent' || row.state === 'awaiting') {
                migrated += 1;
                row = { ...row, state: 'processing' };
            }
            const key = noteKeyOf(row);
            if (key !== '') {
                if (seen.has(key)) {
                    migrated += 1;
                    continue;
                }
                seen.add(key);
                if (!row.noteKey) {
                    row = { ...row, noteKey: key };
                    migrated += 1;
                }
            }
            rows.push(row);
        }
        if (migrated > 0) {
            lsSet(pendingKey(sid), JSON.stringify(rows));
        }
        return rows;
    } catch {
        return [];
    }
}

export function savePending(sid: string, rows: readonly PendingRow[]): void {
    lsSet(pendingKey(sid), JSON.stringify(rows));
    bump();
}

export function addPending(sid: string, item: Partial<PendingRow>): PendingRow {
    const rows = loadPending(sid);
    const noteId = Number(item.noteId) || 0;
    const ch = item.ch ?? '';
    const key = noteId && ch ? `${ch}#${noteId}` : '';
    // 同一页面批注只入一次：页面重复发 `flow:add`、或同步时看到同一条，都不再开第二行。
    if (key !== '') {
        const dup = rows.find((row) => noteKeyOf(row) === key);
        if (dup !== undefined) {
            return dup;
        }
    }
    const max = rows.reduce((memo, row) => Math.max(memo, Number(row.number) || 0), 0);
    const row: PendingRow = {
        ...item,
        number: max + 1,
        at: Date.now(),
        origin: item.origin ?? 'flow',
        state: item.state ?? 'active',
        sessionId: sid,
        ...(key === '' ? {} : { noteKey: key }),
    };
    rows.push(row);
    savePending(sid, rows);
    return row;
}

export function activeRows(sid: string): PendingRow[] {
    return loadPending(sid).filter((row) => (row.state ?? 'active') === 'active');
}

export function railRows(sid: string, tab: string): PendingRow[] {
    const rows = loadPending(sid);
    if (tab === 'all') {
        return rows;
    }
    if (tab === 'processing') {
        return rows.filter((row) => row.state === 'processing');
    }
    if (tab === 'accepted') {
        return rows.filter((row) => row.state === 'accepted');
    }
    if (tab === 'parked') {
        return rows.filter((row) => row.state === 'parked');
    }
    return rows.filter((row) => (row.state ?? 'active') === 'active');
}

export function clearActiveRows(sid: string): void {
    savePending(
        sid,
        loadPending(sid).filter((row) => (row.state ?? 'active') !== 'active')
    );
}

export function doneRow(row: PendingRow): boolean {
    return row.state === 'processing' || row.state === 'accepted';
}

/** Enter 发出后这批自动进处理中；`sentAt` 是「发出过」的标记（气泡角标要用它）。 */
export function markSent(sid: string, numbers: readonly number[]): void {
    const wanted = new Set((numbers ?? []).map((n) => Number(n) || 0));
    const rows = loadPending(sid);
    let next: PendingRow[] = rows.map((row) =>
        wanted.has(Number(row.number) || 0) ? { ...row, state: 'processing', sentAt: Date.now() } : row
    );
    const done = next.filter(doneRow);
    if (done.length > sentKeep) {
        const drop = new Set(done.slice(0, done.length - sentKeep).map((row) => Number(row.number) || 0));
        next = next.filter((row) => !(doneRow(row) && drop.has(Number(row.number) || 0)));
    }
    savePending(sid, next);
}

/** 状态开关：accepted（已验收·绿）与其余各站之间来回切，记 `acceptedFrom` 供撤销验收回位。 */
export function setRowState(sid: string, number: number, state: string): void {
    savePending(
        sid,
        loadPending(sid).map((row) => {
            if ((Number(row.number) || 0) !== (Number(number) || 0)) {
                return row;
            }
            if (state === 'accepted') {
                return { ...row, state, acceptedAt: Date.now(), acceptedFrom: row.state ?? 'active' };
            }
            // 不保留验收标记：直接给 `undefined`（`JSON.stringify` 落掉这一对键·不靠 `delete`·§陷阱 7）。
            return { ...row, state, acceptedAt: undefined, acceptedFrom: undefined };
        })
    );
}

export function removePending(sid: string, number: number): void {
    savePending(
        sid,
        loadPending(sid).filter((row) => (Number(row.number) || 0) !== (Number(number) || 0))
    );
}

export function clearPending(sid: string): void {
    savePending(sid, []);
}

export function setNoteText(sid: string, number: number, note: string): PendingRow | undefined {
    const rows = loadPending(sid);
    const row = rows.find((item) => (Number(item.number) || 0) === (Number(number) || 0));
    savePending(
        sid,
        rows.map((item) => ((Number(item.number) || 0) === (Number(number) || 0) ? { ...item, note } : item))
    );
    return row;
}

export function patchPageStatus(sid: string, number: number, status: string): void {
    savePending(
        sid,
        loadPending(sid).map((row) =>
            (Number(row.number) || 0) === (Number(number) || 0) ? { ...row, pageStatus: status } : row
        )
    );
}

/** 把页面批注档里的一批并进本会话清单（有则改·无则补·编号不动）。 */
export function mergeFlowNotes(sid: string, notes: readonly PageNote[]): number {
    if (sid === '') {
        return 0;
    }
    const rows = loadPending(sid);
    const byKey = new Map(rows.filter((row) => noteKeyOf(row)).map((row) => [noteKeyOf(row), row]));
    const next = rows.slice();
    let changed = 0;
    for (const note of notes) {
        const ch = note._ch ?? note.ch ?? '';
        const id = Number(note.id) || 0;
        if (ch === '' || !id) {
            continue;
        }
        const key = `${ch}#${id}`;
        const loc = note.loc || flowNoteLoc(note);
        const pageStatus = note.status ?? '';
        const existing = byKey.get(key);
        const sent = Boolean(existing && existing.sentAt);
        // 页面已收口（☑／✗）而栏里还挂在待发＝旧行·以页面为准（不然已验收的批注会被再发一次）。
        const settled = /☑|✗/.test(pageStatus);
        const stale = settled && existing && (existing.state ?? 'active') === 'active';
        const state =
            existing && existing.pageStatus === pageStatus && !stale
                ? (existing.state ?? 'active')
                : railStateFromPageStatus(pageStatus, sent);
        const patch: Partial<PendingRow> = {
            number: 0,
            noteKey: key,
            noteId: id,
            ch,
            side: note._side ?? note.side ?? '',
            pageStatus,
            target: note.target ?? '',
            beatId: note.beatId ?? '',
            sceneId: note.sceneId ?? '',
            assetPath: note.assetPath ?? '',
            paraId: note.paraId ?? '',
            field: note.field ?? '',
            did: note.did ?? '',
            quote: note.quote ?? '',
            note: note.comment ?? '',
            sid: note.sid ?? '',
            stit: note.stit ?? '',
            loc,
            origin: 'flow',
            state,
        };
        if (existing) {
            const number = Number(existing.number) || 0;
            for (let at = 0; at < next.length; at += 1) {
                if ((Number(next[at]?.number) || 0) === number) {
                    next[at] = { ...next[at], ...patch, number };
                    break;
                }
            }
        } else {
            const max = next.reduce((memo, row) => Math.max(memo, Number(row.number) || 0), 0);
            next.push({ ...patch, number: max + 1, at: Date.now(), origin: 'flow', state: 'active', sessionId: sid });
        }
        changed += 1;
    }
    if (changed > 0) {
        savePending(sid, next);
    }
    return changed;
}
