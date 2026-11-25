# S 段交接（StoryGraph 上下文装配）· 新会话从这里接

> 上一手会话（`session-82f97917…`）上下文到 95.8% 停工。本文件＝交接面：现在是什么、验到哪、下一步做什么。
> 口径与边界：[storygraph-scope.md](storygraph-scope.md)；调研与判据：[storygraph-focus-research.md](storygraph-focus-research.md)；工作包与待拍板：[storygraph-focus-plan.md](storygraph-focus-plan.md)。

## 一、状态

- 仓库：**未提交**（负责人要求不提交），`npm run ci` **exit 0**：eslint／fmt／tsc 干净，`ci:arch` 301 件 error 0／warn 12（`buildGraph.ts` 已拆到 347 行，那条超行 warn 已消），`ci:schemas` 164 份对平。
- 计划里的 **S0／S1／S2 已做完**（含主管追加的两条要求）；S3 及以后未开工。
- **负责人已验收这一层的正确性**：连着四轮真机核对（台词串门／事实串门／不限预算倒全量／拍借别人的拍名）都修完后，结论是“搜索结果满意”。这层的行为以本文件第三节与第五节为准，**别再改相关性规则与装载门槛**（再动要重走验收）。
- 主管追加的两条已满足：
    - `omitted` 记账覆盖 **节点／边／拍／台词／事实** 五类，`notes` 里按类别列条数与名字（名字最多列 4 个＋「…等 N 项」，防 notes 自己胖）。
    - `matchedBy` **带来源前缀**：`id:`／`name:`／`alias:`／`factKey:`／`beatTitle:`／`actor:`／`via:`／`value:`／`syn:`／`line:`。

## 二、现在这一层长什么样（`packages/runtime/src/domain/graph/`）

| 件                   |  行 | 管什么                                                                                                      |
| :------------------- | --: | :---------------------------------------------------------------------------------------------------------- |
| `graphCore.ts`       |  55 | 边权／`edgeKey`／`chapterOrderOf`／`revealOrderOf`／邻域预算常量（公共件·防 buildGraph↔graphTraverse 成环） |
| `graphTraverse.ts`   | 145 | 邻接表、度数、`expandNeighborhood`（从 `buildGraph` 拆出）                                                  |
| `buildGraph.ts`      | 347 | 建图＋索引（`asOf`／`neighbors`／`shortestPath`／`search`／`termsFor`）＋**词表 `termsOf`**                 |
| `graphLabels.ts`     |  29 | 记账用的人读标签（`实体·key`／`章 拍id 标题`／`章 beat 说话人`…）                                           |
| `graphRelevance.ts`  | 194 | `markRelevance`：按词表给节点／边／事实／拍／台词标 `matchedBy`＋`score`（按模式判台词与章内事实）          |
| `graphAssembly.ts`   |  68 | `assembleExplained`：只留“说得清为什么是它”的拍／台词／事实＋`omittedBy` 记账（无额度旋钮）                 |
| `queryGraph.ts`      | 335 | 五种模式折切片；末尾 `finalize()`＝`markRelevance`→`assembleExplained`                                      |
| `graphSliceParts.ts` |  87 | `factsByEntityOf`（含 `asOf` 切事实）／`visibleFactDocs`／`statsOf(+omittedBy)`                             |

契约（`packages/contracts/src/storyGraph.ts`）新增：`stats.omittedBy`、`nodes.matchedBy/score`、`edges.via/specificity`、`facts/beats/dialogues` 的 `matchedBy/score`。
**载荷大小不设参数**（负责人定：预算不是一条维度，信息正确才是）：入参里没有 `budgetChars`，装配层只问“这条说不说得清为什么是它”，说清的全给、说不清的挡下并记账。
CLI（`tools/storygraph.mjs`）：参数互斥报错（退出码 2）。
测试台（`tools/sg-console.mjs`）：表格与预设带 `matchedBy`／`score`／`omittedBy`（边另带 `via`／`specificity`）；`?preset=N` 时读数由服务端在返回 HTML 时就渲进 `window.__BOOT__`（首屏即出·贴个链接就能重现某一条读数）。

## 三、前后读数（`node tmp/measure_focus.mjs`·试点 11 档／120 条 facts／3 章件／63 拍／20 台词）

