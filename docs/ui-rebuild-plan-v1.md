# `packages/ui` 换代落地计划 v1

> 方案来源＝`docs/架构优化定案.md`。这份只写**怎么落、按什么顺序、什么算完**。
> 进度真源仍是 `任务计划.md` §4；这份定稿后在那边挂一行引用。
> **v1 与上一版的差别**＝负责人六条批注＋八项实机实测，逐条见 §2／§3。

---

## 1 结论

方向成立。但**定案的字面方案要按实测改三处**，其中两处是定案自己写错的：

1. 定案的「按 `metafile.outputs` 溯源排序 CSS」**做不出它想要的效果**——插件产出的 CSS 输入是 base64 编码的虚拟模块名，且同一份 CSS 会被复制进多个入口产物（实测见 §3.1）。正确解法是**显式 `@layer` 声明序 + 单入口**，不是排序。
2. 定案说 `splitting: true` 导致 CSS 层序随机——**当前仓里 0 个动态 `import()`，实测只出 1 份 `ui.js` 0 个 chunk**，这个隐患没有触发条件；但**一旦将来加了动态 import，它会真的出现**（实测多入口会出多份 CSS，同一份层声明复制进每一份）。
3. 定案说「全站禁止 `zoom`，锁死 1:1」——**实测发现 `container-type` 在 Chrome 158 里并不捕获 `position: fixed` 后代**（`filter`／`transform`／`contain:layout` 会，`container-type` 不会，§3.3）。所以「`zoom` 与容器查询冲突」这个顾虑不成立。**但自建缩放仍然删**——理由是负责人要的：缩放交浏览器、字号自己做（浏览器缩放是全屏原生缩放，浮层与 1px 线一起走；自建 `zoom` 要 4 处手工折算）。

**路线**：并存迁移、主线不停，分 6 期。工作量 **52—76 人天**（单人 3—4 个月）。

---

## 2 负责人六条批注的落实

| 批注                                                     | 落实方式                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **① 字号要自己做，缩放交给浏览器**                       | **删掉自建的页面缩放**（`displayCtl` 的 `zoomSteps`／顶栏「缩放」三枚钮／`Alt+-=` 键／`statusLine` 那行提示），改用浏览器原生缩放。**保留并强化字号档**：`--fsstep` 五档不动，迁进 `vanilla-extract` 的 `createThemeContract`，并补一处「字号档 × 容器宽度」的 `@container` 联动。三处按 `zoom` 折算的坐标代码（`selectionNotePop.ts:112`／`sheetResize.ts:8`／`deskSelect.ts:215`／`railResize.ts:34`，共 4 处）折算系数恒为 1，直接删掉折算层。 |
| **② 「逐字节件改一个字节就破坏像素基线」这条不再成立**   | 该约束作废（负责人判）。台账 §8 第 9 条、`.prettierignore` 那 6 行、`ci-arch-css` 的 `isPortedPiece()` 分档、`fontScale.css` 那 217 行覆盖表——**全部退出**。逐字节件按普通源码处理，`prettier` 格式化、可按需改。                                                                                                                                                                                                                                 |
| **③ 旧平台 8765 的对照基线可以放弃，但要和开发基线对照** | 弃用 8765。新基线＝**每次改动前抓一份「开发基线快照」**（同机 8766 当前态），改动后同口径重抓并比。`ui:diff` 已是纯 URL 对 URL，改造为基线模式（§6）。                                                                                                                                                                                                                                                                                            |
| **④ 配色转 OKLCH：可以做**                               | **全量转 OKLCH**。已实测往返转回 sRGB **通道误差 0**（§3.2），所以能既拿到 OKLCH 的语义好处、又不改任何一屏的观感。这是本计划里唯一「零代价」的架构升级。                                                                                                                                                                                                                                                                                         |
| **⑤ `devDependencies` 放行**                             | `ci-arch-deps.mts` 的 `buildTools` 加 `@vanilla-extract/esbuild-plugin`。                                                                                                                                                                                                                                                                                                                                                                         |
| **补充：不做划选高亮**                                   | `spatial/highlightEngine.ts` 从计划中**删除**。`highlights.css.ts` 随之取消。正文目前 `paraTextHtml()` 只做 `escText()`（纯文本、零 DOM 切片），**本来就没有高亮渲染**——删掉的是「本来要新增的东西」，不是现有功能。                                                                                                                                                                                                                              |

