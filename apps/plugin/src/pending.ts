/** 待带入清单＝按会话存在本机的一份（编号不重排·旧 `client.js:181-266` 同口径）。
 *  使用时机：会话里划选的批注落这一份；发送时按这份拼协议块。
 *  限制：只存身份与引文，不存正文全文；旧版 `sent`／`awaiting` 两站并进 `processing`（读到就地迁一次）；
 *        「已发出／已验收」那两站最多留 `sentKeep` 条；
 *        创作平台里的批注不再并进这份（负责人 2026-11-24 判：不再转发到 DSH 会话内的批注管理面板）。 */
import { sentKeep } from './protocol';
import { bump, lsGet, lsSet } from './state';
import type { PendingRow } from './types';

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
