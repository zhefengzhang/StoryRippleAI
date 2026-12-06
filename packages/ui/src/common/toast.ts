/** 浮层提示＝写回成功、失败、被拒都要看得见（旧平台 `#toast`·接口失败不静默·§0.2 ②）。
 *  使用时机：壳装配时建一个；`UiContext.notify` 与全局 `unhandledrejection` 都往这里送。
 *  限制：只显最近一条（与旧平台一致）·2.6 秒自动收；要留在屏上的证据仍走面板内的失败条。
 *  宿主名走骨架声明（M6-1·`@ui/shell/scaffold`）：改名只改声明·这一处编译期跟着走。 */
import { hostClass, hostId } from '@ui/shell/scaffold';

export interface Toast {
    show(message: string, level?: 'info' | 'warn' | 'error'): void;
    hide(): void;
    /** 节点（壳装配时挂进 body）。 */
    readonly node: HTMLElement;
}

const showMs = 2600;

export function createToast(): Toast {
    // 页面结构里已经有 `#toast`（旧平台同名）时直接用那一枚；没有才自己造一个（造出来也顶同一个名字·共享入口拿到的就是同一只）。
    const node = document.getElementById(hostId.toast) ?? document.createElement('div');
    node.id = hostId.toast;
    node.className = hostClass.toast;
    node.setAttribute('role', 'status');
    node.hidden = true;
    let timer: number = 0;

    return {
        node,
        show: (message, level = 'info') => {
            window.clearTimeout(timer);
            node.textContent = message;
            node.dataset.level = level;
            node.hidden = false;
            node.classList.add('on');
            timer = window.setTimeout(() => {
                node.classList.remove('on');
            }, showMs);
        },
        hide: () => {
            window.clearTimeout(timer);
            node.classList.remove('on');
        },
    };
}

/** 模块级共享入口（负责人 2026-11-26 定：报错提醒走平台浮层，不在控件上改字）：
 *  不属于面板的拆出模块（如台面的章轨）拿不到 `UiContext.notify`，走这一条进同一只浮层。
 *  `createToast` 认屏上现成的 `#toast`：壳已挂过就直接用那一枚，没挂过才自己挂（幂等）。 */
let shared: Toast | null = null;

export function showToast(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    if (shared === null) {
        const instance = createToast();
        if (!instance.node.isConnected) {
            document.body.append(instance.node);
        }
        shared = instance;
    }
    shared.show(message, level);
}

/** 没接住的接口失败不静默：窗口不能「空而不说原因」（服务宕机·端点报错·网络断都靠这条兑现）。 */
export function wireRejectionToast(toast: Toast): void {
    window.addEventListener('unhandledrejection', (event) => {
        const reason: unknown = event.reason;
        let message: string = '';
        if (reason instanceof Error) {
            message = reason.message;
        } else if (typeof reason === 'string') {
            message = reason;
        } else if (reason !== null && reason !== undefined) {
            message = '拒了一个不是错误的东西（详情看控制台）';
        }
        if (message !== '' && message !== 'AbortError') {
            toast.show(`接口失败：${message}`, 'error');
        }
    });
}
