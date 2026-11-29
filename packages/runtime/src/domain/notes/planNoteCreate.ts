/** 批注新建与删除的落盘计划（纯函数·旧基线 `viz_server.py:749 _post_api_notes` 与 `:1191 _post_api_notes_delete` 的对应面）。
 *  使用时机：`POST /api/note`、`POST /api/note/delete` 的处理器按这份计划写盘。
 *  限制：`id`＝本章现有最大值＋1（旧口径·不复用删掉的号）；新建条目初始状态＝`☐ 待处理`、`by` 固定＝负责人
 *        （AI 会话的处理结果在会话里说·不冒充负责人）；段类批注要能在本章正文件里指到段——
 *        按 `pid` 找，找不到再按段序数兜底，并把当时的段指纹记进 `anchorH`（引文是否过期据此判）；
 *        候选级（`skel`）只校 `optionId` 非空并截到 12 字（与选型写入那把尺同口径）——
 *        骨架件可以还没落定（候选会被剧情总监重出），不拿它拦页面上的意见；
 *        跨字段条件在这里校（形状 schema 不内嵌 custom·§8.3）；删除只从件里摘掉这一条，写前备份由调用侧做。 */
import type { NoteCreateRequest, NoteRow, ParaRow } from '@contracts';

/** 新建批注的入参（`paras`＝本章正文件的段清单·用来验段类落点；`assetExists` 由调用侧查盘给）。 */
export interface NoteCreateInput {
    readonly current: readonly NoteRow[];
    readonly paras: readonly ParaRow[];
    readonly assetExists: boolean;
    readonly input: NoteCreateRequest;
    readonly at: string;
}

export interface NoteWriteOutcome {
    /** 错误文本（空串＝可以写）。 */
    readonly error: string;
    /** 改后的整件。 */
    readonly file: readonly NoteRow[];
    /** 新建／剩下的那一条（出错＝null）。 */
    readonly note: NoteRow | null;
    /** 删除后这一章还剩几条（新建时＝改后总条数）。 */
    readonly left: number;
}

const noteFields: readonly string[] = ['syn', 'dialogue'];

/** 骨架候选级批注能指到哪个字段（与骨架面画得出的那几段文字同名单）。 */
const skelFields: readonly string[] = ['angle', 'winBy', 'hook', 'risk', 'newTerms'];

function nextId(rows: readonly NoteRow[]): number {
    let max = 0;
    for (const row of rows) {
        if (row.id > max) {
            max = row.id;
        }
    }
    return max + 1;
}

/** 算出这一笔新建该怎么落（含跨字段校验）。 */
export function planNoteCreate(input: NoteCreateInput): NoteWriteOutcome {
    const request = input.input;
    const quote = request.quote.trim();
    const comment = request.comment.trim();
    const keep = (rows: readonly NoteRow[]): NoteWriteOutcome => ({
        error: '',
        file: rows,
        note: null,
        left: rows.length,
    });
    if (quote === '' || comment === '') {
        return { ...keep(input.current), error: '引文与批注正文不能为空' };
    }
    const entry: Record<string, unknown> = {
        id: nextId(input.current),
        by: '负责人',
        quote,
        prefix: request.prefix,
        suffix: request.suffix,
        comment,
        status: '☐ 待处理',
        created: input.at,
    };
    const field = request.field.trim();
    const did = request.did.trim();
    if (request.target === 'beat') {
        const beatId = request.beatId.trim();
        if (beatId === '') {
            return { ...keep(input.current), error: 'beatId 不能为空' };
        }
        entry.target = 'beat';
        entry.beatId = beatId;
        if (field !== '' && !noteFields.includes(field)) {
            return { ...keep(input.current), error: `field 只对拍类批注有效，且只允许 ${noteFields.join('／')}` };
        }
        if (did !== '' && field !== 'dialogue') {
            return { ...keep(input.current), error: "did 只随 field:'dialogue' 一起给" };
        }
        if (field === 'dialogue' && did === '') {
            return { ...keep(input.current), error: "field:'dialogue' 必须带 did（台词句号）" };
        }
        if (field !== '') {
            entry.field = field;
        }
        if (did !== '') {
            entry.did = did;
        }
    } else if (request.target === 'scene') {
        const sceneId = request.sceneId.trim();
        if (sceneId === '') {
            return { ...keep(input.current), error: 'sceneId 不能为空' };
        }
        entry.target = 'scene';
        entry.sceneId = sceneId;
    } else if (request.target === 'chapter') {
        entry.target = 'chapter';
    } else if (request.target === 'skel') {
        const optionId = request.optionId.trim().slice(0, 12);
        if (optionId === '') {
            return { ...keep(input.current), error: 'optionId 不能为空（骨架候选的 id·如 A1）' };
        }
        entry.target = 'skel';
        entry.optionId = optionId;
        if (field !== '' && !skelFields.includes(field)) {
            return {
                ...keep(input.current),
                error: `field 只对骨架候选级批注有效，且只允许 ${skelFields.join('／')}`,
            };
        }
        if (field !== '') {
            entry.field = field;
        }
    } else if (request.target === 'asset') {
        const path = request.path.trim().replace(/\\/g, '/');
        if (path === '' || !input.assetExists) {
            return { ...keep(input.current), error: 'assetPath 不在可读白名单或不存在' };
        }
        entry.target = 'asset';
        entry.path = path;
    } else {
        const pid = request.pid.trim();
        let hit: ParaRow | null = null;
        if (pid !== '') {
            hit = input.paras.find((para) => para.pid === pid) ?? null;
            if (hit === null) {
                return { ...keep(input.current), error: `pid ${pid} 不在本章正文里` };
            }
        } else if (request.paraId !== undefined && request.paraId >= 1 && request.paraId <= input.paras.length) {
            hit = input.paras[request.paraId - 1] ?? null;
        } else {
            return {
                ...keep(input.current),
                error: `第${request.paraId ?? ''}段 超出段数（${input.paras.length}）或没给落点`,
            };
        }
        if (hit === null) {
            return { ...keep(input.current), error: '段落落点取不到' };
        }
        entry.target = 'para';
        entry.pid = hit.pid;
        entry.anchorH = hit.h;
        entry.paraId = input.paras.indexOf(hit) + 1;
    }
    if (request.sid.trim() !== '') {
        entry.sid = request.sid.trim();
        entry.stit = request.stit;
        if (request.srole.trim() !== '') {
            entry.srole = request.srole.trim();
        }
    }
    const note = entry as NoteRow;
    return { error: '', file: [...input.current, note], note, left: input.current.length + 1 };
}

/** 删一条批注（旧基线同口径：写前备份·只从件里摘掉这一条；条目指纹由调用侧校）。 */
export function planNoteDelete(input: { readonly current: readonly NoteRow[]; readonly id: number }): NoteWriteOutcome {
    const where = input.current.findIndex((row) => row.id === input.id);
    if (where < 0) {
        return {
            error: `批注 #${input.id} 不在本章批注件里`,
            file: input.current,
            note: null,
            left: input.current.length,
        };
    }
    const hit = input.current[where] as NoteRow;
    const kept = input.current.filter((row) => row.id !== input.id);
    return { error: '', file: kept, note: hit, left: kept.length };
}
