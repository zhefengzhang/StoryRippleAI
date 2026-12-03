# `packages/ui` 换代落地计划

> 方案来源＝`docs/架构优化定案.md`（下称「定案」）。这份只写**怎么落、按什么顺序、什么算完**，不重复定案里的架构论证。
> 进度真源仍是 `任务计划.md` §4；这份文档定稿后才在那边挂一行引用。

---

## 1 结论

定案的方向成立：把 4,491 行自有 CSS 搬进 TS，让 CodeGraph 拿到「组件 ↔ 样式符号 ↔ 设计令牌」的静态引用边，这件事值得做，也是当前唯一能让 AI 会话可靠改样式的路。

但**按定案字面执行会撞三面墙**：一条闸门会在第一步就判红，两处技术假设没实证，三处口径与现有功能正面冲突。所以路线改成 **并存迁移、主线不停**，分 6 期，每期有独立可验收物。不建议一次性重写 22,553 行。

---

## 2 定案读数与盘上现状

取盘时点＝`809fce5`（`master`·工作区干净，仅两份未跟踪文档）。

| 项                   | 定案写的                              | 盘上实测                                                                                                                                                                                 | 处理                                                                                                                                                                                           |
| :------------------- | :------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui` 样式件 | 27 份 `.css`（含 5 件 `legacy-*`）    | **28 份 6,263 行**；逐字节件 **6 份 1,772 行**（`ink`／`legacy-1/2/3`／`shell-legacy-1/2`），自有件 22 份 4,491 行                                                                       | 按 28 份／6 件算                                                                                                                                                                               |
| React shim           | 「彻底清理历史上遗留的 React shim」   | `packages/ui` 里 **0 处 React**（源码、`package.json`、`index.html` 全无）；也没有 JSX、没有 `h()`／`createDom`                                                                          | 这一条**无对象可清**。真正的现状是 `common/cells.ts:6` 的 `el(tag, className, text)`——3 参、无事件、无子节点，**502 处调用 / 40 份文件**，状态变更靠整块 `innerHTML` 重画（25 处 / 17 份文件） |
| `sliceKey`           | 17 个                                 | **18 个**（多 `graph`·`packages/contracts/src/slices.ts:8-26`）                                                                                                                          | 按 18 算                                                                                                                                                                                       |
| 端点                 | 53 条                                 | **54 条**（`method + route` 去重）                                                                                                                                                       | 按 54 算                                                                                                                                                                                       |
| 面板                 | 12 屏、3 个 `hideFromNav`、9 顶栏可见 | **11 个已登记**（`register.ts` 11 条 `registry.add`）、3 个 `hideFromNav`、**顶栏可见 8 个**                                                                                             | 按 11／3／8 算；`docs/architecture-and-dsh-runtime.md` §4 与台账 §2 的 12 一并刷                                                                                                               |
| schema 对照件        | 171 份                                | 171 份                                                                                                                                                                                   | 一致                                                                                                                                                                                           |
| `ci:arch`            | 未给基线                              | 348 个源文件，**error 0 / warn 7**（4 条行数软上限 + 3 条写回口无面板登记）                                                                                                              | 新闸门在这个基线上「只减不增」                                                                                                                                                                 |
| 样式系统             | 5 层 `@layer` + `vanilla-extract`     | **无 `@layer`、无 `vanilla-extract`、无 `stylex`**（`node_modules` 里三个都没有）                                                                                                        | 净新增                                                                                                                                                                                         |
| 页面缩放             | 「全站禁止 CSS `zoom`，永久锁死 1:1」 | `shell/displayCtl.ts:78` 是 `root.style.zoom = …`，顶栏有「缩放」五档（`topBar.ts:288-296`），**3 处坐标换算依赖它**（`selectionNotePop.ts:112`／`sheetResize.ts:8`／`deskSelect.ts:5`） | **冲突·待拍**（§3.1）                                                                                                                                                                          |
| 配色                 | OKLCH 语义色板                        | 令牌全是 sRGB 字面量（`tokens.css` 67 条声明／逐字节 `ink.css` 36 条·`#hex` 39 处＋`rgba()` 39 处）                                                                                      | **冲突·待拍**（§3.3）                                                                                                                                                                          |

