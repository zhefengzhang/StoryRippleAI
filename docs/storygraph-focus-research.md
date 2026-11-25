# StoryGraph 信息失焦调研：现状全量体检、外部做法对照与设计取向

调研日期 2026-11-25。触发点是一次真实查询：

```bash
node tools/storygraph.mjs query --entity 鬼族 --chapter 序章 --q 鬼 --asOf 序章
```

它给出 20.6 KB／698 行／2621 汉字，其中与"鬼族"直接相关的只有 3 条事实与 1 条边。本报告不只看这一条命令，而是把**所有查询面**都量一遍，再对照外部成熟做法，给出取向。

量表脚本：`tmp/measure_focus.mjs`（只读·调同一份 `queryGraph`·可重跑）。

---

## 一、现状实测（试点：11 份事实档／120 条 facts／3 份章件／63 拍／20 条台词）

| 查询                           |  bytes |  行数 |  汉字 | 节点 |  边 |  拍 | 台词 | 事实条 | 事实组 |
| :----------------------------- | -----: | ----: | ----: | ---: | --: | --: | ---: | -----: | -----: |
| `stats`                        |    466 |    27 |    20 |    0 |   0 |   0 |    0 |      0 |      0 |
| `search 恶鬼`                  |  4 832 |   169 |   525 |    1 |   0 |   0 |    0 |     10 |      1 |
| `entity 鬼族 --asOf 序章`      |  5 260 |   192 |   712 |    2 |   1 |  10 |    0 |      3 |      1 |
| `entity 鬼族`（全书）          | 35 149 | 1 214 | 4 892 |    4 |   4 |  63 |   20 |     22 |      3 |
| `entity 人族 --depth 2`        | 52 412 | 1 748 | 7 146 |    8 |  21 |  63 |   20 |     63 |      6 |
| `chapter 序章 --asOf 序章`     | 20 646 |   698 | 2 621 |   11 |  14 |  10 |    0 |     41 |      6 |
| `chapter 第12章 --asOf 第12章` | 30 231 |   991 | 4 317 |   13 |  30 |  30 |   16 |     14 |      2 |
| `path 鬼族→魔族`               |  1 870 |    96 |   100 |    3 |   3 |   0 |    0 |      0 |      0 |

全库外推（`资产库/*/已入文` 已过 `assetDocSchema` 的 **122 份**：角色 18／种族 13／组织 9／道具 47／场景 35，共 419 节、40.4 万字符）：按试点"一条 fact 平均 174 字符"折算，**若章模式仍整片给 ≈ 419 条 ≈ 7.1 万字符 ≈ 4.8 万 token**。

### 逐条诊断

| #   | 症状                                       | 实测证据                                                                                                    | 根因位置                                                                                      |
| :-- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| D1  | 参数冲突静默改写                           | 同带 `--entity 鬼族 --chapter 序章 --q 鬼` → 实跑 `chapter`，`--entity`／`--q` 被丢，**零提示**             | `tools/storygraph.mjs`：`args.chapter ? chapter : entity`；`query` 下 `--q` 不参与            |
| D2  | 章模式＝整片倾倒                           | `chapter 序章` 给 **11 节点／14 边**＝截至序章的全部；第12章给 13／30＝全部                                 | `queryGraph.ts` 章模式 `nodes: sliced.nodes, edges: sliced.edges`（注释自认"直接给整份切片"） |
| D3  | 事实组按"有档的实体"给，不是按本章出场者给 | `chapter 序章` 出 6 组 41 条（含圣族 14 条）；而序章的 `casts` 边只有 **4** 条                              | 同上：`cast` 集合只由 `appears_in` 推，`factsByEntityOf` 又把 ruleset 之外全放                |
| D4  | 预算只管图邻域，不管载荷                   | `entity 人族 --depth 2` = **52.4 KB**，`truncated=false`、`omitted=0`——没有任何一处说"我给了多少、略过多少" | `buildGraph.ts` 的 `graphBudget` 只作用在 `neighbors()`；`facts`／`beats`／`dialogues` 无上限 |
| D5  | 实体邻域也整段倾倒前情                     | `entity 鬼族`（全书）带 **63 拍＋20 条台词**，其中与鬼族相关的拍 **0**                                      | `collectPlot()` 只按 `asOf` 过滤，不按"与种子相关"过滤                                        |
| D6  | 没有"命中理由"，模型无从排序               | 载荷里没有任何"为什么给这条"；698 行里 87% 与种子无关                                                       | 契约形状缺 `matchedBy`／`score`；`search` 只认 id／name／alias                                |
| D7  | 激活所需的词不在载荷里                     | 别名（恶鬼／小鬼）、未定清单（39 条）、`voice/limits/knowledge` 全在档里但**不输出**                        | `graphFactSchema` 只带 `key/value/visibility/cites`                                           |
| D8  | 词级检索缺位                               | `--q 鬼` 无效；`search 虚面` 空手而归（它在 `§2.3-2` 的事实正文里）；`search 门童` 空（无档）               | `buildGraph.search()` 只扫节点名与别名                                                        |
| D9  | 无知情视角                                 | 载荷不区分"读者已知道／哪个角色知道／只有作者知道"                                                          | 图层没有 state／epistemic 维度（`visibility` 只有读者侧一档）                                 |
| D10 | 发现性差                                   | `stats` 只报"13 节点／30 边"，不列实体名——会话不知道能问什么                                                | `mode:'stats'` 分支只回 `notes`＋`stats`                                                      |

