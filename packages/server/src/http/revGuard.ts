/** 判 2（写回协议统一）：每个写回口都带 `rev`（现值指纹）与 `force`（已提醒过仍要写入），
 *  不符且未强写＝409 并回盘上现值；强写成功＝把 `forced` 回填进结果与留痕。
 *  锁的粒度由调用侧决定（段锁这一段、条锁这一条、件锁这份件、队列锁整个队列），协议在这一处收口。
 *  加写回口时要守的一条（D-32 教训）：**指纹的取样基准必须与落盘的那份对象同源**——
 *  读侧给页面的 `rev`/`h` 与写侧算的现值要用同一份对象：要么都取 `readKindRaw`（件里原物·批注／流程／骨架／书目／会话分区／伏笔都是这一类），
 *  要么都取 `readKind`（套过契约默认值的视图·剧情件逐拍锁是这一类）。
 *  两边不同基准时，件里一缺可选字段（旧条目没写 `updated`/`evidence` 这类），页面自带的 `rev` 就会永远 409。
 *  使用时机：各功能域的 `register.ts` 与 `noteWrites.ts` 在落盘前调一次。 */
import { ClientRequestError } from '@server/http/errors';

/** 比对现值指纹；返回这一笔是不是强写过去的（调用侧据此回 `forced` 并在留痕里记 `rev-mismatch`）。 */
export function guardRev(label: string, given: string, now: string, force: boolean): boolean {
    if (given === '' || given === now) {
        return false;
    }
    if (!force) {
        throw new ClientRequestError(409, `${label}在载入后又被别处改过——先重取再改，不盖别人的改动`, { now });
    }
    return true;
}
