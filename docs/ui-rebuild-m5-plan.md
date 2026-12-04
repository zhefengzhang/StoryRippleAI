# M5 收口实施方案

> 判据真源＝`docs/ui-rebuild-plan-v3.md` §5 的 M5 行与 §3.6／§3.11 画像；这份只写**执行顺序、每批的验证与回滚点**。
> 一句话判据：`packages/ui/src/styles/*.css` 全部归零 → `legacy-old` 层清空 → `npm run ci` 绿。
> **本次架构调整不出 release 包**（负责人 2026-12-04 定）：v3 §5 里的「`release` 出 `.tgz`、纯净数据家首启」两条判据作废，收口的实机验收归负责人真机。

---

## 1 盘上现状（取盘时点 `a1b2950`）

| 项                                    | 读数                                                                                                                                                          |
| :------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 待清零的样式件                        | **25 份 `.css`／5,706 行**（M4 已删 `foreshadow/sessions/notes/plot` 四份与 `base.css` 里的正文块）                                                           |
| 逐字节移植件（`legacy-old` 里的六件） | `ink` 194／`legacy-1` 477／`legacy-2` 429／`legacy-3` 319／`shell-legacy-1` 302／`shell-legacy-2` 54 → 规则 **1,336** 条（692 纯类 / 595 含组合符 / 49 其余） |
| 交付顺序单一事实                      | `scripts/styleOrder.mts` 25 行（`build.mts` 拼接 + `ci-arch-css`／`ci-arch-font` 解算级联都读它）                                                             |
| 拼装                                  | `scripts/buildCss.mts` 把 25 份整体包进 `@layer legacy-old { … }`，再接 esbuild 出的 `*.css.ts` 产物                                                          |
| 已进 TS 的样式                        | 5 屏 `.css.ts`（在 `components` 层）+ `design-system/{layers,tokens,surface}`                                                                                 |
| 裸类名欠账基线                        | **446**（`ci-arch-rebuild.mts` 只减不增）                                                                                                                     |

**特殊结构清点（决定转换器的覆盖面）**：`@media` 24、`@keyframes` 15、`:root` 9、`@container` 2、`@property` 1、`@supports` 0、`@font-face` 0、`@layer` 0。15 个 `@keyframes` 的名字**全部只在同一份 CSS 内被 `animation:` 引用**（实测清点），没有 JS 侧按动画名取值。

---

## 2 核心风险＝层内顺序，不是转换器

`legacy-old` 是一整层，**层内胜负靠 `styleOrder.mts` 的拼接先后 + 特异性**。同名压层就靠这个顺序（例：`prefs.css` 用 `body[data-win='prefs']` 前缀压 `legacy-2.css`；`fontScale.css` 排末尾压住逐字节件写死的字号）。

样式一旦进 `.css.ts`，产物位置改由 esbuild 的模块图求值顺序决定 —— **拼接顺序这个真源当场失效**。所以 M5 不能「迁完 25 份再看观感」，必须先给顺序换一个新的单一事实。

**试过的解法（拆子层）实测不成立**：按交付顺序给 25 份各套一个 `legacy-old.<文件名>` 子层、层序声明一次写全——本机 33 屏基线**全红**（`world` 差 9.907%、`graph` 5.459%，连看着不相干的 `sess`／`prefs` 也红；同一时刻回退到未改动产物再跑是 31/33 一致，所以红灯是这次改动造成的，不是基线过期）。原因在层叠语义：**跨子层比较时层序压过特异性**，而 25 份同处 `legacy-old` 一层内时是「特异性优先、同特异性才看先后」。拆子层等于把跨文件层叠改成「按文件顺序无条件压制」，同名压层当场翻盘（`prefs.css` 压 `legacy-2.css`、`fontScale.css` 压逐字节件写死的字号）。**M5 期间 `legacy-old` 保持一整层。**

**成立的解法＝按交付顺序从末尾往前逐件迁**，靠这条不变量保住顺序：esbuild 出的 `*.css.ts` 规则拼在拼接区**之后**（同一层内＝后写胜），所以每次只迁「剩余拼接区里最靠后」的那一件——已迁的落到尾部、未迁的留在前部，两批各自相对顺序不变，且已迁的原本就排在未迁的之后 → 层内先后与特异性关系都不变（严格等价）。

