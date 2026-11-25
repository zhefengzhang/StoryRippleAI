/** 「按条改」的规划器＝把一次「改哪一条」折成「整份 JSON 该变成什么」（纯函数·无 I/O）。
 *  使用时机：`POST /api/factdoc` 在写盘前调这里；页面拿回的新 `rev` 接着改下一条。
 *  限制：**只动被点名的那一条**——其余条目的对象与字段顺序原样保留（`JSON.stringify` 会按插入序输出，
 *        所以是「改这一条」而不是「整份重排」）；`facts` 的每条至少要有 `key`，`openQuestions` 的每条是一句话。 */
import type { FactDocRowList, FactDocWriteRequest } from '@contracts';
import { factDocRowFields, factDocRowKeyField, factDocTextFields } from '@contracts';

export interface FactWritePlan {
    /** 写完之后要落盘的整份对象（不合规＝null）。 */
    next: Record<string, unknown> | null;
    /** 不合规的原因（空串＝可以写）。 */
    error: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 一条事实的合规检查（`key` 必填；`value` 可以空——「方向已定、细节未落」是正常态）。 */
function normalizeFact(base: Record<string, unknown>): Record<string, unknown> {
    return {
        key: typeof base['key'] === 'string' ? base['key'] : '',
        value: typeof base['value'] === 'string' ? base['value'] : '',
        visibility: typeof base['visibility'] === 'string' ? base['visibility'] : 'written',
        cites: Array.isArray(base['cites']) ? base['cites'] : [],
        note: typeof base['note'] === 'string' ? base['note'] : '',
    };
}

/** 三张结构化格的新行拦下时那句原话里要填什么（屏上只演创作侧的话）。 */
const rowKeyLabels: Record<FactDocRowList, string> = {
    relations: '对方是谁',
    ledger: '什么账',
    paths: '到哪去',
};

/** 一次按条写的规划。 */
export function planFactDocWrite(raw: unknown, request: FactDocWriteRequest): FactWritePlan {
    if (!isRecord(raw)) {
        return { next: null, error: '这一份不是 JSON 对象，改不了' };
    }
    const doc: Record<string, unknown> = { ...raw };
    const listRaw = doc[request.list];
    const list: unknown[] = Array.isArray(listRaw) ? listRaw.slice() : [];

    if (request.op === 'delete') {
        if (request.index < 0 || request.index >= list.length) {
            return { next: null, error: `第 ${request.index + 1} 条不存在（这一份只有 ${list.length} 条）` };
        }
        list.splice(request.index, 1);
        doc[request.list] = list;
        return { next: doc, error: '' };
    }

    if (request.list === 'facts') {
        const patch = request.patch;
        if (request.index === -1) {
            const key = (patch.key ?? '').trim();
            if (key === '') {
                return { next: null, error: '新的一条要有字段名（key）' };
            }
            list.push(
                normalizeFact({ key, value: patch.value ?? '', visibility: patch.visibility ?? 'written', cites: [] })
            );
            doc[request.list] = list;
            return { next: doc, error: '' };
        }
        if (request.index >= list.length) {
            return { next: null, error: `第 ${request.index + 1} 条不存在（这一份只有 ${list.length} 条）` };
        }
        const current = isRecord(list[request.index]) ? (list[request.index] as Record<string, unknown>) : {};
        const merged = normalizeFact({
            key: patch.key ?? current['key'],
            value: patch.value ?? current['value'],
            visibility: patch.visibility ?? current['visibility'],
            cites: current['cites'],
        });
        if (typeof merged['key'] !== 'string' || merged['key'].trim() === '') {
            return { next: null, error: '字段名（key）不能空' };
        }
        list[request.index] = merged;
        doc[request.list] = list;
        return { next: doc, error: '' };
    }

    // 三张结构化格（关系／账面／动线）：按契约那张字段表重建这一行·没给的字段留原值（其余行连字节都不动）。
    const rowFields = (factDocRowFields as Record<string, readonly string[]>)[request.list];
    if (rowFields !== undefined) {
        const listKey = request.list as FactDocRowList;
        const keyField = factDocRowKeyField[listKey];
        if (request.index !== -1 && request.index >= list.length) {
            return { next: null, error: `第 ${request.index + 1} 条不存在（这一份只有 ${list.length} 条）` };
        }
        const patchMap = request.patch as Record<string, unknown>;
        const current = isRecord(list[request.index ?? -1]) ? (list[request.index] as Record<string, unknown>) : {};
        const merged: Record<string, string> = {};
        for (const field of rowFields) {
            const next = patchMap[field] ?? current[field];
            merged[field] = typeof next === 'string' ? next : '';
        }
        if (request.index === -1 && (merged[keyField] ?? '').trim() === '') {
            return { next: null, error: `新的一条要先填上${rowKeyLabels[listKey]}` };
        }
        if (request.index === -1) {
            list.push(merged);
        } else {
            list[request.index] = merged;
        }
        doc[request.list] = list;
        return { next: doc, error: '' };
    }

    // 三段自由文本（腔调／边界／知情）：整段换，空串＝清掉这一段。
    const textField = (factDocTextFields as readonly string[]).includes(request.list);
    if (textField) {
        doc[request.list] = request.text ?? '';
        return { next: doc, error: '' };
    }

    // openQuestions：每条就是一句话。
    const text = (request.patch.text ?? '').trim();
    if (request.index === -1) {
        if (text === '') {
            return { next: null, error: '新的一条要有内容' };
        }
        list.push(text);
        doc[request.list] = list;
        return { next: doc, error: '' };
    }
    if (request.index >= list.length) {
        return { next: null, error: `第 ${request.index + 1} 条不存在（这一份只有 ${list.length} 条）` };
    }
    if (text === '') {
        return { next: null, error: '这一条不能改成空（要删就点删）' };
    }
    list[request.index] = text;
    doc[request.list] = list;
    return { next: doc, error: '' };
}
