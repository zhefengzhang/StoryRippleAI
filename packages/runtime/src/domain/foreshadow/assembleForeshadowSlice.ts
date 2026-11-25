/** 本章伏笔件的切片投影（纯函数·不碰盘）：行 → 视图（加行指纹）＋四态计数＋整件指纹。
 *  使用时机：`GET /api/foreshadow` 的用例 `foreshadowSlice`（`features/foreshadow/register.ts`）。
 *  限制：四态按件里的 `state` 字段数（md 那套「当前进度」行首标记字符随载体一起退出·不再从文本派生）；
 *        `h` 与 `rev` 都按**件里原物**算（判 2：读侧给页面的取样基准必须与写侧落盘的那一份同源）；
 *        件里缺可选字段（旧条目没写 `payoff` 这类）只在视图里补空串，不动指纹；计数只算一次·不落第二份。 */
import type {
    ChapterForeshadowFile,
    ChapterName,
    ForeshadowRowView,
    ForeshadowSlice,
    ForeshadowState,
} from '@contracts';
import { digest } from '@runtime/core';
import { foreshadowRowHash } from './foreshadowRowHash';

export interface ForeshadowSliceInput {
    /** 归一后的章名（`toChapterRef` 出来的·切片里回给界面）。 */
    readonly chapter: ChapterName;
    /** 这一份件的项目内相对路径（界面说清读的是哪份件）。 */
    readonly relPath: string;
    /** 件里原物（`readKindRaw` 读到的那份·不另造一份基准）。 */
    readonly file: ChapterForeshadowFile;
}

/** 伏笔切片：本章的行＋四态计数＋行指纹与整件指纹。 */
export function assembleForeshadowSlice(input: ForeshadowSliceInput): ForeshadowSlice {
    const fileRows = input.file.rows ?? [];
    const rows: ForeshadowRowView[] = fileRows.map((row) => ({
        id: row.id,
        content: row.content ?? '',
        setup: row.setup ?? '',
        progress: row.progress ?? '',
        state: row.state ?? 'open',
        payoff: row.payoff ?? '',
        h: foreshadowRowHash(row),
    }));
    const countOf = (state: ForeshadowState): number => rows.filter((row) => row.state === state).length;
    return {
        file: input.relPath,
        chapter: input.chapter,
        rows,
        open: countOf('open'),
        advancing: countOf('advancing'),
        closed: countOf('closed'),
        voided: countOf('voided'),
        rev: digest(fileRows),
    };
}
