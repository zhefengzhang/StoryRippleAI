/** 会话请求切片的装配（纯函数·§十七 3：投影只算不落）。
 *  使用时机：`features/sessreq` 读件后调这里；「等的回件到没到」由调用侧给判定回调（domain 不碰文件系统）。
 *  限制：条目上限 12（旧 `viz_server.py:1414`）；判定回调回 `null`＝这一条判不了（种类不认或没给期望标识）。 */
import type { SessReqFile, SessReqItem, SessReqSlice, SessReqCounts, SessReqRowView } from '@contracts';
import { normalizeSessReqItems, sessReqRevOf } from './sessReqNormalize';

/** 回件在位判定：给整条请求，回「在位／不在位／判不了」。 */
export type ArtifactPresent = (item: SessReqItem) => boolean | null;

export interface SessReqSliceSources {
    /** 件在项目里的相对路径（界面呈「读的是哪一件」）。 */
    relPath: string;
    /** 件内容（已过契约·带默认值）。 */
    file: SessReqFile;
    /** 回件判定（由服务端按数据件登记实现）。 */
    presentOf: ArtifactPresent;
}

function emptyCounts(): SessReqCounts {
    return { total: 0, sent: 0, manual: 0, failed: 0, timeout: 0, met: 0, waiting: 0 };
}

/** 装配切片：行＝落盘字段＋派生回件态；计数一次遍历算全（对象形状一次写全·循环里不增删属性）。 */
export function assembleSessReqSlice(sources: SessReqSliceSources): SessReqSlice {
    const rows: SessReqRowView[] = [];
    const counts = emptyCounts();
    for (const item of sources.file.items) {
        // 没写等什么（`expect` 空）＝不判（旧页面同口径）；判不了的也不假报「己到」
        const present = item.expect === '' ? null : sources.presentOf(item);
        const expectState = present === null ? 'unknown' : present ? 'met' : 'waiting';
        rows.push({ ...item, expectState });
        counts.total += 1;
        if (item.state === 'sent') {
            counts.sent += 1;
        } else if (item.state === 'manual') {
            counts.manual += 1;
        } else if (item.state === 'failed') {
            counts.failed += 1;
        } else {
            counts.timeout += 1;
        }
        if (expectState === 'met') {
            counts.met += 1;
        }
        // 「还等着」＝已送出且明确在等一件没到的回件（不判的不算在等·免得读数虚高）
        if (item.state === 'sent' && expectState === 'waiting') {
            counts.waiting += 1;
        }
    }
    return {
        ok: true,
        file: sources.relPath,
        schemaVersion: sources.file.schemaVersion,
        updatedAt: sources.file.updatedAt,
        rows,
        counts,
        // 与写侧同一把尺：先按旧口径归一再算（读侧默认值与写侧填法不同也不会假报 409）
        rev: sessReqRevOf(normalizeSessReqItems(sources.file.items).items),
    };
}