- 迁移顺序＝`styleOrder` **倒序**：`fontScale` → `deskNotes` → `chatLive` → `quoteChip` → `prefs` → `newBookChips` → `assetsCard` → `graph` → `railSettings` → `desk` → `queue` → `overview` → `check` → `library` → `review` → `bridge` → `shellChrome` → `base` → `ink` → `legacy-3` → `legacy-2` → `legacy-1` → `tokens` → `shell-legacy-2` → `shell-legacy-1`；
- 已迁的挂 `layer: 'legacy-old'`（一个层出现多个块合法，层内按出现先后定胜负）；
- 顺序真源在 M5-3 之前仍是 `styleOrder.mts`（它同时是拼接清单与倒序迁移清单），删它时信息不丢——那时全部规则已在 TS 里，层内顺序改由 `ui.ts` 的导入次序决定，需在收口批把这份次序显式固定下来。〔待裁定：M5-3 里用 barrel 固化还是靠模块图自然序〕

### 2.1 两道样式闸门的读数真源＝装配产物（已随 M5-1 换完）

`ci-arch-css`（`var()` 声明／使用对账）与 `ci-arch-font`（字号级联）现在都读 `dist/app/ui.css`，共用 `scripts/css-cascade.mts` 一件（产物读取＋新鲜度守卫、源标记解析与行号映射、规则扫描）。

- **为什么读产物而不是读源码**：M5 起样式同时来自 `.css`（未迁）与 `*.css.ts`（已迁），「谁压谁」、「哪个变量真的被声明了」只有装配结果说话算数；`styleOrder.mts` 在 M5-3 要删，源码侧不再有顺序真源。v3 §5 那句「闸门改用 TS 符号图」按这个落：令牌对账靠 TS（`createThemeContract` 写错变量名编译期就报），级联判据靠产物。
- **新鲜度**：`npm run ci` 里新增 `ci:build` 排在 `ci:arch` 前；闸门自己再比一次 mtime——产物比任一样式源旧就直接报「先跑 npm run build」，不拿过期产物解算出一个会说谎的绿。
- **行号**：`buildCss.mts` 在每份老件前插一行源标记（以 `/*# src=` 开头），闸门据此把产物行号映射回源文件与源行号；映射不到＝这条规则出自已迁进 TS 的件，按产物坐标报。
- **顺带修一处既存缺陷**：`parseRules` 递归解 `@media` 时把**字符偏移当行数**传（`base + 换行数`）。只有几处 `@media` 时偏差小、没人注意；老样式整批进了 `@layer legacy-old { … }` 之后，一次递归就把后面所有规则的行号推到别的文件去（报出来的源行号全错）。改成全文线性扫描、at-rule 只透传不递归。

---

## 3 分批（每批一提交、一基线，任一批可单独回滚）

