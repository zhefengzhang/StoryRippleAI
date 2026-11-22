/** 改一拍的字面（标题／梗概／张力／在场）的写回排布（纯函数·旧 `_post_api_design_beat` 同口径）。
 *  使用时机：`features/design` 拿到入参与件里原物后调这里，落盘与守卫在调用侧。
 *  限制：只改白名单里点到的字段（白名单与类型由契约 `designBeatFieldsSchema` 挡·`strictObject`＝多余字段直接拒）；
 *        梗概不能清空（旧句「梗概不能清空（设计态必填）」）；`rev` 是载入时拿到的整拍指纹·不符即冲突；
 *        冲突时照样排出新件，放不放由调用侧定（`force` 强写要能落·与批注／流程／段写回几条链同形）。 */
import type { ContentHash, DesignBeatFields } from '@contracts';
import { applyBeatFields, findRawBeat, type RawRecord } from './rawBeatLookup';

export interface DesignBeatWriteInput {
    /** 件里原物（写回在它上面改·不套契约默认值）。 */
    readonly raw: RawRecord;
    /** 这一拍的现值指纹（按契约视图现算·与切片行的 `beatRev` 同一把尺）。 */
    readonly nowRev: ContentHash;
    readonly beatId: string;
    readonly fields: DesignBeatFields;
    /** 载入时的整拍指纹（空串＝不校·旧口径）。 */
    readonly rev: string;
}

export interface DesignWritePlan {
    /** 非空＝这一笔不写·界面显性报错（错误句与旧平台同字）。 */
    error: string;
    /** 错误对应的状态码（找不到实体＝404·入参不合＝400·与旧平台同位）。 */
    status: number;
    /** 指纹不符＝别盖别人的改动（调用侧回 409·带 `nowRev`）。 */
    conflict: boolean;
    /** 现值指纹（409 时回给界面重取）。 */
    nowRev: ContentHash;
    /** 排好的新件（冲突时也排·放不放由调用侧定）。没写成＝null。 */
    file: RawRecord | null;
}

export function planDesignBeatWrite(input: DesignBeatWriteInput): DesignWritePlan {
    const stop = (error: string, status: number = 400): DesignWritePlan => ({
        error,
        status,
        conflict: false,
        nowRev: input.nowRev,
        file: null,
    });
    if (input.beatId === '' || Object.keys(input.fields).length === 0) {
        return stop('name/beatId/fields 不合法');
    }
    if (input.fields.syn !== undefined && input.fields.syn.trim() === '') {
        return stop('梗概不能清空（设计态必填）');
    }
    if (findRawBeat(input.raw, input.beatId) === null) {
        return stop(`该章没有拍 ${input.beatId}`, 404);
    }
    const next: RawRecord = structuredClone(input.raw);
    const hit = findRawBeat(next, input.beatId);
    if (hit === null) {
        return stop(`该章没有拍 ${input.beatId}`, 404);
    }
    applyBeatFields(hit, input.fields);
    return {
        error: '',
        status: 200,
        conflict: input.rev !== '' && input.rev !== input.nowRev,
        nowRev: input.nowRev,
        file: next,
    };
}
