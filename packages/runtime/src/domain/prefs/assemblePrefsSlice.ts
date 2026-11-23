/** 偏好切片＝把偏好档的「节＋块」投影成界面能画的形态（文字块给正文、表格块给表头与行、列表块给条目）。
 *  使用时机：`GET /api/prefs`（`features/prefs/register.ts`）。
 *  限制：纯函数·只读（本期不迁旧基线 `POST /api/prefs` 的整文件写回·见计划 §九）；
 *        不认识类型的块退化成 `other` 并把原样内容呈出来（不静默丢）；
 *        表格单元格只校到标量（字符串／数字／布尔）·对象走紧凑 JSON；`rev`＝整件的指纹（将来加写回口时拿它做 409）。 */
import type { PrefsFile, PrefsSlice, PrefBlock, PrefBlockView, PrefSectionView } from '@contracts';
import { digest } from '@runtime/core';

/** 一个单元格转文字（对象走紧凑 JSON·不靠默认字符串化）。 */
function cellText(value: unknown): string {
    if (value === null || value === undefined) {
        return '';
    }
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
        return value.toString();
    }
    return JSON.stringify(value);
}

function blockView(block: PrefBlock): PrefBlockView {
    if (block.t === 'table' && block.rows !== undefined) {
        return {
            kind: 'table',
            text: '',
            head: (block.head ?? []).map((cell: unknown) => cellText(cell)),
            rows: block.rows.map((row: readonly unknown[]) => row.map((cell: unknown) => cellText(cell))),
            items: [],
        };
    }
    if (block.t === 'list' && block.items !== undefined) {
        return {
            kind: 'list',
            text: '',
            head: [],
            rows: [],
            items: block.items.map((item: unknown) => cellText(item)),
        };
    }
    if (block.t === 'text' || block.text !== '') {
        return { kind: 'text', text: block.text, head: [], rows: [], items: [] };
    }
    return { kind: 'other', text: JSON.stringify(block), head: [], rows: [], items: [] };
}

export interface PrefsSliceSources {
    /** 登记件在项目里的路径（界面要说「这一份在哪」）。 */
    readonly relPath: string;
    readonly file: PrefsFile;
}

export function assemblePrefsSlice(sources: PrefsSliceSources): PrefsSlice {
    const sections: PrefSectionView[] = sources.file.sections.map((section) => ({
        title: section.title,
        blocks: section.blocks.map((block) => blockView(block)),
    }));
    return {
        file: sources.relPath,
        role: sources.file.role,
        owner: sources.file.owner,
        schemaVersion: sources.file.schemaVersion ?? null,
        sections,
        blockCount: sections.reduce((sum, section) => sum + section.blocks.length, 0),
        rev: digest(sources.file),
    };
}
