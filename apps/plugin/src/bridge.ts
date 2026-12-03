/** 代发通道＝插件要读／要写的东西交给同源嵌页去发（旧 `client.js:371-386` 那一条 `flowApi` 直发从这里换掉）。
 *  为什么代发：插件跑在 DSH 宿主页里，往平台发请求属跨站——新平台判 3 的同源守卫会直接拒（`Origin` 不在它启动时算的名单里）。
 *  协议：父→页 `{src:'dsh-novel-creator', type:'flow:api', id, key, input}`；页→父 `{src:'plotflow', type:'flow:api:done', id, ok, data|error}`。
 *  限制：只认嵌页那一份窗口（`targetOrigin` 用已知的页面源·不回落 `'*'`）；到点没回音就报错（不静默等）；
 *        认得的键表在页面侧 `packages/ui/src/shell/embed/proxy.ts`——两边对不上会当场报错，不猜。 */
import { originOf, pluginSrc } from './protocol';
import { flowFrame, lastSrc } from './state';

/** 一次代发的等待上限（页面那侧要按章扇开取批注·给足一拍）。 */
const replyMs = 8000;

interface Waiter {
    resolve(value: unknown): void;
    reject(error: Error): void;
    timer: ReturnType<typeof setTimeout>;
}

const waiters = new Map<string, Waiter>();
let seq = 0;

/** 往嵌页发一条（源未知＝不投递·不回落 `'*'`）。 */
export function postToPage(message: Record<string, unknown>): boolean {
    const frame = flowFrame();
    if (!frame || !frame.contentWindow) {
        return false;
    }
    const target = originOf(lastSrc());
    if (target === '') {
        return false;
    }
    try {
        frame.contentWindow.postMessage({ src: pluginSrc, ...message }, target);
        return true;
    } catch {
        return false;
    }
}

/** 代发一次（`key`＝契约路由键或 `notes.all` 这一类复合读·回体原样给出）。 */
export function apiCall(key: string, input: Record<string, unknown> = {}): Promise<unknown> {
    const frame = flowFrame();
    if (!frame || !frame.contentWindow) {
        return Promise.reject(new Error('嵌页没起来：先在会话区打开『小说创作平台』那一标签'));
    }
    seq += 1;
    const id = `ncp-${Date.now().toString(36)}-${seq}`;
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            waiters.delete(id);
            reject(new Error(`代发没回音（${key}·${Math.round(replyMs / 1000)} 秒）：页面那一侧是不是没连上？`));
        }, replyMs);
        waiters.set(id, { resolve, reject, timer });
        if (!postToPage({ type: 'flow:api', id, key, input })) {
            clearTimeout(timer);
            waiters.delete(id);
            reject(new Error(`代发发不出去（${key}）：嵌页窗口不在`));
        }
    });
}

/** 页面回来的代发回执：认得这个号才消费（返回 false＝不是这一层的消息）。 */
export function takeApiReply(id: string, ok: boolean, data: unknown, error: string): boolean {
    const waiter = waiters.get(id);
    if (waiter === undefined) {
        return false;
    }
    waiters.delete(id);
    clearTimeout(waiter.timer);
    if (ok) {
        waiter.resolve(data);
    } else {
        waiter.reject(new Error(error === '' ? '页面代发被拒' : error));
    }
    return true;
}

/** 卸载时把还在等的都判失败（不然挂着的承诺与定时器留在页上）。 */
export function dropWaiters(reason: string): void {
    for (const waiter of waiters.values()) {
        clearTimeout(waiter.timer);
        waiter.reject(new Error(reason));
    }
    waiters.clear();
}

/** 定位到某一行批注的来源（页面侧按章／拍／段落／资产卡落点）。 */
export function postFlowLocate(row: {
    beatId?: string;
    did?: string;
    field?: string;
    sceneId?: string;
    assetPath?: string;
    paraId?: number | string;
    ch?: string;
    chapter?: string;
    target?: string;
}): boolean {
    return postToPage({
        type: 'flow:locate',
        beatId: row.beatId ?? '',
        did: row.did ?? '',
        field: row.field ?? '',
        sceneId: row.sceneId ?? '',
        assetPath: row.assetPath ?? '',
        paraId: row.paraId ?? '',
        ch: row.ch ?? row.chapter ?? '',
        target: row.target ?? '',
    });
}