**两处未跟踪文档**：`docs/architecture-and-dsh-runtime.md` 与 `docs/架构优化定案.md`。`npm run ci:fmt` 是 `prettier --check .`，实测这两份都过不了——提交前要 `prettier --write`。

---

## 3 开工前必须拍板的四件事

### 3.1 页面缩放 `zoom` 的去留

定案 §4 要「全站禁止 CSS `zoom`，永久锁死 1:1 统一 CSS 像素坐标系」。盘上 `zoom` 不是腐化产物，是**在用的功能**：顶栏「缩放」五档（80%—130%）写 `documentElement.style.zoom`，三处坐标换算按 computed `zoom` 折算。

- **A 照定案禁掉**：删顶栏那一档 UI + 改三处坐标换算。代价＝负责人少一个现有功能；收益＝坐标系干净，`getBoundingClientRect` 不用再折。
- **B 保留 `zoom`**：定案这条作废。代价＝浮层定位与拖拽要一直带折算系数（现状已经是这样，且能跑）。
- **C 折中**：保留但收口成 `displayCtl` 一个出口 + 一道闸门禁新增 `zoom` 读数。
- **D 改成 `transform: scale` 或 CSS `zoom` 换成字号乘子**：`transform` 会让 fixed 浮层与坐标全变、代价最大。

**推荐 C**。现在三处折算各自算一遍是隐患，但删功能不该由一次重构顺手带走。

### 3.2 六件逐字节 CSS 的去留

定案 §2.1 要「彻底清退所有 `.css`（包括 5 件逐字节冻结的 `legacy-*`/`shell-legacy-*`）」。盘上这 6 件 1,772 行的地位是：`.prettierignore` 逐字节豁免、台账 §8 第 9 条「改一个字节就破坏像素基线」、`ci-arch-css.mts` 的 `isPortedPiece()` 判 warn／error 分档、`ci-arch-font.mts` 的级联解算基线、`fontScale.css` 那 217 行覆盖表存在的唯一理由（压它们里面 257 条绝对 px）、`fontScaleDebt` 那 14 条死规则账。

- **A 全清退**：等于**放弃与旧平台 8765 的像素对照基线**——而 `ui:diff` 已于 2026-11-24 撤（旧平台不常驻），现在唯一的验收是负责人真机眼验。清掉之后，「迁得对不对」没有客观尺子，只能一屏一屏人眼看。代价最大。
- **B 全部原样保留**：`@layer` 严格分层做不成（未分层规则永远压过分层规则，见 §4.2），新样式必须靠特异性斗 old CSS。定案的核心收益（样式进图、无权重内战）拿不到。
- **C 分批**：先保留 6 件，新样式走 `@layer` 但**接受它们压在上面**（等价于现在的「自家件排最后」），逐屏迁完之后再按屏删对应段。代价＝分层语义在前几期是「名义上的」。
- **D 只保 `ink.css`（纸墨令牌与纸面）和 `tokens.css`，清 `legacy-1/2/3` + `shell-legacy-1/2`**：这五件是旧 `layer.css` 三段 + 外壳 CSS，覆盖面最广、也是像素基线的主要来源。

**推荐 C**。理由：A 把唯一的验收尺子扔掉，B 让定案白做；C 是唯一「先拿到收益、风险后置」的路。

### 3.3 配色改 OKLCH

定案要 `createThemeContract` 定义 OKLCH 语义色板。现状 `tokens.css` 67 条声明、逐字节 `ink.css` 36 条，全部是 sRGB 十六进制与 `rgba()`。

OKLCH 不是十六进制的等价写法：同一个颜色转换后色相有可见偏移，且 `rgba()` 的半透明叠色（`--line`／`--line2`／`--accent-soft` 这类）在 OKLCH 里没有等价式（要 `oklch(... / alpha)` 重算）。

- **A 全量转 OKLCH**：全站观感会变，需要负责人重新眼验每一屏。
- **B 只把色**值**收进 `createThemeContract` 的强类型契约，值仍是 sRGB**：拿到「令牌 ↔ 组件」的静态引用边（定案的核心收益），观感零变化。
- **C 新色板用 OKLCH、旧值原样保留**：两套并存，令牌表分叉。

