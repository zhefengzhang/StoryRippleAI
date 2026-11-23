/** 偏好切片＝把偏好档的「节＋块」投影成界面能画的形态（文字块给正文、表格块给表头与行、列表块给条目），
 *  并给每一块带上它在件里的原物指纹（`h`）——写回口逐块锁的就是它（判 2 那条「同源」在这一处收口）。
 *  使用时机：`GET /api/prefs`（`features/prefs/register.ts`）。
 *  限制：纯函数·不读盘（件里原物与投影后的件都由调用侧取好交进来）；
 *        不认识类型的块退化成 `other` 并把原样内容呈出来（不静默丢）；
 *        表格单元格只校到标量（字符串／数字／布尔）·对象走紧凑 JSON；
 *        `rev` 与块上的 `h` 都按**件里原物**现算（不是套过契约默认值的视图）·写回侧算现值用的是同一处（`prefBlockHash`）。 */
import type { PrefBlock, PrefBlockView, PrefsFile, PrefSectionView, PrefsSlice } from '@contracts';
import { digest } from '@runtime/core';
import { prefBlockHash } from './planPrefsWrite';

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

function blockView(block: PrefBlock, rawBlock: unknown): PrefBlockView {
    const h = prefBlockHash((rawBlock ?? block) as PrefBlock);
    if (block.t === 'table' && block.rows !== undefined) {
        return {
            kind: 'table',
            text: '',
            head: (block.head ?? []).map((cell: unknown) => cellText(cell)),
            rows: block.rows.map((row: readonly unknown[]) => row.map((cell: unknown) => cellText(cell))),
            items: [],
            h,
        };
    }
    if (block.t === 'list' && block.items !== undefined) {
        return {
            kind: 'list',
            text: '',
            head: [],
            rows: [],
            items: block.items.map((item: unknown) => cellText(item)),
            h,
        };
    }
    if (block.t === 'text' || block.text !== '') {
        return { kind: 'text', text: block.text, head: [], rows: [], items: [], h };
    }
    return { kind: 'other', text: JSON.stringify(block), head: [], rows: [], items: [], h };
}

export interface PrefsSliceSources {
    /** 登记件在项目里的路径（界面要说「这一份在哪」）。 */
    readonly relPath: string;
    /** 过完契约的件（只用来画·默认值影响的是投影不是指纹）。 */
    readonly file: PrefsFile;
    /** 件里原物（`readKindRaw` 那份·`rev` 与每块的 `h` 都按它现算）。 */
    readonly rawFile: unknown;
    /** 件里原物的文本（编辑页签改的就是这一份）。 */
    readonly rawText: string;
}

/** 件里原物的节与块（按索引对齐投影·取不到就回 null 让投影自己退）。 */
function rawBlocksOf(rawFile: unknown, sectionAt: number): readonly unknown[] | null {
    const sections = (rawFile as { sections?: unknown } | null)?.sections;
    if (!Array.isArray(sections)) {
        return null;
    }
    const section = sections[sectionAt] as { blocks?: unknown } | undefined;
    return Array.isArray(section?.blocks) ? (section as { blocks: unknown[] }).blocks : null;
}

export function assemblePrefsSlice(sources: PrefsSliceSources): PrefsSlice {
    const sections: PrefSectionView[] = sources.file.sections.map((section, sectionAt) => {
        const rawSectionBlocks = rawBlocksOf(sources.rawFile, sectionAt);
        return {
            title: section.title,
            blocks: section.blocks.map((block, blockAt) => blockView(block, rawSectionBlocks?.[blockAt] ?? null)),
        };
    });
    return {
        file: sources.relPath,
        role: sources.file.role,
        owner: sources.file.owner,
        schemaVersion: sources.file.schemaVersion ?? null,
        sections,
        blockCount: sections.reduce((sum, section) => sum + section.blocks.length, 0),
        raw: sources.rawText,
        rev: digest(sources.rawFile),
    };
}
