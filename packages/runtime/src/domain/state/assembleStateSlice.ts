/** 状态切片＝状态件 → 界面读数（纯装配·不读盘·§0.8：汇总数字只引用 `token`，这里不再算一遍）。
 *  使用时机：`GET /api/state` 的投影；状态面按块显示断点令牌、未闭合事项、审查与验收、机械核对、告警。
 *  限制：`mechCheck` 形状不定 → 摊成「名字＋值」的行，界面不再猜形状（§十七 3）；
 *        `authorFixed`/`lessons` 新旧混写（字符串行或条目对象）→ 归一成字符串行，界面只吃一种形状；
 *        `review`/`weakSpots` 同理（创作侧常写成条目对象）→ 走同一份 `mixedLine` 拼成一行。
 *        `openItems` 也允许裸字符串行（创作侧写入方常这么写·真机 2026-11-28）→ 投影层收成 `{item,status:'',where:''}` 条目，界面只吃条目。 */
import type { ChapterStateFile, ChapterName, MechCheckRow, StateOpenItem, StateSlice } from '@contracts';
import { digest } from '@runtime/core';

export interface StateSliceSources {
    readonly chapter: ChapterName;
    readonly state: ChapterStateFile;
}

/** 一条混写折成一行可读文本：字符串直接用，对象按「字段 值」拼（嵌套值走紧凑 JSON）。 */
function mixedLine(value: string | Record<string, unknown>): string {
    if (typeof value === 'string') {
        return value;
    }
    const parts: string[] = [];
    for (const [name, item] of Object.entries(value)) {
        parts.push(`${name} ${typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item)}`);
    }
    return parts.join(' · ');
}

/** 机械核对读数摊成行：标量直接呈，对象与数组折成紧凑 JSON。 */
function mechCheckRows(mechCheck: Record<string, unknown>): MechCheckRow[] {
    const rows: MechCheckRow[] = [];
    for (const [name, value] of Object.entries(mechCheck)) {
        rows.push({
            name,
            value: typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value),
        });
    }
    return rows;
}

/** 未闭合事项归一成条目：字符串行收成 `{item:那一行,status:'',where:''}`（盘不原地改·写回侧照旧在原物上动）。 */
function openItem(entry: StateOpenItem | string): StateOpenItem {
    return typeof entry === 'string' ? { item: entry, status: '', where: '' } : entry;
}

/** 装配本章状态切片。 */
export function assembleStateSlice(sources: StateSliceSources): StateSlice {
    return {
        chapter: sources.chapter,
        statusLine: sources.state.statusLine,
        token: sources.state.token,
        openItems: sources.state.openItems.map(openItem),
        review: sources.state.review.map(mixedLine),
        weakSpots: sources.state.weakSpots.map(mixedLine),
        mechCheck: mechCheckRows(sources.state.mechCheck),
        authorFixed: sources.state.authorFixed.map(mixedLine),
        lessons: sources.state.lessons.map(mixedLine),
        alerts: sources.state.alerts,
        updatedAt: sources.state.updatedAt,
        rev: digest(sources.state),
    };
}
