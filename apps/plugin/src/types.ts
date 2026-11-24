/** 插件侧的类型垫片＝宿主给的东西（React·cordis 上下文·槽·会话输入框句柄）与这一份插件自己的行形状。
 *  使用时机：所有模块从这里拿形状，别处不重复声明。
 *  限制：React 由宿主注入（旧件走 `window.__ModuleLoader__.load({factory(require){ require('react') }})`）——
 *        所以这里只写「用得到的那一小截」形状，不引 `react` 类型包（`package.json` 里也不加 react 依赖）；
 *        宿主内部面没有公开约定，字段按可见面宽松认（拿不到就退 DOM·不静默猜）。 */

/** cordis 客户端半拿到的宿主上下文（旧件里直接用的那几个面·按可见面宽松认）。 */
export interface HostContext {
    get(name: string): unknown;
    /** 插件在 `inject` 里声明了 `slots` 之后，宿主会给这一份带作用域的 slots 面（注册时现取它，不是 mount 时取死的那一份）。 */
    slots?: SlotsService;
    inject?(names: readonly string[], setup: () => unknown): (() => void) | null;
    effect?(cleanup: () => void, label: string): void;
    logger?: {
        info?(message: string, fields?: unknown): void;
        warn?(message: string, fields?: unknown): void;
        error?(message: string, fields?: unknown): void;
    };
}

/** 宿主注入的 React（只声明这一份插件用得到的那一截）。 */
export interface ReactShim {
    createElement<P>(type: string | ((props: P) => unknown), props: P | null, ...children: unknown[]): unknown;
    useState<T>(initial: T): [T, (next: T | ((prev: T) => T)) => void];
    useState<T>(factory: () => T): [T, (next: T | ((prev: T) => T)) => void];
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
    useLayoutEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
    useCallback<T extends (...args: never[]) => unknown>(fn: T, deps?: readonly unknown[]): T;
    useRef<T>(initial: T): { current: T };
}

export type Portal = (node: unknown, host: Element) => unknown;

/** 组件属性里的表单与键盘事件（宿主用原生 DOM 事件·这里只声明读到的字段）。 */
export interface InputEventLike {
    target: HTMLInputElement | HTMLTextAreaElement;
}

export interface KeyPressEventLike {
    key: string;
    shiftKey: boolean;
    metaKey: boolean;
    ctrlKey: boolean;
    isComposing: boolean;
    keyCode: number;
    preventDefault(): void;
    stopPropagation(): void;
}

export interface ClickEventLike {
    preventDefault(): void;
    stopPropagation(): void;
}

/** 会话区标签与 dock 的槽属性（宿主按槽的 `inject` 给）。 */
export type ViewProps = {
    sessionId: string;
};

export type SessionSlotProps = {
    session?: { sessionId?: string };
    sessionId?: string;
};

/** 一条待带入／批注行（落 localStorage·按会话一份）。`state`＝active／processing／accepted／parked。 */
export interface PendingRow {
    number: number;
    at?: number;
    origin?: string;
    state?: string;
    sessionId?: string;
    noteKey?: string;
    noteId?: number;
    ch?: string;
    side?: string;
    pageStatus?: string;
    target?: string;
    beatId?: string;
    sceneId?: string;
    assetPath?: string;
    paraId?: number | string;
    field?: string;
    did?: string;
    quote?: string;
    note?: string;
    loc?: string;
    sid?: string;
    stit?: string;
    sentAt?: number;
    acceptedAt?: number | undefined;
    acceptedFrom?: string | undefined;
    parkReason?: string;
    anchorText?: string;
    anchorKey?: string;
    occurrence?: number;
}

/** 页面批注档里的一条（`notes.all` 代发的回体·字段名照旧 `/api/notes/all`）。 */
export interface PageNote {
    id?: number;
    _ch?: string;
    ch?: string;
    _side?: string;
    side?: string;
    status?: string;
    sid?: string;
    stit?: string;
    quote?: string;
    comment?: string;
    target?: string;
    beatId?: string;
    sceneId?: string;
    assetPath?: string;
    paraId?: number | string | null;
    field?: string;
    did?: string;
    loc?: string;
}

/** 宿主目录里的一条会话（只读·上报与点名投递都用它）。 */
export interface SessionRecord {
    id?: string;
    title?: string;
    displayTitle?: string;
    cwd?: string;
    updatedAt?: string;
    running?: boolean;
    blank?: boolean;
    origin?: string;
}