---

## 3 八项实测结论（决定方案形状）

全部在仓外 `~/.cache/ve-probe/` 用 `@vanilla-extract/css@1.21.3` + `@vanilla-extract/esbuild-plugin@2.3.22` + `esbuild@0.24.2` + 本机 Chrome 158.0.8127.37 跑出，未污染仓库。

### 3.1 vanilla-extract 在 esbuild 下的产物形态

| 实测                                           | 结论                                                                                                                                                                                              |
| :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 单入口 + `splitting: true`                     | 只出 `a.js` + `a.css`，**一份 CSS**。`metafile.outputs[...].inputs` 的键是 `vanilla-extract-css-ns:src/….css.ts.vanilla.css?source=<base64>` 这种虚拟名，**不是** `.css.ts` 真实路径。            |
| 双入口 + `splitting: true`                     | 出 `a.css` **和** `b.css`，两者都含完整的 `@layer reset;@layer tokens;…` 声明块（层声明被复制）。                                                                                                 |
| `globalLayer('reset')`                         | 产出 `@layer reset;`。五个 `globalLayer` 按调用顺序产出五行，**顺序即层序**，稳定（两次构建 md5 相同）。                                                                                          |
| `style({ '@layer': { [layerRef]: {...} } })`   | 产出 `@layer components { .cls { … } }`，正确。**注意**：`@layer` 必须是样式对象里的键，写成 `style({...}, '@layer', layerRef)` 第三参是错的（会产出 `@layer 0`…`@layer 9` 的乱码，实测踩到过）。 |
| `globalStyle()` + `'@layer'` + `'@media'` 嵌套 | 三种都能正确产出，`@media` 正确嵌在 `@layer` 里。                                                                                                                                                 |
| 类名与变量名                                   | 默认 `debug` 模式是 `.surface3_content__uoan350` 这种可读名；`minify` 时是 7 位 hash。变量名带 hash 后缀（`--bg__1jauf560`）。                                                                    |

**对定案 §2.1 的修正**：`orderCssOutputs()` 那段代码指望从 metafile 拿到 `.css.ts` 路径来排序——**拿不到**。改成：`layers.css.ts` 里五个 `globalLayer()` 按固定顺序调用一次，层序由声明首现顺序决定，不靠 output 排序。这条路实测成立，`styleOrder.mts` 也确实可以删。

**但有个前提**：层声明必须**只有一个来源**。多入口会把层声明复制进每份 CSS，只要 `<link>` 只引一份就没问题；将来若加动态 import（M0 就加一道闸门禁掉），这条会破。

### 3.2 OKLCH 往返精度

10 个真实令牌（`--bg`／`--layer`／`--ink`／`--ink2`／`--seal`／`--accent`／`--dusk`／`--amber`／`--info`／`--ok`）走 sRGB → OKLCH → sRGB，**最大通道误差 0**。

所以「转 OKLCH 会改观感」这个担心不成立——**可以零观感代价拿到 OKLCH**。但 `rgba()` 的半透明叠色（`--line`／`--line2`／`--accent-soft`／`tint-*` 等）要改写成 `oklch(L C H / α)`，alpha 数值原样搬，叠色结果不变（同样的 alpha 在同样的底色上）。

### 3.3 `container-type` 不捕获 `position: fixed`

本机 Chrome 158 实测（`ct4.html`，`container-type: inline-size` 容器内放 `position: fixed`）：

| 容器属性                      | fixed 子元素的 rect                                 |
| :---------------------------- | :-------------------------------------------------- |
| `container-type: inline-size` | `{x:10, y:10}` —— **相对视口**，正确逃逸            |
| 无（普通 div）                | `{x:10, y:10}` —— 同上                              |
| `filter: blur(0px)`           | `{x:410, y:1110}` —— 被捕获（对照组，证明测试有效） |

