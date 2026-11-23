/** md 载体的写回＝排一次「整份换」或「只换那一节」的落盘计划（旧基线 `tools/viz_server.py:1327 _post_api_mdedit` 是整文件重写无守卫·
 *  新平台按判 2 改：锁＝这份 md 的现值指纹（读侧 `GET /api/libraryfile` 给的 `rev`·同一份文本现算），写＝只动那一节的行）。
 *  使用时机：`POST /api/mdedit` 的处理器（用例名 `writeMdFile`）。
 *  限制：纯函数（不碰盘）·节的边界口径与旧页面一致（`60-ops-editor.js:135-141`）：从标题行起·到下一个同级或更高的标题行为止；
 *        `mode:'section'` 给空 `text`＝删掉这一节（旧 `deleteSection` 在页面拼整份·这里在端口切行）；
 *        首行一级标题＝整份文档的标题·不作为可删的一节（旧 `:88` 那句守卫）。 */
import { digest } from '@runtime/core';

export interface MdWritePlanInput {
    /** 这份 md 现在的全文（不含 BOM·与读侧 `rev` 同一份文本）。 */
    readonly current: string;
    readonly mode: 'file' | 'section';
    /** `mode:'section'`：那一节标题所在行（1 起）。 */
    readonly line: number;
    /** 新内容（section 模式给空串＝删这一节）。 */
    readonly text: string;
    readonly rev: string;
}

export interface MdWritePlan {
    /** 非空＝这一笔落不下去（400／404 类·由调用侧折状态码）。 */
    readonly error: string;
    /** 指纹不符＝这一笔是「覆盖别人」（调用侧定：不带 `force` 就 409）。 */
    readonly conflict: boolean;
    /** 这份 md 的现值指纹（409 时回给页面重取用）。 */
    readonly nowHash: string;
    /** 排好的新全文（`error` 那种情款才是 null；冲突时也照样排出，放不放由调用侧定）。 */
    readonly next: string | null;
    /** 这一笔换掉／删掉的行数（file 模式＝0）。 */
    readonly sectionLines: number;
}

/** 旧 `editSection`/`deleteSection` 同一把尺：这一节到哪一行为止（下一个同级或更高的标题行前）。 */
export function mdSectionEnd(lines: readonly string[], line: number): number {
    const head = lines[line - 1] ?? '';
    const level = (/#+/.exec(head) ?? ['#'])[0].length;
    for (let index = line; index < lines.length; index += 1) {
        const match = /^(#+)\s/.exec(lines[index] ?? '');
        if (match !== null && match[1]!.length <= level) {
            return index;
        }
    }
    return lines.length;
}

/** 这一节的标题行是不是「整份文档的标题」（首行一级标题·旧守卫那句）。 */
function isWholeDocHead(lines: readonly string[], line: number): boolean {
    const head = lines[line - 1] ?? '';
    return line === 1 && /^#\s/.test(head);
}

export function planMdWrite(input: MdWritePlanInput): MdWritePlan {
    const nowHash = digest(input.current);
    const conflict = input.rev !== '' && input.rev !== nowHash;
    if (input.mode === 'file') {
        if (input.text.trim() === '') {
            return {
                error: '整份内容不得清空（要删一份档走删除归档）',
                conflict,
                nowHash,
                next: null,
                sectionLines: 0,
            };
        }
        return { error: '', conflict, nowHash, next: input.text, sectionLines: 0 };
    }
    const lines = input.current.split('\n');
    if (input.line < 1 || input.line > lines.length) {
        return { error: `这一节不在位（第 ${input.line} 行没有内容）`, conflict, nowHash, next: null, sectionLines: 0 };
    }
    if ((lines[input.line - 1] ?? '').trim() === '') {
        return { error: '这一节不是一个标题行·先重取再改', conflict, nowHash, next: null, sectionLines: 0 };
    }
    if (input.text === '' && isWholeDocHead(lines, input.line)) {
        return {
            error: '文档首行是整份文档的标题·这一节＝整份文档，不删（要整份删除走删除归档）',
            conflict,
            nowHash,
            next: null,
            sectionLines: 0,
        };
    }
    const end = mdSectionEnd(lines, input.line);
    const replacement = input.text === '' ? [] : input.text.split('\n');
    const next = [...lines.slice(0, input.line - 1), ...replacement, ...lines.slice(end)].join('\n');
    return { error: '', conflict, nowHash, next, sectionLines: end - input.line + 1 };
}
