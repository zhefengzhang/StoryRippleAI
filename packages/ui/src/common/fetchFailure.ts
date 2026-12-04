/** 取数失败的屏内提示条＝错误不只进底部状态条（窄屏下状态条在折叠处看不见·§11.5 显性报错）。
 *  使用时机：面板取切片失败时 `show(message)`，取到了 `clear()`；条上带「重试」。
 *  限制：这里只呈服务端回的原话与一次重试入口，不猜原因、不静默吞错。 */
import { el } from '@ui/runtime/dom';
import * as styles from './fetchFailure.css';

export interface FetchFailure {
    /** 挂进面板栏里的节点（没有错误时不占位）。 */
    readonly node: HTMLElement;
    show(message: string): void;
    clear(): void;
}

/** 取数看门狗：超过 `ms` 没回来就把「超时」抛出去（界面显性报错·不静默空屏）。
 *  使用时机：面板取切片时 `Promise.race([requestApi(…), timeoutAfter(8000, '取数超时')])`。 */
export function timeoutAfter(ms: number, message: string): Promise<never> {
    return new Promise((_resolve, reject) => {
        window.setTimeout(() => reject(new Error(`${message}（超过 ${ms / 1000} 秒没回）`)), ms);
    });
}

export function createFetchFailure(label: string, onRetry: () => void): FetchFailure {
    const node = el('div', { class: styles.failBar });
    node.hidden = true;
    const text = el('span', { class: styles.failText });
    const retry = el('button', { class: 'act-btn', text: '重试' });
    retry.setAttribute('type', 'button');
    retry.addEventListener('click', () => {
        text.textContent = '重试中…';
        onRetry();
    });
    node.append(text, retry);
    return {
        node,
        show(message: string): void {
            text.textContent = `${label}：${message}`;
            node.hidden = false;
        },
        clear(): void {
            text.textContent = '';
            node.hidden = true;
        },
    };
}