**推荐 B**。契约定型与色彩空间是两件事，可以分开做；B 拿到 90% 收益、0 观感风险。真要上 OKLCH 另开一单，带逐屏像素对照。

### 3.4 `devDependencies` 白名单

`scripts/ci-arch-deps.mts:18` 的 `buildTools` 只有 `typescript`／`esbuild`／`eslint`／`prettier`／`npm-run-all`，另放行 `@types/*`、`@typescript-eslint/*`、`eslint-plugin-*`。

定案要往仓根 `devDependencies` 加 `@vanilla-extract/esbuild-plugin`（实测最新 2.3.22，peer 只要求 `esbuild >= 0.17.6`，盘上 0.24.2 满足）——**这一步会直接判 error**，`npm run ci` 红。同理 `packages/ui` 的 `dependencies` 加 `@vanilla-extract/css@1.21.3`／`@vanilla-extract/recipes@0.5.7`（可选 `@vanilla-extract/sprinkles@1.7.1`）在 `dependencies` 侧只校版本格式，能过。

- **A 把 `@vanilla-extract/esbuild-plugin` 加进 `buildTools` 白名单**：一行。
- **B 白名单改成 `@vanilla-extract/` 前缀规则**：为将来别的构建工具留口子，等于放松。
- **C 放进 `packages/ui` 的 `dependencies`（绕开白名单）**：语义错——它是构建期工具，会被当运行时依赖。

**推荐 A**。它本来就是「构建工具」，白名单漏了这一类而已。

---

## 4 两处技术假设，M0 用最小实验判定

这两条不实证就写代码，等于给后面三期埋雷。

### 4.1 `vanilla-extract` 的 CSS 能否按源路径收口（定案 §2.1 的 `orderCssOutputs()` 依赖它）

定案给的 `orderCssOutputs()` 从 `metafile.outputs[outPath].inputs` 取**源文件路径**，再按 `design-system/layers`／`tokens`／`surface` 三个前缀排优先级。

查证：`@vanilla-extract/esbuild-plugin` 的做法是在 `onLoad` 里把 `.css.ts` 编译成一个 JS 模块 + 一个虚拟 CSS 导入（插件源码 `packages/esbuild-plugin/src/index.ts` 的 `cssFileFilter` / `vanillaCssNamespace`），CSS 由 esbuild 自己合进 output。**metafile 里那个 input 到底记虚拟名还是 `.css.ts` 真实路径，没有实测数据。**

实证方法（半天）：

1. 造 3 个最小 `.css.ts`（`layers`／`tokens`／`surface`），加插件出一次码，`--metafile` 打到 `tmp/`。
2. 读 `outputs['dist/app/ui.css'].inputs` 的键，看是否含 `.css.ts`。
3. 若不含：改用**显式写入顺序**——在 `layers.css.ts` 里就 `globalLayer` 按 `reset, tokens, surface, components, utilities` 一次声明完，让层序由声明的首现顺序决定，不靠 output 排序。这条路一定成立，`orderCssOutputs()` 整段可以不要。

顺带一条现状：`uiOptions` 虽然写了 `splitting: true`，但全仓 **0 个动态 `import()`**，实测 `dist/app/` 只有 1 份 `ui.js`、0 个 chunk。定案说的「分包 CSS 同层顺序随机」在当前形态下**没有触发条件**。

### 4.2 `@layer` 与未分层样式

CSS 规范：**未分层的规则永远压过任何具名层的规则**，与特异性无关。所以只要 6 件逐字节 CSS 还是未分层的，`@layer reset, tokens, surface, components, utilities` 就只是在「新样式内部」排了序，对外仍是老的压新的。

实证方法：试点屏迁完后，量一遍「新样式 vs 逐字节件的同选择器」，确认压制方向。若确认老的压新的，则 §3.2 选 C 的前提成立——前几期必须靠「自家件排在拼接末尾」而不是靠层。

### 4.3 `container-type: inline-size` 与 `position: fixed`