**失焦的机理**（不是"给多了"这么简单）：载荷是无主次的平铺桶 → 模型自己去做相关性判断 → 而模型的相关性判断本身会被长度与干扰项拖坏。见第二节 A 组证据。

---

## 二、外部调研

### A. 长上下文的行为事实（为什么"多给"是负资产）

- **Lost in the Middle**（Liu et al., TACL 2023, [arXiv:2307.03172](https://arxiv.org/abs/2307.03172)）：模型对长上下文的利用率**不均匀**，相关信息落在中间时性能明显掉，呈 U 形；多文档问答里文档数量一多就退化。
- **Context Rot**（Chroma 技术报告 2025-07-14, [trychroma.com/research/context-rot](https://www.trychroma.com/research/context-rot)）：18 个模型（含 GPT-4.1、Claude 4、Gemini 2.5、Qwen3）在**任务复杂度恒定、只加输入长度**的条件下性能随长度持续恶化；**语义型 needle**（不与问题字面匹配）比字面型更难；**加入干扰项**后失败明显增多，且失败里高频把相邻干扰项当答案；重复词任务里连"照抄"都会崩。
- 结论：给 20 KB 无关设定不是"冗余"，它同时**抬高了目标事实被忽略的概率**并**提供了可被抄走的错误素材**。

### B. 写作工具的做法（最贴近我们的场景）

- **NovelAI Lorebook**（[docs.novelai.net/en/text/lorebook](https://docs.novelai.net/en/text/lorebook/)）：条目带 **activation keys**，只有键出现在**近期正文**里条目才被插入；另有 **Search Range**（扫描范围）、**Insertion Order**（插入次序）、**token 预算与 overflow 行为**、**Advanced Conditions**（关键词匹配／其它条目已激活／字符串与数值比较／AND·OR·NOT）、**Cascading activation**（条目之间互拉）。
- **SillyTavern World Info**（[docs.sillytavern.app/usage/core-concepts/worldinfo](https://docs.sillytavern.app/usage/core-concepts/worldinfo/)）：主键＋**Optional Filter**（AND ANY／AND ALL／NOT ANY／NOT ALL）；**Scan Depth**（扫最近几条消息）；**Context %／Budget**——"预算用完就不再激活，**哪怕键命中**"，且明确"Constant 条目先入，再按 Order 从大到小"；**Inclusion Group ＋ Group Weight ＋ Use Group Scoring**（同组只留一条，**命中键越多得分越高**，用来在互斥候选里选一个）；**Recursion**（三态：不可被拉／不再外拉／只在递归时激活＋Recursion Level）；**Sticky／Cooldown／Delay**（时效）；**Match whole words／Case-sensitive**（中文文档明确警告：不分词的语言建议关掉整词匹配）；**Vector Storage** 作为键匹配的替代，但文档自己承认"要确定性就用关键词"。
- 这两家的共同点：**检索单位是条目而不是图切片**；**激活是规则而不是"整片给"**；**预算是硬闸门**，超了宁可少给。

### C. 检索与上下文工程

- **Aider Repository Map**（[aider.chat/docs/repomap.html](https://aider.chat/docs/repomap.html)）：对全仓建图，用**图排序算法**（节点＝文件，边＝依赖）挑出"被引用最多的关键标识符"，**按 token 预算（默认 `--map-tokens 1k`）裁剪**，并**按聊天状态动态调整**；地图只给签名与关键行，需要更多时让模型自己点名要文件。
- **Anthropic：Effective context engineering for AI agents**（[anthropic.com/research/effective-context-engineering-for-ai-agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)）：**just-in-time retrieval**（只放标识符／路径，运行时按需取）；**compaction**；**structured note-taking**；**sub-agent**——子代理烧几万 token 探索，只回 1 000–2 000 token 的蒸馏结论；系统提示要在"right altitude"，追求"完整描述预期行为的**最小集合**"；常见失败模式之一就是**工具集过大、决策点含糊**。
- **NarraWorld / Shared Worlds, Private Minds**（[arXiv:2609.32401](https://arxiv.org/html/2609.32401)）：共享叙事图之上投**四个视图**——既定世界状态／角色立场与知情／已发生事件／进行中的剧情线；写入前做 **query plan**：`F_q`（要什么形态的证据）、`K_q`（焦点角色）、`r_q`（检索意图）、`N_q`（还缺什么及其依赖）——因为"重写背叛戏"这类请求本身**不含**它需要的角色关系与前史；**scale-adaptive retrieval**（事实→原子记录，局部互动→场景与事件，持续发展→剧情线）；**budgeted assembly**（给定记忆预算装配）。评测里有 **ConStory-Bench 的 consistency error density**。
- **Narrative World Model（NWM）**（[arXiv:2607.05577](https://arxiv.org/html/2607.05577)）：记忆＝**已定稿正文的投影**而不是未来意图；`M_n = Publish(C_n, M_{n-1})`，`X_{n+1} = Retrieve(M_n, O_{n+1})`；**因果截止严格：查询与续写只能用截至第 n 章的更新，第 n 章之后的 scaffold 一律隐藏**；记录带**证据跨度与来源章**；**时间知识图带 valid_at／invalid_at 区间**；区分 **event order 与 reveal order**、focalization／认知状态、dramatic function、promise/payoff；检索＝**BM25 ＋ 向量 ＋ 一跳图扩展**，装配成"chapter-safe evidence packet"，固定读者**答题或弃权**。它点名了两条我们同样会中的枪：**滚动摘要会丢掉后来变成关键的情节细节**；**RAG 会捞到"东西搬走之前在哪"的旧段落**。
- **Continuity Atlas / AI Story-Memory Engine**（[ryanpyles.com/writing/ai-story-memory-engine](https://ryanpyles.com/writing/ai-story-memory-engine)）：角色不是记录，而是**稳定不变量 ＋ 有序状态序列**（每个状态带生效章位、`knows`／`doesNotKnow`／`readerKnows`／`authorOnly`）；**事实只对某个状态为真**，并做时间校验（状态不能"知道"未来章才出现的事实）；它的核心论点：story bible 冻结真相、向量索引丢失结构，**检索系统藏不住"现在还不该写"的事实，因为它不知道该藏**。
- **Remember Me**（ICCC 2026, [PDF](https://computationalcreativity.net/iccc26/papers/ICCC26_paper_39.pdf)）：用知识图维护长篇中的角色持久性，从已生成文本抽取图并用于生成期检索（本次未取得全文，只取到定位）。

---

## 三、总判断

**我们缺的不是"少给一点"，而是四件原语：激活、排序、预算、分层。**

| 原语     | 成熟做法                                                                       | 我们现状                                                  |
| :------- | :----------------------------------------------------------------------------- | :-------------------------------------------------------- |
| 激活     | 词→条目（NovelAI keys／ST World Info keys＋filter）；NWM 按章装配              | 只有"实体名／别名"一层；别名与 `key` 都不在载荷里         |
| 排序     | Aider 图排序按预算裁；ST Group Scoring 按命中键数；`edgeWeight/度数` 已在图里  | 只用于邻域 topK，**不参与 facts／beats／dialogues**       |
| 预算     | ST：预算耗尽即停，哪怕命中；Aider 默认 1k map tokens                           | 只有节点数上限 400；**载荷无上限**                        |
| 分层     | NarraWorld 四视图；ST Insertion Order／Position；Lost-in-the-middle 的位置效应 | 六个平铺桶，无 primary／related／incidental               |
| 因果截止 | NWM：`> n` 章一律隐藏；Atlas：状态不能知道未来事实                             | `asOf` 已切边＋事实章位（本轮刚补），但**无角色知情视角** |
| 验收     | NWM 固定读者答题／弃权；ConStory-Bench 一致性错误密度                          | 零测试、零断言                                            |

---

## 四、设计取向（提案·未开工）

### 1 查询面：切片保留，新增"卡"

`entity/chapter/path/search/stats` 是**图查询**，继续存在；写手要的是**上下文包**，另加卡口：

| 卡                             | 内容（分层）                                                                                                                                                                                                                                                                      |
| :----------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entity-card`（实体×章）       | **primary**：该实体 facts（带揭示标签）＋ `aliases`＋`openQuestions`＋`voice/limits/knowledge`；**related**：1 跳关系边＋对手实体摘要；**plot**：actors 命中该实体或文本命中其任一词的拍＋其台词；**rules**：只给与它绑定的公理（实体级硬约束已搬进实体档后＝就是它自己的 facts） |
| `chapter-card`（要写的那一章） | **primary**：本章 `synopsis`＋本章拍的骨架（`id`＋`title`，不带 `syn`）＋出场实体列表；**related**：出场实体的 facts（各 ≤N 条·按相关性排序）；**prev**：前一章梗概一行；**open**：待回收伏笔；**never**：未定保护区清单                                                          |
| `term-card`                    | 词 → 命中位置列表（实体／fact key／拍／台词／世界观节号）——只给**坐标不给正文**，让会话按坐标去取（just-in-time）                                                                                                                                                                 |

### 2 装配四则

1. **激活**：给每个实体建**词表**（`id`＋`aliases`＋fact `key`＋它出场章的拍 `title`），先做确定性词匹配，语义匹配后置（ST 文档的同一立场：要可复现就别上向量）。
2. **排序**：复用已有的 `edgeWeight/度数` 具体度，再加**章位接近度**与**命中键数**（ST Group Scoring 的同款信号）。
3. **预算**：每卡带 `budgetChars`（缺省 6 000 字符），按层与分数装配；**被挤掉的项目进 `omitted` 计数并写进 `notes`**——"没给"必须可见，否则会被读成"没有"。
4. **分层与顺序**：primary 在前、incidental 在后（把最该被读到的东西放到 U 形曲线的两端，见 Lost in the Middle）。

### 3 揭示标签（把 `asOf` 从"少给"升级成"会守规矩"）

每条事实带 `[已揭·章]`／`[未揭·章]`／`[未定·不许编]`／`[作者侧·不外露]`＋一行硬指令（不得点破未揭、不得自造未定）。NWM 的 `reveal order` 与 Atlas 的 `knows/authorOnly` 都是这一件事；我们已有 `visibility`＋`cites`，只差把它**渲染给模型看**。

### 4 参数纪律

`query` 下 `--entity`／`--chapter` 只能给一个，给了两个就报错并回一行正确写法；`--q` 只在 `search` 下有效；未知参数照旧静默。

### 5 数据前置（缺了上面都白做）

角色／道具／组织入图（第 1 章那 11 份）→ **静态关系边**（现在只有 `acts`）→ **角色状态与知情**（`knows/doesNotKnow`，Atlas／NWM 的形状）→ 旧事实补揭示坐标（71 条里只有 10 条带）。

### 6 验收（可证伪）

| 测         | 判据                                                                                                                    |
| :--------- | :---------------------------------------------------------------------------------------------------------------------- |
| 信噪比     | 每张卡里"命中种子词或种子实体"的条目占比 ≥ 60%（当前 `chapter 序章`＝3/41 ≈ 7%）                                        |
| 预算       | 卡 ≤ 预算字符；`omitted` 与 `notes` 必须报告被挤掉的条数与名字                                                          |
| 防剧透     | `asOf` 早于揭示坐标的事实在卡里出现＝0 次；未定条目一律带标                                                             |
| 一致性探针 | 自建 10 题（人设／机制／时序／知情各若干）：答对率、**对库里没有的东西是否弃权**、植入错误的密度（ConStory-Bench 口径） |
| 回归       | `graph` 单测：节点／边／拍／台词计数；`ci:arch` 加图结构断言（现在为零）                                                |

### 7 优先级

P0 参数纪律（1 行）· P1 预算＋`omitted` 记账（半天）· **P2 词表激活＋卡分层（收益最大）** · P3 揭示标签渲染 · P4 角色状态与静态关系边（数据模型·大） · P5 一致性探针基准。工作包拆分、依赖与待拍板项见 [storygraph-focus-plan.md](storygraph-focus-plan.md)（S 段）。

---

## 五、参考

- Lost in the Middle — https://arxiv.org/abs/2307.03172
- Context Rot（Chroma）— https://www.trychroma.com/research/context-rot
- NovelAI Lorebook — https://docs.novelai.net/en/text/lorebook/
- SillyTavern World Info — https://docs.sillytavern.app/usage/core-concepts/worldinfo/
- Aider Repository Map — https://aider.chat/docs/repomap.html
- Effective context engineering for AI agents（Anthropic）— https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
- Shared Worlds, Private Minds（NarraWorld）— https://arxiv.org/html/2609.32401
- Narrative World Model — https://arxiv.org/html/2607.05577
- Building an AI Story-Memory Engine — https://ryanpyles.com/writing/ai-story-memory-engine
- Remember Me（ICCC 2026）— https://computationalcreativity.net/iccc26/papers/ICCC26_paper_39.pdf