**结论**：定案担心的「`container-type` 会困住 fixed 浮层」**不会发生**。`Surface.content` 可以放心挂 `container-type: inline-size`，现有 21 处 `position: fixed` 一个都不用改。

（`contain: layout` 会捕获，实测 `{x:200,y:460}`；所以只用 `container-type`，不要顺带加 `contain: layout`。）

### 3.4 `@layer` 与未分层样式的优先级

实测：**未分层规则永远压过具名层规则**，与特异性无关（`.t{color:blue}` 未分层 vs `@layer components{.t{color:red}}` → 结果 `blue`）。

**这是迁移期的核心机制**。解法（已实测）：把老的未分层 CSS 整体塞进一个**排在最后的层** `legacy-unmigrated`，层序声明为 `@layer reset, legacy-unmigrated, tokens, surface, components, utilities`——因为 `legacy-unmigrated` 排在 `tokens` 之前，新系统的层全部压过它，等价于现在「自家件排在拼接末尾」的语义（实测 `both` → 新色 win，`only-old` → 老色仍生效）。

所以**逐字节件可以保留到 M5，不需要为了分层而提前清退**。这与批注②「可以动」不冲突——能动了，不等于必须现在动。

### 3.5 Chrome 158 的原生能力

`Popover API`／`CSS Anchor Positioning`（含 `position-try-fallbacks`）／`CSS.highlights`／`document.caretPositionFromPoint` **全部支持**（`CSS.supports` 实测）。M3 的空间原语可以按定案的写法做。

### 3.6 现有 CSS 的复杂度画像

| 文件                 |    规则数 | 纯类（可直接 `style()`） | 含组合符（需 `globalStyle()`） | 其余（元素/属性/伪） |
| :------------------- | --------: | -----------------------: | -----------------------------: | -------------------: |
| `ink.css`            |       130 |                       89 |                             32 |                    9 |
| `legacy-1.css`       |       358 |                      205 |                            132 |                   21 |
| `legacy-2.css`       |       280 |                      138 |                            139 |                    3 |
| `legacy-3.css`       |       222 |                      104 |                            114 |                    4 |
| `shell-legacy-1.css` |       288 |                      145 |                            131 |                   12 |
| `shell-legacy-2.css` |        58 |                       11 |                             47 |                    0 |
| **合计**             | **1,336** |                  **692** |                        **595** |               **49** |

三桶互斥、合计等于规则数（692 + 595 + 49 = 1,336）。

**595 条含后代／兄弟组合符**（占 45%），这是 `vanilla-extract` 的 `style()` 表达不了的——只能 `globalStyle()`。它决定了 M5 搬逐字节件时**近一半的规则要走 `globalStyle()` 而不是 `style()`**，而 `globalStyle()` 不产出类名导出、拿不到编译期类型校验，是这次迁移里唯一一张「降级券」。建议 M5 按文件付，不按屏付。

### 3.7 M0 核心假设：把现有 6,263 行整体包进一个层，渲染不变

拿**仓里真实的 `dist/app/ui.css`**（216,454 字节 6,263 行）做两版：原样 vs 前面加 `@layer reset, legacy-unmigrated, tokens, surface, components, utilities;` 再把整份包进 `@layer legacy-unmigrated { … }`。同一份真实页面骨架（顶栏／左栏／台面／空态／状态条／抽屉）、1440×900 无头 Chrome 158 各抓一份：

| 项                                                                                      | 结果                                            |
| :-------------------------------------------------------------------------------------- | :---------------------------------------------- |
| 九处几何与计算样式（顶栏／左栏／台面／空态 rect、背景色、字号、页签色、`scrollHeight`） | **完全一致**                                    |
| 整屏截图                                                                                | **PNG 字节完全相同**（128,207 字节·逐字节相等） |

**结论：M0 可以做成零风险的一步**——老 CSS 一个字节不改，只多一层包裹，出码与现状逐像素一致。这也让「逐字节件到底动不动」变成**后期可选项**，而不是开工前必须回答的问题。

### 3.8 层内 `!important` 的优先级是反的

