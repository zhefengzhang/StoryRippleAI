/** 会话区「小说创作平台」开着时，把宿主输入条座位让空（视图挂载＝遮挡，卸载＝复原）。
 *  为什么走链接管而不是改样式：座位是宿主自己的 DOM（`[data-composer-seat]`），本插件不接受再叠一处宿主内部缝；
 *  `conversation.composer` 是宿主公开的链槽（`ui-conversation/src/client/contract/slots.ts:260`），
 *  选出一个渲染 `null` 的条目，宿主的 fallback 输入条转 `display:none`、座位塌成零高——
 *  契约内的口子，不碰宿主的类名与属性名，也不改宿主产物。
 *  为什么按会话记：链槽的条目全页一份，选中判定按每个会话的 owner props 各跑一次；
 *  主区开着平台视图时，侧栏里（`variant:'embedded'`·另一条会话）的聊天不该跟着失去输入条。
 *  为什么槽面每次现取：`ctx.slots` 是按当前作用域解析的那一份，插件重挂/晚挂会换一份；
 *  记住某一次那份就等于把遮挡押在「哪一次 mount 先跑」上（实测：重挂时旧实例的清理会把记账一起抹掉）。
 *  为什么要「惊动一次台账」：链的选中只在出口重画时重跑，而台账版本是出口重订阅的那根线，
 *  所以每次计数跨零都重挂一次条目（注销＋`slots.inject` 再挂），让所有会话的座位按新计数重判一次。
 *  限制：`select` 必须按宿主 `ui-slots` 的链约定写成纯函数（`plugins/ui-slots/src/index.ts:290-300`）；
 *        这里读的 `mounted` 是宿主侧记账、不是 React 状态，每次变动都伴随一次注册变更把重画带出来，
 *        返回值只有「选我／让位」两态；热重载可能留下没注销的条目——`veilSelfCheck` 要能把它收干净。 */
import { bump, hostCtx } from './state';
import type { SlotsService } from './types';

/** 链里的位置：比审批（1）、提问（0）、只读子会话（-10）都靠前——平台视图不要输入区，接管也不放回来。 */
const veilPriority = -100;

interface VeilState {
    off: (() => void) | null;
    /** 注册失败一次就记下，免得每挂一次视图都撞同一个错。 */
    failed: string;
    /** 会话 id → 开着的平台视图份数（同一条会话可能主区与侧栏同时各挂一份）。 */
    mounted: Map<string, number>;
}

const veil: VeilState = { off: null, failed: '', mounted: new Map() };

/** 选中的凭证（组件收到它当 `matched`·这里只用它的有无）。 */
interface VeilMatch {
    veil: true;
}

const elected: VeilMatch = { veil: true };