interface Snapshotish {
    current?: unknown;
    ids?: string[];
    byId?: Record<string, SessionRecord>;
    archivedSessionIds?: string[];
    workspaces?: unknown[];
    groups?: unknown[];
    list?: unknown[];
}

export interface ListService {
    getSnapshot(): Snapshotish;
}

/** 会话面（`ctx.get('sessions')`）：清单快照＋按会话装载＋引用保持。 */
export interface SessionsService {
    list: ListService;
    scope?(sid: string): unknown;
    using?(
        sid: string,
        meta: Record<string, unknown>,
        fn: (reference: SessionReference) => Promise<unknown>
    ): Promise<unknown>;
    retain?(sid: string, meta: Record<string, unknown>): SessionReference;
}

export interface SessionReference {
    binding?: { session?: PromptCapable; eventSource?: EventWindow };
    ready: Promise<unknown>;
    release(): void;
}

export interface PromptCapable {
    prompt(parts: readonly Record<string, unknown>[], mode: string): Promise<GatewayReply>;
}

export interface GatewayReply {
    ok?: boolean;
    error?: { message?: string; code?: string };
}

/** 那条会话的事件窗口（回件盯梢读的就是它）。 */
export interface EventWindow {
    getSnapshot(): { entries?: { event?: { seq?: number; type?: string; time?: number; data?: unknown } }[] };
    subscribe(listener: () => void): () => void;
}

/** 输入框句柄（宿主 CAS：`insertText` 带 `draftRev`）。 */
export interface ComposerInput {
    state: { getSnapshot(): DraftSnapshot };
    insertText?(text: string, range: { start: number; end: number; draftRev: number }): boolean;
    setDraft?(text: string): void;
    submit?(mode?: unknown, source?: unknown): void;
    focus?(): void;
    notify?(level: string, text: string): void;
}

export interface DraftSnapshot {
    draft: string;
    draftRev: number;
    phase: string;
    attachmentIds?: string[];
}

/** 槽位面（注册会话区标签、dock、入口钮·以及包装输入条）。 */
export interface SlotsService {
    inject(name: string, setup: () => (() => void) | null): (() => void) | null;
    register<P>(entry: SlotEntry, component: (props: P) => unknown): (() => void) | null;
    entries(name: string): SlotEntry[];
    subscribe?(name: string, listener: () => void): () => void;
}

export interface SlotEntry {
    name: string;
    id?: string;
    key?: string;
    order?: number;
    priority?: number;
    label?: () => string;
    registrant?: string;
    inject?: (sessionId: string) => Record<string, unknown>;
    component?: (props: Record<string, unknown>) => unknown;
    options?: { key?: string; id?: string; name?: string };
}

/** 现场读数挂的宿主全局名（旧件同名·在宿主目录开控制台能看到·名字是宿主的·不归本仓命名基线管）。 */
export interface DiagnosticsWindow extends Window {
    __novelCreatorClient?: unknown;
    __novelCreatorFold?: () => unknown;
    __novelCreatorBadges?: () => unknown;
    __novelCreatorSeat?: unknown;
    __novelCreatorPending?: () => unknown;
    /** 槽台账现场读数：`inject` 工厂跑了几遍、注册报过什么、台账里现在有哪些条目。 */
    __novelCreatorReg?: Record<string, unknown>;
    __novelCreatorRows?: () => unknown;
    __novelFoldCount?: number;
}

export function diagnostics(): DiagnosticsWindow {
    return window;
}

/** 嵌页发来的、结构完整的消息（`protocol.parseFlowMessage` 的出口）。 */
export type FlowMessage =
    | { kind: 'ready' }
    | { kind: 'status'; ch: string }
    | { kind: 'sessync'; scope: 'all' | 'ws' | 'wsOnly'; ws: string }
    | { kind: 'api'; id: string; ok: boolean; data: unknown; error: string }
    | {
          kind: 'ask';
          sid: string;
          askId: string;
          refs: { path?: string; words?: number; kind?: string }[];
          text: string;
      }
    | {
          kind: 'add';
          quote: string;
          noteId: number;
          loc: string;
          note: string;
          field: string;
          did: string;
          beatId: string;
          sceneId: string;
          assetPath: string;
          paraId: string;
          ch: string;
          target: string;
      };
