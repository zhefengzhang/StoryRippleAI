/** 面板插槽＝前端功能域自注册的口径（§十七 1：加一屏＝新目录写一个面板文件＋`desk/register.ts` 加一行，中心文件不再长别的）。
 *  使用时机：面板实现 `PanelModule`；`ui.ts` 按注册表渲染导航与挂载。
 *  限制：面板之间不得互相 import（跨面板只走切片与事件·`ci:arch` 判红）；
 *        `unmount()` 里必须注销自己的订阅与定时器（不注销＝泄漏·§十七 5）。 */
import type { ApiRouteKey, SliceKey } from '@contracts';
import type { FeedClient } from '@ui/common/feed';
import type { SliceStore } from '@ui/runtime/store';
import type { WriteStore } from '@ui/runtime/writeStore';

/** 跨面板共用的当前章（切屏不丢位：正文面选到第18章，剧情面与流程面开屏就在第18章）。
 *  章的选择归壳（章轨·深链·插件侧半都是它的入口），面板只读与订阅。 */
export interface ChapterChoice {
    current(): string;
    set(next: string): void;
    /** 别处换了章要跟着走：返回注销函数（`unmount` 里必须调·不注销＝泄漏）。 */
    onChanged(handler: (chapter: string) => void): () => void;
}

/** 顶栏分组＝旧平台那三组：创作（工作台三面这类）／创作事实（世界观·规则·标准·资产·伏笔·偏好）／事务（流程·会话·书目·自检）。 */
export type PanelGroup = 'create' | 'facts' | 'affairs';

/** 一笔要交给会话的处理请求（`ctx.askSession` 的入参）：`text` ＝发出去的那句话·
 *  `refs` ＝要带走的引用（只有能指到数据件的才带·条数不设上限·与插件 `parseFlowMessage` 一个尺）。 */
export interface AskDraft {
    text: string;
    refs?: { path: string; kind: string; label: string }[];
}

/** 投递出口的回话：`ok` ＝这一笔交到了嵌页那一层（插件回执另按 `askId` 落定）；
 *  `gated` ＝被闸门拦下（这一屏没嵌／没绑定会话）→ 台账记「转人工」；否则＝发过了但没成·记「送出失败」。 */
export interface AskSessionResult {
    ok: boolean;
    askId: string;
    sid: string;
    /** 没发出去的原因（空串＝发出去了）。 */
    reason: string;
    gated: boolean;
}

/** 面板能拿到的作用域（结构约定，不引 `runtime` 的具体类）。
 *  为什么在这里重写一份而不直接写 `import type { Scope }`：`panelSlot` 是被三十多个面板文件引的
 *  **契约层**，它一旦引 `runtime/`，编辑器里只要那一条解析没跟上，整条 `ctx.scope()` 的返回值就退化成 `any`，
 *  下游每个 `.listen(...)` 都会报 `no-unsafe-call`（命令行能过、编辑器一片红就是这么来的）。
 *  结构一致即可：`runtime/scope.ts` 的 `Scope` 满足这一份（类型兼容，不需要互相 import）。 */
export interface PanelScope {
    /** 挂 DOM 监听（卸载时自动摘）；返回「现在就摘」。 */
    listen<E extends Event = Event>(
        target: EventTarget,
        type: string,
        handler: (event: E) => void,
        options?: boolean | AddEventListenerOptions
    ): () => void;
    /** 挂定时器（卸载时自动清）。 */
    timer(handler: () => void, ms: number): unknown;
    /** 挂重复定时器（卸载时自动清）。 */
    interval(handler: () => void, ms: number): unknown;
    /** 挂一个清理动作。 */
    add(cleanup: () => void): void;
    /** 把一个带 `dispose()` 的东西交给本作用域管。 */
    own(disposable: { dispose(): void }): void;
    /** 建一个从属作用域。 */
    child(): PanelScope;
}

/** 面板能拿到的平台底座（取数与订阅都走这里·不自己 fetch）。 */
export interface UiContext {
    readonly store: SliceStore;
    /** 写回状态机（一次写回的 `idle → saving → synced | conflict | error`·见定案 §二.2）。
     *  写回点用 `writes.run(key, action, { onConflict, onSettled })` 把状态推到位；
     *  「正在保存」可以同时问 `writes.savingKeys()`。 */
    readonly writes: WriteStore;
    readonly feed: FeedClient;
    /** 当前章（跨面板共用·面板不得自己存一份）。 */
    readonly chapter: ChapterChoice;
    /** 屏头读数槽＝旧 `00-core.js:196-213` 的 `.winhead > .stat`：屏自己把这一屏的读数胶囊填进去（没有屏头回 null）。 */
    statHost(): HTMLElement | null;
    /** 当前这一屏的作用域：`document`／`window` 上的监听与定时器都挂它，换屏时壳自动 `dispose()`。
     *  用法：`ctx.scope().listen(document, 'keydown', onKey)`——`unmount()` 就不用再记得摘（§十七 5 的落法）。
     *  **不会回 null**：壳在挂屏之前一定先建好作用域（没有屏也就没有 `ctx`）。 */
    scope(): PanelScope;
    /** 状态条一行（成功与失败都显性·禁静默·§11.5）。 */
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 把一条引用递到右栏会话框（卡上那枚「AI」的落点）：栏在哪、收没收都只壳那一侧知道。 */
    cite(label: string): void;
    /** 把一条引用从右栏会话框里摘掉（那条批注被删了）：回「真摘掉了」——面板据此只说摘过，不谎称。
     *  可选＝壳没接上时面板退回不报。 */
    uncite?(label: string): boolean;
    /** 这条引用现在在不在会话框里（批注屏据此把「添加到会话」说成「已加入会话」）。可选＝壳没接上时一律按没加显。 */
    cited?(label: string): boolean;
    /** 面板侧的「交给会话」出口＝右栏那条投递链（`shell/aiRailAsk`·闸门与「交给 AI」钮同一道·不自己发 postMessage）。
     *  可选＝壳没接上时面板自己报一句（写台账那一侧要能说出为什么没投递）。 */
    askSession?(draft: AskDraft): Promise<AskSessionResult>;
}