实测：`@layer legacy-unmigrated, components;` 下，两边都写 `!important` 且同特异性时，**先声明的 `legacy-unmigrated` 胜出**（`color` 得蓝、`height` 得 999px）；非 `!important` 时反过来，`components` 胜出。

这意味着 `legacy-unmigrated` 里那一条 `!important`（`shell-legacy-1.css:291` 的 `.det.min{height:auto !important}`）在新层序下**会反过来压过新系统**。量很小（全仓就 1 条），M0 单独处理：把它从 `legacy-unmigrated` 里挑出来，或在新系统里同选择器加 `!important`。**这条必须写进 M0 验收**，否则迁抽屉相关屏时会蹊跷地不生效。

---

## 4 定案读数与盘上现状

取盘时点＝`809fce5`（`master`，工作区干净）。

| 项             | 定案写的                    | 盘上实测                                                                                     | 处理                                                                                                                                              |
| :------------- | :-------------------------- | :------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| 样式件         | 27 份（含 5 件 `legacy-*`） | **28 份 6,263 行**；逐字节 6 份 1,772 行，自有 22 份 4,491 行                                | 按 28／6 算                                                                                                                                       |
| React shim     | 「彻底清理」                | `packages/ui` 里 **0 处 React**（源码／`package.json`／`index.html` 全无），无 JSX、无 `h()` | 无对象可清。真实现状＝`common/cells.ts:6` 的 `el(tag,className,text)`，**502 处调用／40 份文件**，状态变更靠 `innerHTML` 整块重画（25 处／17 份） |
| `sliceKey`     | 17                          | **18**（多 `graph`）                                                                         | 按 18                                                                                                                                             |
| 端点           | 53                          | **54**                                                                                       | 按 54                                                                                                                                             |
| 面板           | 12 屏／3 hidden／9 可见     | **11 个已登记／3 `navHidden`／顶栏可见 8**                                                   | 按 11／3／8；`docs/architecture-and-dsh-runtime.md` §4 与台账 §2 一并刷                                                                           |
| schema         | 171                         | 171                                                                                          | 一致                                                                                                                                              |
| `ci:arch`      | 未给                        | **348 文件，error 0 / warn 7**                                                               | 新闸门「只减不增」                                                                                                                                |
| `@layer`／`ve` | 有                          | **都没有**                                                                                   | 净新增                                                                                                                                            |
| 页面缩放       | 禁 `zoom`                   | `displayCtl.ts:76` 的 `root.style.zoom`，五档 + 顶栏三钮 + 4 处坐标折算                      | **按批注①删除自建缩放**                                                                                                                           |
| 配色           | OKLCH                       | `tokens.css` 67 条 + `ink.css` 36 条，`#hex`/`rgba()` 各半                                   | **按批注④全量转 OKLCH**                                                                                                                           |

**两份未跟踪文档**（`docs/architecture-and-dsh-runtime.md`、`docs/架构优化定案.md`）过不了 `prettier --check`，而 `npm run ci:fmt` 是 `prettier --check .`——提交前须格式化。

---

## 5 六期落地

