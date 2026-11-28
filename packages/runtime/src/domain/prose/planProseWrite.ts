/** 正文段写回＝排一次「按 pid 改字／删段」的落盘计划（旧基线 `tools/viz_server.py:1449 _post_api_para` 同口径）。
 *  使用时机：`POST /api/para` 的处理器（用例名 `writeProsePara`）。
 *  限制：纯函数（不碰盘、不碰 http）·`rev` 比的是**这一段自己的内容指纹**（`digest(t)`·与旧基线同算法）·
 *        改字后重算 `h` 与章级 `stats`（`recountProseStats`＝字数按码点计·段数按数组长度）；
 *        统计按**件里原物**算：老件里的段与 `stats` 都可能缺格（契约默认值只活在读侧视图那一侧），缺格按空／0 算，
 *        不因此把整笔写回打成 500·
 *        `del` ＝数组移除该段（段序数不补位·`pid` 才是稳定身份）·件级 `updatedAt` 顺手刷·其余段落原样带过（键集合不变）；
 *        改字或删段都抹掉这一段上的显式验收判定（`review` 那一格·判定内联在这一段上·旧基线同口径）。 */
import type { ChapterProseFile, ContentHash, ParaRow, ProseStats } from '@contracts';
import { digest } from '@runtime/core';

export interface ProseWritePlanInput {
    /** 件里原物（`readKindRaw`·不是套过默认值的投影）。 */
    readonly current: ChapterProseFile;
    readonly pid: string;
    readonly text: string;
    readonly del: boolean;
    readonly rev: string;
    /** 件级 `updatedAt` 要写的时刻（本地分钟精度·与旧基线同格式）。 */
    readonly at: string;
}

export interface ProseWritePlan {
    /** 非空＝这一笔落不下去（400／404 类·调用侧按旧基线文案回错）。 */
    readonly error: string;
    /** 指纹不符＝这一笔是「覆盖别人」（调用侧定：不带 `force` 就 409）。 */
    readonly conflict: boolean;
    /** 这一段当前的内容指纹（409 时回给页面重取用）。 */
    readonly nowHash: string;
    /** 排好的新件（只有 `error` 那种情款才是 `null`；冲突时也照样排出，放不放由调用侧定）。 */
    readonly file: ChapterProseFile | null;
    /** 改后的那一段（删段＝`null`）。 */
    readonly para: ParaRow | null;
    readonly stats: ProseStats;
    /** 这一段原本带着显式验收判定、这一笔把它抹了（旧基线「改字自动撑销判定」同口径）。 */
    readonly reviewCleared: boolean;
}

/** 章级统计现算（旧基线 `viz_server.py:172 _recount` 只留字数与段数两格）。字数按 Unicode 码点计，与 Python `len(str)` 同尺。
 *  口径：入参是**件里原物**（`readKindRaw`），没套过契约默认值——段与 `stats` 都可能缺格，一律按空／0 兜底。 */
export function recountProseStats(rows: readonly ParaRow[]): ProseStats {
    let chars = 0;
    for (const para of rows) {
        chars += Array.from(para.t ?? '').length;
    }
    return { chars, paras: rows.length };
}

/** 件里那一段去掉已退契约的旧格（`dlg` 台词标记与 `h` 段指纹）：重建而不是 `delete`（D-12·删属性会把对象打成字典模式）。
 *  `clearReview` 一并抹掉这一段的显式验收判定（判定内联在段上·实体改了判定跟着走）。 */
function withoutLegacyMarks(para: ParaRow, clearReview: boolean): ParaRow {
    const kept: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(para)) {
        // 两张已退出契约的旧格：`dlg`（台词标记）与 `h`（段指纹）——旧件里还留着也不该被接着写下去。
        if (key === 'dlg' || key === 'h') {
            continue;
        }
        if (clearReview && key === 'review') {
            continue;
        }
        kept[key] = value;
    }
    return kept as ParaRow;
}

/** 排一次正文段写回：只动这一段（或移除它）＋件级 `stats`/`updatedAt`，其余段落原样带过。 */
export function planProseWrite(input: ProseWritePlanInput): ProseWritePlan {
    const rows = input.current.paras ?? [];
    const target = rows.find((para) => para.pid === input.pid);
    if (target === undefined) {
        return {
            error: `${input.pid} 不在这一章的正文里`,
            conflict: false,
            nowHash: '',
            file: null,
            para: null,
            stats: recountProseStats(rows),
            reviewCleared: false,
        };
    }
    const hadReview = target.review !== undefined;
    const nowHash: ContentHash = digest(target.t);
    const conflict = input.rev !== '' && input.rev !== nowHash;
    const index = rows.indexOf(target);
    if (input.del) {
        const rest = [...rows.slice(0, index), ...rows.slice(index + 1)];
        const stats = recountProseStats(rest);
        return {
            error: '',
            conflict,
            nowHash,
            file: { ...input.current, paras: rest, stats, updatedAt: input.at },
            para: null,
            stats,
            reviewCleared: hadReview,
        };
    }
    const text = input.text.trim();
    if (text === '') {
        return {
            error: '段落不能清空（要删整段请点段旁 ✕）',
            conflict: false,
            nowHash,
            file: null,
            para: null,
            stats: recountProseStats(rows),
            reviewCleared: false,
        };
    }
    // 改过的那一段顺手把旧件里的 `dlg`（已退出契约的台词标记）与 `h`（已退出契约的段指纹）拿掉：
    // 这一件不再存它们，写回就不该接着带下去；显式验收判定也一并抹掉（实体改了·旧判定不再作数·旧基线同口径）。
    // 只动被点名的这一段：其余段原样留着，改哪个段才在哪段上收口。
    const next: ParaRow = { ...withoutLegacyMarks(target, true), t: text };
    const paras = [...rows.slice(0, index), next, ...rows.slice(index + 1)];
    const stats = recountProseStats(paras);
    return {
        error: '',
        conflict,
        nowHash,
        file: { ...input.current, paras, stats, updatedAt: input.at },
        para: next,
        stats,
        reviewCleared: hadReview,
    };
}