| 查询                         |    前 bytes |                                   后 bytes | 记账                    |
| :--------------------------- | ----------: | -----------------------------------------: | :---------------------- |
| `entity 人族 --depth 2`      |      52 412 |                                 **18 476** | 拍 52／台词 20／事实 50 |
| `entity 鬼族`（全书）        |      35 149 |                                  **9 301** | 拍 62／台词 20／事实 12 |
| `chapter 序章 --asOf 序章`   |      20 646 |                                 **27 329** | —（章内条目全说得清）   |
| `chapter 第12章`（全书切片） |           — |                                 **36 643** | —（章内条目全说得清）   |
| `search 虚面`                | 0（查不到） | **975**（命中第12章·拍名「虚面观察模式」） | —                       |
| `search 恶鬼`                |       4 832 |             6 311（10 条事实全带命中理由） | —                       |

汉字数：`entity 人族 d2` 7 292 → 1 834。注意**字节降幅小于汉字降幅**——`matchedBy`/`score`/`omittedBy` 这些新元数据本身占字节（这也是 S3 卡要解决的）。

`前` 那一列是旧实现（没有相关性层）的读数，只能在旧版上复现，后补的行给 `—`；其余列与 `node tmp/measure_focus.mjs` 同口径（量表已按三处读口同一个顺序读盘：不排序时 `notes` 里名字长短会让读数差几字节）。章模式变大是因为章内条目都能说清理由（`id:<章>`／`via:appears_in`），装配层不再按体量裁。

## 四、下一步（按 plan 的序）

1. **S3 三张卡**（等拍板-1 命令形状）：`entity-card`／`chapter-card`／`term-card`，分层 `primary/related/plot/rules/never`。
2. **完整性缺口（数据侧·待拍板）**：63 张拍里 53 张只挂角色名（韩铮、云岚…），而图里没有角色节点、也没有角色→种族 边，所以问种族只能靠拍名／拍概里出现种族名来命中（人得 11 张、鬼族得 1 张）。要把角色那半章内容接进来，得给角色建档（仓库里 `角色库` 18 份已转 JSON）或加一条归属边——这是数据活，等拍板。
3. S7（旧事实补揭示坐标）可与主线并行：试点 120 条 facts 里只有约 20 条带 `cites`，对照旧 `章节创作/第N章剧情.json` 的 124 个章坐标搬。
4. 待拍板 4 条（主管说会直接问负责人）：卡命令形状／静态关系边字段／角色状态与知情／可见档两轴。缺省预算那条已作废（预算不再是一条维度）。

## 五、别踩的五条

- **词表别乱挂**：`termsOf` 只在"这一拍真牵到该实体"（出场者／拍名／拍概含其 id 或别名）时才挂 `beatTitle`——上一版把每张拍名挂到每个实体，`search 虚面` 会命中祷告。
- **`termsFor` 的词条分种类，别一锅端**：`termsFor(id)` 里除了 id／name／alias，还有 `beatTitle:`／`factKey:`／`actor:` 这些“指向别处”的词条。拿它们当“这个角色的名字”去匹配就串门——上一版把「人族」词表里的 `beatTitle:魔族入侵与诅咒` 当名字用，于是问**魔族**时整个序章的拍都挂着 `actor:魔族入侵与诅咒` 进来了（问**鬼族**不会，因为没撞上）。匹配只认 id／name／alias，且 `matchedBy` 前缀写命中词的真实来源（`name:`／`alias:`／`actor:`），不一律写 `actor:`。
- **台词与事实都要带理由才留**：台词——章模式里章内台词挂 `id:<章>`、其余模式只认说话人与正文含词；事实——种子自己的恒挂 `id:<种子>`、邻域实体与章内出场者挂 `via:<边型>`、其余只认键与正文含词。装载门槛是“说得清为什么是它”（`via:` 以外的理由；章模式里 `via:` 也算），说不清的一律挡下并记进 `omittedBy`（旧那版靠额度半满闸门拦，拦不住：一类只有三条时前三条全被收下——实测 `entity 人族` 带出过虚灵、云岚的台词，`entity 鬼族` 带出过人族的六条「起源·家园」）。
- **不建测试件**（台账 §1 第 2 条）：验收＝负责人真机读数；`tmp/measure_focus.mjs`、`tmp/terms_probe.cjs`、`tmp/sg.sh` 都是一次性件，不进版本库。
- **三处读口同一份实现**：CLI／`GET /api/graph`／测试台都走 `queryGraph`，别在壳里补第二份逻辑。