| 期                       | 做什么                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 完成判据                                                                                                                                                        |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M0 地基**              | 装 `@vanilla-extract/{css@1.21.3, recipes@0.5.7}`（`packages/ui/dependencies`）+ `@vanilla-extract/esbuild-plugin@2.3.22`（仓根 `devDependencies`，进 `buildTools`）；`build.mts` 第②条挂插件；`design-system/layers.css.ts` 五层声明；**老 CSS 整体包进 `legacy-unmigrated` 层**（§3.4 已用真实 ui.css 实测零差异·§3.7），保证 M0 出码与现状**逐像素一致**；单独处置 `shell-legacy-1.css:291` 那一条 `!important`（§3.8）；`ci:arch` 加三道只增不减的闸门：禁新增 `.css`、禁 `import()`、禁手写裸类名 | `npm run ci` 绿；`npm run build` 出的 `ui.css` 与改造前抓的基线**像素差 0%**（`ui:diff` 自比自）；三道新闸门在现有代码上 0 误报；抽屉（`.det.min`）开关高度正常 |
| **M1 设计系统 + 试点屏** | `tokens.css.ts`（OKLCH + `createThemeContract` 的 `surfaceVars`）、`surface.css.ts`（`Surface.{shell,content,fixedIsland}`）、`sprinkles.css.ts`；**删自建缩放**（批注①：`displayCtl` 的 `zoom` 一整族 + 顶栏缩放三钮 + 4 处 `pageZoom()` 折算）；`foreshadow`（351 行、1 份、顶栏可见、有读有写）整屏迁到新体系                                                                                                                                                                                       | 字号五档在试点屏与外框上表现正确、外壳纹丝不动；浏览器 Ctrl+± 缩放时浮层不再错位（因为折算层已删）；试点屏观感与基线一致；`foreshadow.css` 删除                 |
| **M2 运行时内核**        | `runtime/{signal,computed,effect,batch}`（~120 行）、`scope.ts`（`AbortController`，现状 **0 处**，`unmount` 手工注销 **11 处**，`addEventListener` **207 处**——这是净新增价值）、`dom.ts`（`createDom(scope)` + `el` 扩展成 4 参：attrs／children／事件，兼容现有 502 处 3 参调用）、`router.ts`、`store.ts`（18 切片 + `rev`/409 状态机，冲突条沿用 `common/conflictBar.ts`）                                                                                                                        | 试点屏改用 `createDom(scope)` + 信号，删掉该屏 `innerHTML` 重画点；切屏后 `scope.dispose()` 把监听数归 0；409 冲突条形态不变                                    |
| **M3 外壳与空间原语**    | `shell/`（顶栏／左栏／章条／右栏／屏头、`#det`、`embed/{bridge,proxy}` 从现有 521 行收口）；`spatial/{anchorPopover,resizeHandle}`——**不做 `highlightEngine`**（负责人：不做划选高亮）                                                                                                                                                                                                                                                                                                                 | DSH 嵌页实机：iframe 握手、`flow:api` 代发、字号档全区生效且外壳不动、抽屉嵌套不叠乘、`Popover + Anchor` 在 iframe 边缘翻转到屏幕内侧、拖拽在三栏与抽屉上都跟手 |
| **M4 逐屏迁移**          | 按「小屏→大屏」：`sessions`(252)→`notes`(391)→`prose`(356)→`plot`(497)→`read`(533)→`assets`(1247)→`prefs`(836)→`library`(775)→`graph`(1013)→`desk`(4730)。每迁完一屏删对应自有 CSS                                                                                                                                                                                                                                                                                                                     | 每屏：负责人真机跑过该屏全部交互；该屏自有 CSS 归零；`ci:arch` warn 不涨                                                                                        |
| **M5 收口**              | 删 `styleOrder.mts`；逐字节 6 件按 §3.6 的画像分批迁（692 条纯类选择器可直搬 `style()`，595 条含组合符走 `globalStyle()`）；`ci-arch-css.mts`／`ci-arch-font.mts` 改用 TS 符号图而非 CSS 文本；`fontScale.css` 覆盖表随逐字节件清退而删；`apps/plugin/src/styles.ts#L3` 注释修正；文档 §7 补齐                                                                                                                                                                                                         | `npm run ci` 绿、`release` 出 `.tgz`、纯净数据家首启 + DSH 加载闭环；全部 28 份 `.css` 归零                                                                     |

### M5 的闸门换代不是「废弃旧检查」

- `ci-arch-css.mts`（156 行）实质是 **`var(--x)` 的声明／使用对账**——拦「写错一个变量名，边框/颜色静默消失」。
- `ci-arch-font.mts`（294 行）实质是 **按交付顺序解算级联**，判「内容文字最后生效的那条必须引用标尺」（`contentSelectors` **73 条**）。

样式进 `.css.ts` 后：级联顺序改由 `@layer` 决定、变量由 TS 导入图决定、类名与变量名编译后被 hash。两道都得**改成读 TS 源码**，不能删。判据可以沿用，换的是输入形态。

---

## 6 基线对照（批注③的落法）

