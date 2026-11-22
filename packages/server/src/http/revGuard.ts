/** 判 2（写回协议统一）：每个写回口都带 `rev`（现值指纹）与 `force`（已提醒过仍要写入），
 *  不符且未强写＝409 并回盘上现值；强写成功＝把 `forced` 回填进结果与留痕。
 *  锁的粒度由调用侧决定（段锁这一段、条锁这一条、件锁这份件、队列锁整个队列），协议在这一处收口。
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
