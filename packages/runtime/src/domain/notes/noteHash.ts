/** 批注条目的内容指纹＝写回守卫用的现值指纹（旧基线 `viz_server.py:243 note_hash` 同口径）。
 *  使用时机：批注切片把 `h` 发给页面，页面写回时带 `rev`；服务端读盘后现算比对，不符即 409。
 *  限制：读时注入的字段（下划线开头的、以及投影加的 `side/chapter/open/h`）不参与指纹——
 *        不然页面拿到的指纹与服务端现算的永远不同，每笔写回都会假 409。 */
import { digest } from '@runtime/core';
import type { ContentHash, NoteRow } from '@contracts';

/** 投影层注入的字段（不是存进件里的内容）。 */
const viewOnlyKeys: readonly string[] = ['side', 'chapter', 'open', 'h'];

/** 条目里真正存着的内容（跳过注入字段）。 */
function storedFields(note: NoteRow): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(note)) {
        if (key.startsWith('_') || viewOnlyKeys.includes(key)) {
            continue;
        }
        out[key] = value;
    }
    return out;
}

/** 这一条批注当前的内容指纹。 */
export function noteHash(note: NoteRow): ContentHash {
    return digest(storedFields(note));
}