弃用 8765 之后，「开发基线」＝**改动前同机抓的一份截图集**。`scripts/ui-pixel-diff.mts` 已经是纯 URL→URL（只依赖 URL，不依赖旧平台），改造三处即可当基线闸门：

1. 加 `--save-baseline <dir>`：抓完把 `{屏名}.png` + `{屏名}.geo.json`（`--geo` 那 25 个选择器的 rect）落盘。
2. 加 `--baseline <dir>`：与落盘的那份比，不比 URL。
3. 屏清单写死进脚本（11 屏 × 3 视口档），一条命令跑全套。

基线件落 `~/.cache/novel-ci/baseline/<提交号>/`（不进仓，避免仓库膨胀；台账 §7 已规定临时件落仓外）。

**这一条是 M1 之后每一期的准入闸门**：没有基线就开不了工，比完没到阈值不进下一期（阈值见 §9 第 4 条）。

同时补一条基线闸门覆盖不到的东西：**空状态与报错态**。空态文案集中在 `desk`（7 份件）、`library`、`read` 三处（`dempty`／`dguide` 那一族 class），其余 8 屏的空态是各屏自己拼的一段文字——迁屏时容易漏。基线脚本要带 `--act` 把每种空态点出来抓，每个屏至少一张空态图。

---

## 7 工作量

| 期                                                     | 量级           |
| :----------------------------------------------------- | :------------- |
| M0 地基                                                | 2—3 天         |
| M1 设计系统 + 试点屏 + 删自建缩放                      | 6—9 天         |
| M2 运行时内核 + 试点屏改接                             | 5—8 天         |
| M3 外壳与空间原语（**去掉高亮引擎，比上版少 3—4 天**） | 9—14 天        |
| M4 逐屏迁移（11 屏 / 约 11,000 行 / `el()` 502 处）    | 25—35 天       |
| M5 收口（含 1,336 条逐字节规则的搬迁）                 | 5—7 天         |
| **合计**                                               | **52—76 人天** |

**建议**：M0—M2 做完（约 13—20 天），用试点屏的真实读数决定 M3 之后是否按原样推进。

---

## 8 不做

- 不迁移 `apps/plugin` 浏览器半（吃 DSH 宿主注入的 React，与平台样式双域零交集）；只清 `styles.ts#L3` 漂移注释、补文档 §7。
- 不动 `packages/contracts`／`packages/runtime`／`packages/server`。
- 不改 18 个 `sliceKey`／54 条端点／171 份 schema 对照件的形状。
- 不动 `apps/plugin/src/react.ts`（57 行，宿主 `require` 取 React 的那一层）。
- **不做划选高亮**（负责人 2026-12 定）：`spatial/highlightEngine.ts` 与 `design-system/highlights.css.ts` 不进计划。
- **不做自建页面缩放**（负责人 2026-12 定）：`displayCtl` 的 `zoom` 一族删除，缩放交浏览器。

---

## 9 待裁定

1. **`legacy-unmigrated` 层的去留时点**：M5 之前它承载全部老样式。是「M5 一次性清空」还是「每迁完一屏，从 `legacy-unmigrated` 里摘掉那一屏的规则」？后者更稳（问题能定位到屏），但需要按选择器前缀切分 `legacy-unmigrated` 的输入，多一层构建逻辑。**§3.7 已证实整层包裹零差异，所以「M5 一次性清空」是可接受的保守选。**
2. **`el()` 的迁移形态**：M2 提的「`el` 扩成 4 参、兼容现有 502 处 3 参调用」是保守做法；激进做法是直接换 `createDom(scope)` 的 `el`、502 处全部改写。前者省事但会在 M4 留下两套写法；后者一次到位但 M2 的改动面从 1 屏变成全仓。
3. **字号档的上限**：现在是 5 档（85%—150%）。转进 `createThemeContract` 时是维持 5 档，还是借机扩到 7 档（70%—200%）？扩档要重算 `fontScale.css` 那份封闭覆盖表的全部基数。
4. **基线比对阈值**：`ui:diff` 默认 `--max 1`（1%）。迁屏时是否放宽到 3%？我倾向**严格保持 1%**，超了就查——因为现在没有旧平台可辩「本来就该不一样」。
