/** 一条伏笔条目在件里的现值指纹＝写回守卫用的那把尺（旧基线 `h`＝整行文字的对应件·载体换 json 后按对象算）。
 *  使用时机：投影（`assembleForeshadowSlice`）把 `h` 发给页面当 `rev`；排写（`planForeshadowWrite`）现算比对；写回结果回新指纹。
 *  限制：按**件里原物**算（不套契约默认值·判 2：读侧取样基准必须与写侧落盘那份同源，否则旧条目缺可选字段时每笔写回都假 409）；
 *        下划线开头的键（`_guide` 这类给创作侧看的提示键）不参与指纹。 */
import type { ChapterForeshadowRow, ContentHash } from '@contracts';
import { digest } from '@runtime/core';

/** 这一条伏笔当前在件里的内容指纹。 */
export function foreshadowRowHash(row: ChapterForeshadowRow): ContentHash {
    const stored: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
        if (key.startsWith('_')) {
            continue;
        }
        stored[key] = value;
    }
    return digest(stored);
}
