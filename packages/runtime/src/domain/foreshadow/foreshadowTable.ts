/** 伏笔账＝md 表是本体：这一件负责「按列位解析行」与「只改那一行」的排写（旧基线 `tools/platform_data.py:931/998/1025/1049` 的对应件）。
 *  使用时机：`GET /api/foreshadow` 的投影与 `POST /api/foreshadow` 的写回计划（`features/foreshadow/register.ts`）。
 *  限制：纯字符串操作·不碰盘（落盘与备份在服务端）；
 *        **按表头列位取列**（编号｜内容｜埋设位置｜当前进度｜回收指向）——旧基线用「四段通配」正则，把「埋设位置」当成了状态列，
 *        真伏笔账 55 行里 0 行能命中它的受控词（`set_foresh` 对真数据永远回「该行里找不到状态列」），这一版不照搬；
 *        翻状态只换「当前进度」行首的标记字符，说明文字原样留着；列数不是 5 的行按 `skippedLines` 计数并跳过（不猜形状）；
 *        守卫用「这一行的现值指纹」（`h`＝整行文字），不符即 409（除非带 `force`）。 */
import type { ForeshadowRowView, ForeshadowState } from '@contracts';
import { foreshadowMark, foreshadowStateByMarkChar } from '@contracts';
import { digest } from '@runtime/core';

const columnCount = 5;
const progressColumn = 3;
const contentColumn = 1;

/** 一行的列（去掉行首行尾的竖线空段）；不是 5 列回 `null`。 */
function cellsOf(line: string): string[] | null {
    if (!/^\|\s*F-\d+\s*\|/.test(line)) {
        return null;
    }
    const parts = line.split('|');
    parts.shift();
    if (parts.length > 0 && (parts[parts.length - 1] ?? '').trim() === '') {
        parts.pop();
    }
    if (parts.length !== columnCount) {
        return null;
    }
    return parts.map((cell) => cell.trim());
}

/** 「当前进度」行首标记 → 态（认不出按未回收算·不丢行）。 */
export function foreshadowStateOf(progress: string): ForeshadowState {
    return foreshadowStateByMarkChar[progress.slice(0, 1)] ?? 'open';
}

export interface ForeshadowTable {
    readonly rows: ForeshadowRowView[];
    /** 看着像伏笔行但列数不对的有几行（呈给界面·不静默吞）。 */
    readonly skippedLines: number;
}

/** 解析整份 md：只认 `| F-N |` 开头且恰好 5 列的行。 */
export function parseForeshadowTable(text: string): ForeshadowTable {
    const rows: ForeshadowRowView[] = [];
    let skippedLines = 0;
    for (const line of text.split('\n')) {
        if (!/^\|\s*F-\d+\s*\|/.test(line)) {
            continue;
        }
        const cells = cellsOf(line);
        if (cells === null) {
            skippedLines += 1;
            continue;
        }
        const [id = '', content = '', setup = '', progress = '', payoff = ''] = cells;
        rows.push({
            id,
            content,
            setup,
            progress,
            state: foreshadowStateOf(progress),
            payoff,
            h: digest(line),
        });
    }
    return { rows, skippedLines };
}

export interface ForeshadowWriteInput {
    /** 件里原文（md·按字节读到的那份）。 */
    readonly text: string;
    readonly id: string;
    readonly op: 'status' | 'text' | 'delete';
    readonly state?: ForeshadowState | undefined;
    /** `op: 'text'` 的新条目文本。 */
    readonly content?: string | undefined;
    /** 页面内存里那一行的指纹（空＝不校·旧基线同口径）。 */
    readonly rev: string;
}

export interface ForeshadowWritePlan {
    /** 非空＝这一笔落不下去（错误文案与旧基线同句）。 */
    readonly error: string;
    /** 排好的新全文（`error` 非空时是空串·是否落盘由调用侧按 `conflict` 定）。 */
    readonly newText: string;
    /** 行指纹不符＝这一笔是「覆盖别人」。 */
    readonly conflict: boolean;
    /** 这一行当前的内容指纹（409 时回给页面重取）。 */
    readonly nowHash: string;
    /** 改后的那一行（删除＝`null`）。 */
    readonly row: ForeshadowRowView | null;
}

/** 排一次伏笔写回：只动那一行，其余字节原样。 */
export function planForeshadowWrite(input: ForeshadowWriteInput): ForeshadowWritePlan {
    const lines = input.text.split('\n');
    const index = lines.findIndex((line) => {
        const cells = cellsOf(line);
        return cells !== null && cells[0] === input.id;
    });
    if (index < 0) {
        return { error: `没有伏笔 ${input.id}`, newText: '', conflict: false, nowHash: '', row: null };
    }
    const line = lines[index] ?? '';
    const nowHash = digest(line);
    const conflict = input.rev !== '' && input.rev !== nowHash;
    const cells = cellsOf(line);
    if (cells === null) {
        return {
            error: `这一行列数不是 5 列，先由人把该行排正：${input.id}`,
            newText: '',
            conflict,
            nowHash,
            row: null,
        };
    }

    if (input.op === 'delete') {
        const next = [...lines.slice(0, index), ...lines.slice(index + 1)];
        return { error: '', newText: next.join('\n'), conflict, nowHash, row: null };
    }

    const out = [...cells];
    if (input.op === 'text') {
        const content = (input.content ?? '').trim();
        if (content === '') {
            return {
                error: 'id 与 text 不得为空（要移除条目走 delete）',
                newText: '',
                conflict,
                nowHash,
                row: null,
            };
        }
        if (content.includes('|')) {
            return { error: '条目文本里不得含竖线（会撞表格列）', newText: '', conflict, nowHash, row: null };
        }
        out[contentColumn] = content;
    } else {
        const state = input.state ?? 'open';
        const mark = foreshadowMark[state].slice(0, 1);
        const progress = out[progressColumn] ?? '';
        if (!(progress.slice(0, 1) in foreshadowStateByMarkChar)) {
            return {
                error: `这一行的「当前进度」列没有可认的标记字符，先由人把标记补上：${input.id}`,
                newText: '',
                conflict,
                nowHash,
                row: null,
            };
        }
        out[progressColumn] = mark + progress.slice(1);
    }

    const rebuilt = `| ${out.join(' | ')} |`;
    lines[index] = rebuilt;
    const rowCells = cellsOf(rebuilt);
    const [id = '', content = '', setup = '', progress = '', payoff = ''] = rowCells ?? out;
    return {
        error: '',
        newText: lines.join('\n'),
        conflict,
        nowHash,
        row: { id, content, setup, progress, state: foreshadowStateOf(progress), payoff, h: digest(rebuilt) },
    };
}