/** 深链落点（右栏「定位」与会话侧插件的 `flow:locate`）：壳把目标交给屏自己·屏在原地换面／选中。
 *  不重挂屏：重挂会把屏头那一行（章轨·四面页签）拆了重建＝点一下闪一下。 */
export interface LocateTarget {
    readonly chapter: string;
    readonly panel: string;
    readonly face: string;
    readonly beat: string;
}

export interface PanelModule {
    /** 面板 id＝导航与深链的键（稳定标识·别随改名变）。 */
    readonly id: string;

    readonly title: string;

    /** 字号作用域（**编译期必填**·口径见 `design-system/surface.css.ts`）：
     *  `content`＝屏内字号跟顶栏乘子（`--fsstep`）走，容器查询也以屏内容根为参照；
     *  `fixed`＝屏内字号钉回 1（自带字号档位的屏用它·如阅读屏的 `--rd-fs`）。
     *  为什么必填：以前壳无条件写 `content`，新加一屏默认就吃乘子——本该恒定的那屏没人会发现。 */
    readonly surface: 'content' | 'fixed';

    /** 这一屏要哪些切片（store 据此预取与订阅）。 */
    readonly slices: readonly SliceKey[];

    /** 这一屏会打哪些写回端点（路由键·与契约表同一份名单·`ci:arch` 两边互为对账·§十七 2）；不写＝只读屏。 */
    readonly writes?: readonly ApiRouteKey[];

    /** 认章＝这一屏自己订阅 `ctx.chapter.onChanged` 并就地重取。认章的屏换章时壳不拆屏重挂
     *  （拆屏会让屏内空一帧＝看着像闪一下）；不认章的屏照旧由壳重挂一次。 */
    readonly chapterLocal?: boolean;

    /** 这一屏的键位登记（界面与文档只引用这一份·快捷键不再散落·§十七 2）。 */
    readonly keymap?: readonly PanelKeymapRow[];

    /** 顶栏归属组与一句说明（在 `register.ts` 那张表上补·面板文件不掺导航信息）。 */
    readonly group?: PanelGroup;

    readonly desc?: string;

    /** 不在顶栏列出（仍可深链直达）：合成屏（工作台三面）把成员面收进自己的页签里。 */
    readonly navHidden?: boolean;

    /** 这一屏没有屏头（旧平台阅读屏就是直接进 `#body`·只有一条 `.rd-bar` 在屏内）。 */
    readonly noHead?: boolean;

    mount(host: HTMLElement, ctx: UiContext): void;

    /** 这一屏已经挂着时·壳把「定位」交进来（换面与选中都在原地做）。返回 `true`＝接住了·壳不再重挂；不写＝只能重挂。 */
    locate?(target: LocateTarget): boolean;

    /** 屏头类名（旧平台台面屏头是 `.winhead.desk-head`·只放选章条）。不填＝`.winhead`。 */
    readonly headClass?: string;

    /** 屏头自己画（旧台面没有 h2 标题·只有一条选章条）·填了就不拼默认的「标题＋读数胶囊」。 */
    renderHead?(head: HTMLElement): void;

    unmount?(): void;
}

/** 给面板补顶栏归属：登记处一行搞定，面板文件不掺导航信息。
 *  不能用 `{ ...panel }` 复制：很多屏在 `mount()` 里给 `unmount` 赋值，
 *  复制出来的那一份永远看不到它（壳只拿登记表里那一份），切屏时 `unmount()` 就不会调——
 *  上一屏的抽屉与订阅全部留在页上。这里挂在原对象上做原型链，后续赋值看得见。 */
export function place(panel: PanelModule, group: PanelGroup, desc?: string): PanelModule {
    const placed = Object.create(panel) as { -readonly [K in keyof PanelModule]: PanelModule[K] };
    placed.group = group;
    if (desc !== undefined) {
        placed.desc = desc;
    }
    return placed;
}

/** 把一屏从顶栏里摘下来（只留合成屏里的页签·深链照旧能进）。同上：不走复制，走原型链。 */
export function hideFromNav(panel: PanelModule): PanelModule {
    const hidden = Object.create(panel) as { -readonly [K in keyof PanelModule]: PanelModule[K] };
    hidden.navHidden = true;
    return hidden;
}

/** 面板键位的一行：键与它在这屏干什么。 */
export interface PanelKeymapRow {
    readonly keys: string;
    readonly action: string;
}

/** 面板注册表：顺序＝导航顺序（数据驱动·§十七 1）。 */
export class PanelRegistry {
    private readonly _panels: PanelModule[] = [];

    public add(panel: PanelModule): void {
        if (this._panels.some((existing) => existing.id === panel.id)) {
            throw new Error(`面板 id 重复：${panel.id}`);
        }
        this._panels.push(panel);
    }

    public list(): readonly PanelModule[] {
        return this._panels;
    }

    public find(id: string): PanelModule | null {
        return this._panels.find((panel) => panel.id === id) ?? null;
    }
}
