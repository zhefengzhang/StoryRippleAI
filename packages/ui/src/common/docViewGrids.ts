/** 事实档的三张结构化格（关系／账面／动线）＝卡面与图详情共用的一份渲染与一份列定义（负责人 2026-11-27 定：按类加格后要在四处同一把尺——这里是「页面读＋页面改」那一路）。
 *  口径：列名与标题只在这里定一次（受控词原文不上屏·§5 第 14 条）；没行的格只在**给了写入口**时才摆（只读场景不摆空框）。
 *  写入口：`onRowOp`（改／删这一行）与 `onAddRow`（加一行）由调用方给；不给就纯读。
 *  限制：零新增 CSS——表用现成的 `.md table`，钮用现成的 `.act`；`data-line` 行号照旧只由游标发。 */
import type { FactDoc, FactDocRowList } from '@contracts';
import { factDocRowFields } from '@contracts';
import { appendAddRow, appendItemOps } from '@ui/common/docViewParts';
import { el } from '@ui/runtime/dom';
import type { LineCursor } from '@ui/common/docView';
import * as ds from '@ui/design-system/pill.css';

/** 一列：`key` 是契约里的字段名，`label` 是屏上的话。 */
export interface GridColumn {
    key: string;
    label: string;
    /** 这一列可能很长（约束与视角／备注）：编辑框给多行。 */
    multiline?: boolean;
}

/** 字段名 → 屏上的话（受控词不上屏·§5 第 14 条）。列清单不在这再写一遍：取契约那张 `factDocRowFields`（写回口与界面一把尺）。 */
const fieldLabels: Record<string, string> = {
    to: '对方',
    kind: '形态',
    note: '约束与本方视角',
    item: '什么账',
    qty: '量',
    quota: '额度',
    inOut: '进出',
    balance: '结存',
    chapter: '算到哪章',
    via: '经由',
    from: '从',
};

/** 某一格的列（按契约字段序·长文本那一格给多行框）。 */
function columnsOf(list: FactDocRowList): readonly GridColumn[] {
    return factDocRowFields[list].map((key) => ({
        key,
        label: fieldLabels[key] ?? key,
        ...(key === 'note' ? { multiline: true } : {}),
    }));
}

/** 一张格的定义（写回口的 `list` 名、屏上标题、加一行那句怎么说）。 */
export interface GridSpec {
    list: FactDocRowList;
    title: string;
    addLabel: string;
    columns: readonly GridColumn[];
}

export const factGridSpecs: readonly GridSpec[] = [
    { list: 'relations', title: '关系', addLabel: '加一行关系', columns: columnsOf('relations') },
    { list: 'ledger', title: '账面', addLabel: '加一行账面', columns: columnsOf('ledger') },
    { list: 'paths', title: '动线', addLabel: '加一条动线', columns: columnsOf('paths') },
];

/** 这一格在档里的那个数组（按 `list` 取·类型不收拢就别让调用方做转换）。 */
function rowsOf(doc: FactDoc, list: FactDocRowList): readonly Record<string, unknown>[] {
    if (list === 'relations') {
        return doc.relations;
    }
    if (list === 'ledger') {
        return doc.ledger;
    }
    return doc.paths;
}

/** 这一格的那几行（给写回口取当前行用·与渲染同一把尺）。 */
export function gridRows(doc: FactDoc, list: FactDocRowList): readonly Record<string, unknown>[] {
    return rowsOf(doc, list);
}

/** 一格取成可编辑的文本值（非字符串一律当空·不给界面摆 `[object Object]`）。 */
export function rowValues(spec: GridSpec, row: Record<string, unknown> | null): Record<string, string> {
    const out: Record<string, string> = {};
    for (const column of spec.columns) {
        const value = row === null ? undefined : row[column.key];
        out[column.key] = typeof value === 'string' ? value : '';
    }
    return out;
}

export interface GridWriteHooks {
    onRowOp?: (list: FactDocRowList, index: number, op: 'edit' | 'delete') => void;
    onAddRow?: (list: FactDocRowList) => void;
}

function gridHeading(host: HTMLElement, cursor: LineCursor, text: string, count: number): void {
    const head = el('h3');
    head.dataset.line = String(cursor.take());
    head.append(document.createTextNode(text));
    head.append(el('span', { class: ds.pill, text: `${count} 条` }));
    host.append(head);
}

/** 摆这一档该摆的三格（按 `factGridSpecs` 的顺序）。 */
export function appendFactGrids(host: HTMLElement, cursor: LineCursor, doc: FactDoc, hooks?: GridWriteHooks): void {
    for (const spec of factGridSpecs) {
        const rows = rowsOf(doc, spec.list);
        if (rows.length === 0 && hooks?.onAddRow === undefined) {
            continue;
        }
        gridHeading(host, cursor, spec.title, rows.length);
        const table = document.createElement('table');
        table.dataset.line = String(cursor.take());
        const thead = document.createElement('thead');
        const headRow = document.createElement('tr');
        for (const column of spec.columns) {
            headRow.append(el('th', { text: column.label }));
        }
        if (hooks?.onRowOp !== undefined) {
            headRow.append(el('th'));
        }
        thead.append(headRow);
        table.append(thead);
        const tbody = document.createElement('tbody');
        rows.forEach((row, index) => {
            const tr = document.createElement('tr');
            tr.dataset.line = String(cursor.take());
            for (const column of spec.columns) {
                const value = row[column.key];
                tr.append(el('td', { text: typeof value === 'string' ? value : '' }));
            }
            if (hooks?.onRowOp !== undefined) {
                const cell = document.createElement('td');
                appendItemOps(cell, index, (at, op) => hooks.onRowOp!(spec.list, at, op));
                tr.append(cell);
            }
            tbody.append(tr);
        });
        table.append(tbody);
        host.append(table);
        if (hooks?.onAddRow !== undefined) {
            appendAddRow(host, spec.addLabel, () => hooks.onAddRow!(spec.list));
        }
    }
}