`container-type: inline-size` 会建立包含块（等价于 `contain: layout style size` 的 inline 轴版本），其内部未进 Top Layer 的 `position: fixed` 后代**相对容器而非视口定位**。定案 §2 要给 `Surface.content` 挂 `container-type`，§4 要在内容区做划词工具条与浮框。

现状 21 处 `position: fixed`，其中 `deskNotes.css`／`notesScreen.css`／`graph.css`／`railSettings.css` 的几处挂在内容区内部。迁之前逐个确认：**进了 Popover Top Layer 的不受影响；手写 fixed 挂 `body` 的也不受影响；挂在内容根里的会错位。**

---

## 5 六期落地

分期原则：**每期都有真机可看的验收物**，不接受「空壳跑通 tsc」这种判据。定案的四里程碑里，第一个（「用空壳跑通四条命令」）验不到任何真实场景，把最大的风险（逐字节件处置）推到最后一期；这里拆开。

| 期                             | 做什么                                                                                                                                                                                                                                               | 完成判据（负责人真机）                                                                                                                                         | 这一期不动什么                       |
| :----------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------- |
| **M0 地基**（§3.4 拍板后开工） | 装三个 `@vanilla-extract/*`（精确版本）；`scripts/build.mts` 第②条流水线挂插件；§4.1／4.2／4.3 三个实证；`ci:arch` 加两道**只增不减**的闸门：`packages/ui/src/` 下禁新增 `.css`、禁新增 `innerHTML` 重画点                                           | `npm run ci` 绿 + `npm run build` 产出的 `ui.css` 与上一轮**逐字节相同**（证明插件没动任何现有样式）+ 三条实证结论入档                                         | 所有渲染代码、28 份 CSS 一个字节不动 |
| **M1 设计系统**                | `design-system/{layers,tokens,surface,sprinkles,highlights}.css.ts`；`createThemeContract` 的 `surfaceVars`（按 §3.3 选 B：值仍是 sRGB）；`Surface.{shell,content,fixedIsland}`；字号乘子接 `--fsstep`（与 `fontScale.css` 等价，不叠乘）            | 试点屏（建议 `foreshadow`·351 行 1 份·顶栏可见·有读有写）用新 `Surface` 渲染，其余 10 屏照旧；负责人眼验试点屏观感与旧版一致；字号五档在试点屏与外框上表现正确 | 其余 10 屏、`el()`、`innerHTML` 路线 |
| **M2 运行时内核**              | `runtime/{signal,scope,dom,router,store}.ts`。`scope` 基于 `AbortController`（现状 **0 处** `AbortController`、**11 处** `unmount` 手工注销、**207 处** `addEventListener`——这一层是净新增价值）；`store` 接现有 18 个 `sliceKey` + `rev`/409 状态机 | 试点屏改用 `createDom(scope)` + 信号，删掉那一屏的 `innerHTML` 重画点；切屏零残留（`scope.dispose()` 后监听数为 0）；409 冲突条与现状同形态                    | 其余屏                               |
| **M3 外壳与空间原语**          | `shell/`（顶栏／左栏／章条／右栏／屏头、`#det` 抽屉、`embed/{bridge,proxy}`）；`spatial/{highlightEngine,anchorPopover,resizeHandle}`                                                                                                                | DSH 嵌页实机：iframe 握手、`flow:api` 代发、`--fsstep` 全区缩放外壳不动、抽屉嵌套不叠乘、`Popover + Anchor` 在 iframe 边缘翻转、`CSS.highlights` 调字号不偏位  | 12 屏的业务逻辑                      |
| **M4 逐屏迁移**                | 按「小屏 → 大屏」：`sessions`(252)→`foreshadow`(351·已在 M1/M2 迁完)→`notes`(391)→`prose`(356)→`plot`(497)→`read`(533)→`assets`(1247)→`prefs`(836)→`library`(775)→`graph`(1013)→`desk`(4730)。每迁完一屏，删那一屏对应的自有 CSS 段                  | 每屏：负责人真机跑过该屏全部交互；该屏自有 CSS 行数归零；`ci:arch` warn 不涨                                                                                   | 已迁完的屏                           |
| **M5 收口**                    | 删 `scripts/styleOrder.mts`；`ci-arch-css.mts`／`ci-arch-font.mts` 换代（见下）；`@layer` 真正生效（此时逐字节件已按 §3.2 的选择处置）；`apps/plugin/src/styles.ts#L3` 注释漂移修正；`docs/architecture-and-dsh-runtime.md` §7 补齐                  | `npm run ci` 绿、`npm run release` 出 `.tgz`、纯净数据家首启 + DSH 真实加载闭环                                                                                | —                                    |

