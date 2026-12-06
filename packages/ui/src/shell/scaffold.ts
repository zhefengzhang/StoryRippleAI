/** 壳的骨架＝前端唯一的 DOM 结构真源（M6-1·负责人 2026-12-06 定「完全 TS 化」）。
 *
 *  ## 为什么要这一份
 *  在此之前壳的骨架手写在一个 TS 之外的文件里（手写的 `packages/ui/index.html`·M6-1 已删），于是：
 *  ① 改壳的布局要同时动 CSS 与 HTML 两个源文件；② 这块在护栏之外——字面量账的 `staticScaffold` 组
 *  是手工登记的，HTML 改了而账没改，`ci:arch` 不报警；③ 契约两端分居两处——`body` 上三个态属性写在
 *  HTML 里、写它们的是 TS（已经因此错判过一次：旧层按 `body[data-win="flow"]` 写规则，而四面实际走
 *  `data-mode`，那条永远命不中）。
 *  这一份把骨架的**元素结构、类名、id、态属性与取值名单**收进 TS；`index.html` 由它生成（见
 *  `scripts/buildHtml.mts`），出码后再由闸门校「产物 HTML 与声明对平」。运行期 DOM 仍是静态的
 *  （不由 JS 建），所以不引入首屏空帧那一类问题。
 *
 *  ## 名字与值都不变
 *  骨架的 class／id 仍是全局可预测的 `top`/`wrap`/`nav`/`stage`/`status`/`det`/`toast`/`airail`…
 *  （旧样式按它们排版、面板按 id 找挂载点）。这一刀搬的是**真源的位置**，不是名字。
 *
 *  ## 限制
 *  这一份只描述结构，不含任何样式与行为；也不导出 HTML 字符串（渲染交生成器）。 */

/** 骨架元素上的类名：旧样式与面板都按这些全局名找落点（值不换，真源在这一份）。 */
export const hostClass = {
    /** 顶栏（旧 `.top`）。 */
    top: 'top',
    /** 顶栏左侧的品牌块（旧 `.brand`）。 */
    brand: 'brand',
    /** 品牌块里的朱印方块（旧 `.mark`）。 */
    mark: 'mark',
    /** 品牌块里的书名与副题（旧 `.brand>div:last-child`·无类名·按结构选）。 */
    brandText: '',
    /** 书库切换钮（旧 `.bkbtn`）。 */
    bookBtn: 'bkbtn',
    /** 顶栏页签容器（旧 `.tabs`）。 */
    tabs: 'tabs',
    /** 顶栏右侧工具区（旧 `.tools`）。 */
    tools: 'tools',
    /** 三栏包裹层（旧 `.wrap`·列定义按 `body` 上的态排）。 */
    wrap: 'wrap',
    /** 左栏章轨宿主（旧 `.nav`）。 */
    nav: 'nav',
    /** 屏内容宿主（旧 `.stage`）。 */
    stage: 'stage',
    /** 底栏状态条（旧 `.status`）。 */
    status: 'status',
    /** 文档抽屉宿主（旧 `.det`）。 */
    detail: 'det',
    /** 提示条宿主（旧 `.toast`）。 */
    toast: 'toast',
    /** 右栏宿主（旧 `#airail`·只有 id）。 */
    rail: '',
} as const;

/** 骨架元素的 id：面板挂载、深链定位、滚动记忆都按它找落点（值不换）。 */
export const hostId = {
    brandSub: 'brandSub',
    bookBtn: 'bkbtn',
    tabs: 'tabs',
    tools: 'tools',
    nav: 'nav',
    stage: 'stage',
    rail: 'airail',
    status: 'status',
    detail: 'det',
    toast: 'toast',
} as const;

/** `body` 上的三个态属性名与它们的**取值名单**（M6-3 的落点：过去取值只散在 TS 各处，
 *  旧层按不存在的值写规则也没人报）。写入点：`data-win`＝壳按当前屏写、`data-rail`＝壳按右栏开合写、
 *  `data-mode`＝台面 `deskBar` 按四面写。 */
export const bodyState = {
    /** 当前屏（旧样式按它排 `.wrap` 的列与右栏显隐）。 */
    win: {
        attr: 'data-win',
        values: [
            'desk',
            'read',
            'notes',
            'prose',
            'plot',
            'skel',
            'assets',
            'library',
            'world',
            'prefs',
            'sessions',
            'graph',
            'check',
            'overview',
            'queue',
            'newbook',
        ] as const,
    },
    /** 右栏开合。 */
    rail: { attr: 'data-rail', values: ['on', 'off'] as const },
    /** 工作台四面（注意：四面走 `data-mode`，不是 `data-win`）。 */
    mode: { attr: 'data-mode', values: ['flow', 'skel', 'beat', 'prose'] as const },
} as const;

