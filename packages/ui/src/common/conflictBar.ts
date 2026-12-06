/** 冲突条＝写回 409 后给负责人的那一道「已提醒过仍要写入」（旧平台同一道·不做半套）。
 *  使用时机：面板收到 409（服务端已把现值指纹回在 `detail.now`）时在出错的那一行下面插一条。
 *  限制：只呈服务端给的现值指纹，不自算；「仍要写入」才带 `force` 重发（服务端在留痕里记 `rev-mismatch`）。 */
import { el } from '@ui/runtime/dom';
import { ApiError } from '@ui/common/requestApi';
import * as cb from '@ui/common/conflictBar.css';

export interface ConflictBarInput {
    /** 服务端给的冲突说明（含实体名）。 */
    readonly message: string;
    /** 现值指纹（`detail.now`·空串＝服务端没回）。 */
    readonly nowHash: string;
    /** 仍要写入（带 `force` 重发这一笔）。 */
    onForce(): void;
    /** 先重取（丢掉这一笔·按盘上现值刷新）。 */
    onReload(): void;
}

/** 建一条冲突提示（一次性·按钮后即由调用侧摘掉）。 */
export function createConflictBar(input: ConflictBarInput): HTMLElement {
    const bar = el('div', { class: cb.bar });
    const text = input.nowHash === '' ? input.message : `${input.message}（盘上现值指纹 ${input.nowHash}）`;
    bar.append(el('span', { class: cb.msg, text: text }));
    const reload = el('button', { class: 'act-btn', text: '先重取' });
    reload.setAttribute('type', 'button');
    reload.title = '丢掉这一笔，按盘上现值重取这一片再改（默认走这条·不盖别人的改动）';
    reload.addEventListener('click', () => input.onReload());
    const force = el('button', { class: 'act-btn act-reject', text: '已提醒过·仍要写入' });
    force.setAttribute('type', 'button');
    force.title = '明知这条已被别处改过仍按我这笔写（写前仍备份·留痕里记 force=rev-mismatch）';
    force.addEventListener('click', () => input.onForce());
    bar.append(reload, force);
    return bar;
}

export interface WriteFailureHandlers {
    /** 怎么呈给负责人（就是面板的 `ctx.notify`）。 */
    notify(message: string, level: 'error' | 'warn'): void;
    /** 带 `force` 重发这一笔（只在按下「仍要写入」后走）。 */
    forceRetry(): void;
    /** 丢掉这一笔·按盘上现值重取这一片。 */
    reload(): void;
    /** 冲突条插到哪儿（返回 null 就插到 `document.body`）。 */
    anchor(): Element | null;
}

/** 写回失败的统一处置：409 就在出错那一行插冲突条（先重取／仍要写入两条出路），其余直接呈错。
 *  面板里不再各写一份 409 接线（旧平台也是同一道）。返回 true＝这是指纹冲突。 */
export function handleWriteFailure(error: unknown, handlers: WriteFailureHandlers): boolean {
    if (!(error instanceof ApiError)) {
        handlers.notify(error instanceof Error ? error.message : String(error), 'error');
        return false;
    }
    if (error.status !== 409) {
        handlers.notify(error.message, 'error');
        return false;
    }
    const nowValue = error.detail['now'];
    const bar = createConflictBar({
        message: error.message,
        nowHash: typeof nowValue === 'string' ? nowValue : '',
        onForce: () => {
            bar.remove();
            handlers.forceRetry();
        },
        onReload: () => {
            bar.remove();
            handlers.reload();
        },
    });
    (handlers.anchor() ?? document.body).append(bar);
    handlers.notify(error.message, 'warn');
    return true;
}