### M5 的闸门换代不是「废弃旧检查」

定案说「废弃旧 CSS 拼接检查」，但盘上这两道的实质分别是：

- `ci-arch-css.mts`（156 行）：**`var(--x)` 的声明／使用对账**——拦「写错一个变量名就静默消失」。
- `ci-arch-font.mts`（294 行）：**按交付顺序解算级联**，判「内容文字最后生效的那条必须引用标尺」。

两者的输入都是 `styleOrder` 那张 `.css` 路径表 + `readFileSync` 文本。样式进 `.css.ts` 之后：级联顺序改由 `@layer` 决定、变量由 TS 导入图决定、类名与变量名在编译后会被 hash。所以**两道都得重写成「读 `.css.ts` 的 AST 或符号图」**，不能删。判据可以沿用（声明对账、内容字号引标尺），换的是输入形态。

---

## 6 并存迁移的纪律

不开 git worktree 长期分支。理由：`packages/ui` 是 22,553 行的活体，台账上还有 4 条行数 warn、StoryGraph、创作事实收口等单子要动它；长期分支 rebase 十几次的冲突成本大于收益。真正需要隔离的是**编译链与闸门**，那两块可以做到「只增不减」地并存。

三条纪律：

1. **闸门只减不增**：M0 加的两道（禁新增 `.css`、禁新增 `innerHTML` 重画点）从加上那天起，数字只能降。这跟仓里现成的 `fontScaleDebt`（只减不增）是同一个做法。
2. **一屏一删**：每迁完一屏，同一笔提交里删掉那一屏的自有 CSS 与旧渲染代码。不留「新旧两套都能跑」的中间态过夜。
3. **主线照常**：其它单子照旧在 `master` 上做，但**不许碰 `packages/ui/src/styles/`**（新增样式一律进 `design-system/`）。

---

## 7 工作量

按 1 人、含自查与真机准备估（参考台账 §4 工作量表的口径：K 右栏重写 1—1.5 天，属「改」的量级；这里是「重写」，系数取 1.5—2×）。

| 期                                                  | 量级           |
| :-------------------------------------------------- | :------------- |
| M0 地基 + 三处实证                                  | 3—5 天         |
| M1 设计系统 + 试点屏                                | 6—9 天         |
| M2 运行时内核 + 试点屏改接                          | 5—8 天         |
| M3 外壳与空间原语                                   | 12—18 天       |
| M4 逐屏迁移（11 屏 / 约 11,000 行 / `el()` 502 处） | 25—35 天       |
| M5 收口与闸门换代                                   | 5—8 天         |
| **合计**                                            | **56—83 人天** |

粗的对照：22 份自有 CSS 4,491 行 → vanilla-extract 约 8—15 天；11 屏渲染代码重写约 30—45 天。定案用「4 个里程碑一步到位」的措辞容易读成几周的事，实际是 3—4 个月（单人）。

**建议**：M0—M2 先做完，用试点屏的真实读数决定 M3 之后是否按原样推进；如果试点屏能做到「观感一致 + 代码量下降 + 闸门可写」，再谈全量。

---

## 8 不做

- 不迁移 `apps/plugin` 的浏览器半（它吃 DSH 宿主注入的 React，与平台样式双域零交集；定案也只要求「小修对齐」——清 `styles.ts#L3` 的漂移注释、补文档 §7）。
- 不动 `packages/contracts`／`packages/runtime`／`packages/server`（定案判「保留强化」）。
- 不改 18 个 `sliceKey`／54 条端点／171 份 schema 对照件的形状。
- 不动 `apps/plugin/src/react.ts`（57 行，宿主 `require` 取 React 的那一层）。