/** 页头与文档级配置（也是声明的一部分·不再手抄进 HTML）。属性顺序即产物里的顺序。 */
export const headConfig = {
    lang: 'zh-CN',
    title: '小说创作平台',
    meta: [{ charset: 'utf-8' }, { name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    /** 标签图标＝平台自己的朱印（内联 SVG·不发第二笔请求）：静态出口走白名单（§8 第 30 条）、
     *  `.ico` 不在名单里，浏览器默认去求 `/favicon.ico` 就是每开一页一条 404 的控制台报错。 */
    iconNote:
        '标签图标＝平台自己的朱印（内联 SVG·不发第二笔请求）：静态出口走白名单（§8 第 30 条）、`.ico` 不在名单里，\n             浏览器默认去求 `/favicon.ico` 就是每开一页一条 404 的控制台报错。',
    iconHref:
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect x='1' y='1' width='14' height='14' rx='3.5' fill='%23b8402c'/%3E%3Crect x='4.2' y='4.2' width='7.6' height='7.6' rx='1.4' fill='none' stroke='%23faf6ee' stroke-width='1.3'/%3E%3C/svg%3E",
    stylesheet: './app/ui.css',
    /** importmap 里指向契约单件的那一条：键名是契约侧的包名（`@contracts`）·不是本仓标识符·
     *  所以按常量拼（避开命名基线对对象键名的形态要求）。 */
    importMapKey: '@contracts',
    importMapTarget: './vendor/contracts.js',
    moduleScript: './app/ui.js',
    /** `body` 前那段注释（骨架真源的来处与三个态的含义）。 */
    bodyNote:
        '骨架照旧平台（真源 `tools/platform_page.py:374-418`·地图见 `tmp/新平台UI对齐迁移-处理计划.md` §6.1）。\n         `body` 上挂三个态：`data-win`（当前屏·旧样式按它排 `.wrap` 的列与右栏）、`data-rail`（右栏开合）、`data-mode`（工作台三面）。',
} as const;

/** 骨架元素的一行声明（生成器按它渲染；`attrs` 的键顺序即产物里的属性顺序）。 */
export interface ScaffoldNode {
    tag: string;
    attrs?: Readonly<Record<string, string | null>>;
    text?: string;
    children?: readonly ScaffoldNode[];
}

/** 骨架的 DOM 树（照旧平台·真源 `tools/platform_page.py:374-418`）。
 *  `attrs` 里值为 `null` 的是布尔属性（只写名字，如 `hidden`）。 */
export const scaffoldBody: readonly ScaffoldNode[] = [
    {
        tag: 'div',
        attrs: { class: hostClass.top },
        children: [
            {
                tag: 'div',
                attrs: { class: hostClass.brand },
                children: [
                    { tag: 'div', attrs: { class: hostClass.mark }, text: '仙' },
                    {
                        tag: 'div',
                        children: [
                            { tag: 'b', text: '小说创作平台' },
                            { tag: 'span', attrs: { id: hostId.brandSub }, text: 'novel-creator · studio v1' },
                        ],
                    },
                ],
            },
            {
                tag: 'button',
                attrs: {
                    class: hostClass.bookBtn,
                    id: hostId.bookBtn,
                    type: 'button',
                    title: '书库：切换书 / 新建书（切书待 P6：句柄按书目登记里的当前目录解析）',
                },
            },
            { tag: 'nav', attrs: { class: hostClass.tabs, id: hostId.tabs, role: 'tablist' } },
            { tag: 'div', attrs: { class: hostClass.tools, id: hostId.tools } },
        ],
    },
    {
        tag: 'div',
        attrs: { class: hostClass.wrap },
        children: [
            { tag: 'aside', attrs: { class: hostClass.nav, id: hostId.nav } },
            { tag: 'main', attrs: { class: hostClass.stage, id: hostId.stage } },
            { tag: 'div', attrs: { id: hostId.rail } },
        ],
    },
    { tag: 'footer', attrs: { class: hostClass.status, id: hostId.status, 'data-level': 'info' } },
    { tag: 'div', attrs: { class: hostClass.detail, id: hostId.detail, 'data-fs-scope': 'content' } },
    { tag: 'div', attrs: { class: hostClass.toast, id: hostId.toast, role: 'status', hidden: null } },
];

/** `body` 自身的起始属性（三个态的开局值）。
 *  〔M6-1 修正〕原来手写骨架里开局写的是 `data-mode="plot"`——旧平台三面时代的遗留值·全仓没有任何规则
 *  按它写（只有 `prose` 与已迁走的 `flow`）·也没有 `:not` 反向依赖·新加的「壳页对平」闸门把它报成
 *  不在名单里的取值。这里改成 `deskBar` 的真实默认面 `beat`（`readMode()` 的兜底就是 `beat`）·
 *  开局值与运行期写入值同一口径。`data-win` 开局 `desk`、`data-rail` 开局 `off` 照旧。 */
export const bodyAttrs: Readonly<Record<string, string>> = {
    [bodyState.win.attr]: 'desk',
    [bodyState.rail.attr]: 'off',
    [bodyState.mode.attr]: 'beat',
};