function describe(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/** 现取槽面（见文件头「为什么槽面每次现取」）。 */
function slotsNow(): SlotsService | null {
    const ctx = hostCtx();
    const slots = ctx === null || ctx === undefined ? null : ctx.slots;
    if (
        slots === undefined ||
        slots === null ||
        typeof slots.inject !== 'function' ||
        typeof slots.register !== 'function'
    ) {
        return null;
    }
    return slots;
}

/** 链选择：这一会话有活着的平台视图就选自己（座位空出来），否则让位给宿主与别人的接管。 */
function elect(owner: { sessionId?: unknown }): VeilMatch | null {
    const sid = typeof owner.sessionId === 'string' ? owner.sessionId : '';
    if (sid === '') {
        return null;
    }
    return veil.mounted.has(sid) ? elected : null;
}

/** 被选中时什么也不画：座位里没有输入条，也没有我们的任何东西。 */
function veilBody(): unknown {
    return null;
}

function dropRegistered(): void {
    const off = veil.off;
    veil.off = null;
    if (off === null) {
        return;
    }
    try {
        off();
    } catch {
        /* 注销失败不影响视图，下一轮还会再收一次 */
    }
}

function registerOnce(): void {
    if (veil.off !== null || veil.failed !== '') {
        return;
    }
    const slots = slotsNow();
    if (slots === null) {
        return;
    }
    try {
        // `inject` 等槽声明到位再挂（`conversation.composer` 由宿主的 content factory 声明），
        // 注销时把等待一并撤掉。
        const off = slots.inject('conversation.composer', () => {
            try {
                const live = slotsNow();
                return live === null
                    ? null
                    : live.register<Record<string, unknown>>(
                          {
                              name: 'conversation.composer',
                              priority: veilPriority,
                              select: elect,
                              registrant: 'dsh-novel-creator',
                          },
                          veilBody
                      );
            } catch (error) {
                veil.failed = describe(error);
                return null;
            }
        });
        if (off === null) {
            veil.failed = veil.failed === '' ? '宿主没给注销函数' : veil.failed;
            return;
        }
        veil.off = off;
    } catch (error) {
        veil.failed = describe(error);
    }
    if (veil.failed !== '') {
        try {
            console.warn('[novel-creator] 输入条遮挡注册不上：' + veil.failed);
        } catch {
            /* 没有 console 环境就算了 */
        }
    }
}

/** 台账变更一次＝所有出口按新计数重判一次（这是选中唯一的重画来源，别改成只写计数）。 */
function refresh(): void {
    dropRegistered();
    registerOnce();
    try {
        bump();
    } catch {
        /* 没人订阅也算正常 */
    }
}

/** 页面上的平台视图在不在（它的根节点带 `data-nc-view`）。 */
function viewOnPage(): boolean {
    if (typeof document === 'undefined') {
        return true;
    }
    try {
        return document.querySelector('[data-nc-view]') !== null;
    } catch {
        return true;
    }
}

/** 自愈：3 个来源都会让状态与真值脱开——注册被别的实例卸载带走、卸载没跑到（异常/宿主动手拆树）、
 *  热重载留下的旧条目。每一步只做「让状态等于页面上真有的东西」：
 *  页上没视图却还记着→清账；有视图但条目没了→补挂；有账有视图没条目→补挂。宁可多恢复一次
 *  （再进平台视图会重新挡住），不能让用户停在「没有输入条也回不去」的界面上。 */
export function veilSelfCheck(): void {
    if (!viewOnPage()) {
        if (veil.mounted.size > 0) {
            veil.mounted.clear();
            refresh();
            try {
                console.warn('[novel-creator] 平台视图已不在页上而遮挡还开着·已把输入条放回来');
            } catch {
                /* 没有 console 环境就算了 */
            }
            return;
        }
        if (veil.off !== null) {
            dropRegistered();
        }
        return;
    }
    if (veil.off === null && veil.mounted.size > 0) {
        registerOnce();
    }
}

/** 这份平台视图要一份空座位；返回的函数是复原（卸载、换会话都由 React 生命周期带出来）。 */
export function veilViewMount(rawSid: unknown): () => void {
    const sid = typeof rawSid === 'string' ? rawSid : '';
    if (sid === '') {
        return () => undefined;
    }
    veil.mounted.set(sid, (veil.mounted.get(sid) ?? 0) + 1);
    refresh();
    let done = false;
    return () => {
        if (done) {
            return;
        }
        done = true;
        const left = (veil.mounted.get(sid) ?? 1) - 1;
        if (left > 0) {
            veil.mounted.set(sid, left);
            return;
        }
        veil.mounted.delete(sid);
        refresh();
    };
}

/** 插件卸下：先把条目撤掉（计数交给下一次自愈收，页上还有视图说明还有别的实例在管）。 */
export function veilReset(): void {
    dropRegistered();
    veil.failed = '';
}

/** 这一会话的平台视图是否正占着会话区（座位已被遮住，宿主输入区里的一切都不该再画）。 */
export function veilCovers(rawSid: unknown): boolean {
    const sid = typeof rawSid === 'string' ? rawSid : '';
    return sid !== '' && veil.mounted.has(sid);
}

/** 现场读数：现在是遮挡着还是放着（`window.__novelCreatorVeil()` 里带出去）。 */
export function veilState(): { attached: boolean; registered: boolean; sessions: string[]; failed: string } {
    return {
        attached: slotsNow() !== null,
        registered: veil.off !== null,
        sessions: [...veil.mounted.keys()],
        failed: veil.failed,
    };
}