| 批                | 做什么                                                                                                                                                                                                                                                                                                                                                                                               | 验证                                                                                                                                          | 回滚点                       |
| :---------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------- |
| **M5-1 地基**     | 定死顺序口径（单层＋倒序，见 §2）；拿 `styleOrder` 末尾那一份 `fontScale.css` 做**机制验证**〔已做·33 屏差 0〕：转成 `.css.ts` 挂 `layer: 'legacy-old'`，其余一律不动                                                                                                                                                                                                                                | 33 屏 `ui-baseline --check tmp/m1/after-fs` 差 0（噪声底 0.01%）——只有这一件通过，才说明「TS 产物排在拼接区之后＝层内位置不变」这条不变量成立 | 只动一份件与拼装注释         |
| **M5-2 搬字节**   | 转换器 `scripts/m5-css-to-ts.mts`：把 `.css` 逐件生成 `.css.ts`——纯类与组合符一律 `globalStyle()`（类名字面量不变、逐字节保真），挂 `layer: 'legacy-old'`；`@media`→`media` 选项、`@keyframes`→`globalKeyframes()`（保名）、`:root`→`globalStyle(':root')`、`@property`→`createGlobalVar(name, {syntax,initialValue,inherits})`；`@container` 两块走 §4 兜底通道。**本批不换类名**，面板代码一行不动 | 按 §2 倒序逐件（或几件一批）跑 33 屏基线，要求 **差 0**；`.css` 只删不改                                                                      | 按件回滚                     |
| **M5-3 闸门换代** | 删 `styleOrder.mts`；`buildCss.mts` 退化为〔两道样式闸门已换代完·见 §2.1〕「层声明 + esbuild 产物 + 兜底通道」；`ci-arch-css.mts` 改读 TS 的 `var()` 声明／使用对账（拦「写错变量名静默失效」），`ci-arch-font.mts` 改按 `@layer` 子层序解算级联（不再按文件名排序）；`isPortedPiece()` 分档删除（批注②）                                                                                            | `npm run ci` 五道绿；两道闸门在 25 份新 `.css.ts` 上**0 误报**，并各造一条假违规确认能拦红                                                    | 闸门与拼装件同批             |
| **M5-4 换符号**   | 按 §3.11 六屏 + 六件里的 692 条纯类，把 `globalStyle()` 改 `style()`、面板裸类名换编译期符号；每迁一屏把该屏前缀登记进 `ci-arch-migrated.mts` 的 `migrated` 表；同名压层（prefs）与 SVG 动态类名（graph）按 §3.11 的手处理；状态短名 `on`/`sel`/`hit` 保持共用不换                                                                                                                                   | 每屏：33 屏基线差 ≤1% + 该屏交互负责人真机验收；`ci-arch-rebuild` 欠账从 446 **单调下探**                                                     | 按屏回滚（一屏一提交）       |
| **M5-5 收口**     | `fontScale.css` 覆盖表随逐字节件退场逐条删（只删「为压写死 px 而存在」的那些，仍需要的迁进 `--fs-ui-*`）；`apps/plugin/src/styles.ts#L3` 注释修正；v3 文档 §7 补齐                                                                                                                                                                                                                                   | 全仓 `styles/*.css` 计数 **0**；`npm run ci` 绿；33 屏基线差 ≤1%；负责人真机验收                                                              | 收口批（不出包，见开头判据） |

**M5-2 与 M5-4 分开是刻意的**：搬字节不换类名 → 可验证到 0 像素差；换符号才有编译期收益，但风险来自「别处按旧字面量写的选择器／查询静默失效」（M4 已踩过一次：字号覆盖在 100% 档不可见）。两件事不混在一批，出问题才能定位。

---

## 4 vanilla-extract 表达不了的：`@container` 兜底通道

实测 `@vanilla-extract/css@1.21.3` 的 API：`globalKeyframes(name, rule)` 保名、`createGlobalVar(name, declaration)` 会出 `@property`、`globalStyle` 带 `media`/`supports`/`layer` 选项 —— 只有 **`@container` 条件块没有对应 API**（`createContainer` 是容器**命名**，不是条件）。

涉及面只有 `legacy-3.css` 的 `.sbk2` 族两块（660px／460px 断点，共 11 条规则），且它依赖「评审台自身宽度」，改成 `@media` 会改观感。

处置：新增 `packages/ui/src/design-system/rawCss.ts`，导出这两块的**原样 CSS 文本**（带注释说明为什么走这里），`buildCss.mts` 把它拼在 `legacy-old` 层内 `legacy-3` 原来的位置。`.css` 文件仍归零，顺序仍在子层里。闸门 `ci-arch-css.mts` 加一条**只减不增**的兜底规则数基线（起点 11），防止这条通道变成新的「老 CSS 收容所」。〔待裁定：兜底通道是否长期保留到 M6〕

---

## 5 不做

- 不把 `@container` 改成 `@media`（改观感）。
- **不把 `legacy-old` 拆子层**（§2 实测：跨子层层序压过特异性，33 屏全红）。
- 不在 M5-2 换任何类名（顺序与符号不同时改）。
- 不动 `packages/contracts`／`runtime`／`server`，不改 18 切片／54 端点／171 schema 形状。
- 不给 `legacy-old` 加新层以外的东西：子层只承载「还没进 TS 的老样式」，M5 结束这一层应为空。
