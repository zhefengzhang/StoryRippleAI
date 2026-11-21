/** 写进数据件的时刻戳＝与旧基线 `platform_data.now()` 同一格式（本地时区·分钟精度）。
 *  使用时机：写回口给条目与件填 `updatedAt`。
 *  限制：新旧两套服务写同一批数据件，时刻格式必须一致，否则一件里出现两种写法；
 *        诊断留痕（`写回.jsonl`）用完整 ISO 时刻，不走这里。 */
export function nowStamp(date: Date = new Date()): string {
    const pad = (value: number): string => (value < 10 ? `0${value}` : String(value));
    return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
        date.getHours()
    )}:${pad(date.getMinutes())}`;
}
