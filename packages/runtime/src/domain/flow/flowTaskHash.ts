/** 流程事务的实体指纹＝整条事务对象规范化后的 sha1（旧基线 `platform_data.flow()` 里 `h=digest(t)` 同一把尺）。
 *  使用时机：投影层给每一行带上，页面写回时原样送回当 `rev`；服务端比现值，不符＝409（不默吞别人的改动）。
 *  限制：只算事务本体的字段（不含投影加的 `h`）；规范化走 `canonicalJson`（与 Python `json.dumps(sort_keys=True)` 同形）。 */
import type { ContentHash, FlowTask } from '@contracts';
import { digest } from '@runtime/core';

export function flowTaskHash(task: FlowTask): ContentHash {
    return digest(task);
}
