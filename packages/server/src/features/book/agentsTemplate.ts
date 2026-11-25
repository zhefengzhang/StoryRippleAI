/** 建书落的书级记忆锚点（`AGENTS.md`）＝创作平台内部维护的模板（负责人 2026-11-25 定：模板归平台仓管，不进数据仓；
 *  改模板＝改代码，之后建的每本书自动带上新版）。
 *  使用时机：`features/book/register.ts` 的 `writeBook` 落完种子件后调 `writeBookAgentsMd`，
 *        把模板复制成 `<书目录>/AGENTS.md`（书目录里已有就不覆盖·只补缺）。
 *  口径：`{书名}` 占位换成这本书的书名；正文以负责人 2026-11-25 的瘦身版为底，§1 按新口径更新
 *        （世界观＝书目录下的 `世界观.json`、伏笔账＝逐章 JSON、补书目／流程模板件／资产库三行）。
 *  限制：写法走 `atomicWriteLf`＋markdown 原文（不是 `renderJson`——那是 JSON 的尺）；
 *        这一件不进 `planBookCreate` 的 seeds（那族只落 JSON·且那件已近行数软上限）。 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { atomicWriteLf } from '@runtime';
import type { ServerContext } from '@server/context';

/** 模板里的书名占位（建书时换成真书名）。 */
const titleToken = '{书名}';

/** 模板正文（一份·平台内维护）。 */
const agentsTemplate = `# AGENTS.md · {书名}AI记忆锚点

> 用途：AI每次新会话启动时先读本文件。

---
## 本书定位

> 一切写作决策的前提。**读者为设定而来**——落笔前确认本场景承载的类型卖点与设定层表现要求。

- **题材与体量**：待定
- **章节终稿篇幅（仅终审阶段执行）**：每章下限 待定 字（不设上限）。篇幅由内容饱满与逻辑合理决定·写完即收笔。
- **交付门槛**：整章的审查与验收归负责人判通过才算通过，AI 代理不审查、不评分。
- **核心创作理念**：待定
- **题材类型**：待定。

---

## §0.1 协同边界

- **设计归属**：剧情方向、逐章脉络、骨架候选、剧情所需元素、台本与台词、章内逐拍规格归剧情总监设计；写作任务指令与写作会话由负责人本人发起。负责人只做三件事：判方向与骨架的接受与选型（每章一次）、给关键信息的偏好选择、审查与验收。剧情总监在这一处把会改变"这个世界怎么运转"的新机制与设定口径一并提出，问完就不再逐条打断设计；元素与台本不逐条请判。落笔与改稿仍归作家会话。
- **剧情总监侧的先做后报授权**：剧情方向、逐章脉络、骨架与章内逐拍设计、复刻单元的角色与器物换壳、新机制与设定口径的落库、账面断链的填平——剧情总监先按自己对对标原著的理解设计并落档，再在交付报告里一次呈明，不等逐处核对与确认；负责人保留验收与推翻权。
- **会话的「非改不可即改」授权**：凡判定为不改就会造成事实性断裂的硬伤，直接改掉，再在交付报告里呈明，不先停下来问。判据：不改会不会产生一个事实错误——会＝即改；只是强弱、厚薄、口味、场面大小＝不即改（在先做后报的清单里呈明、由负责人判）。本条管已立事实之间的冲突，不新造设定口径。
- **不擅自修改 skill**

判据（交付前逐条自问，答不上来即未完成）：

| 判据 | 不合格的形态 |
|:--|:--|
| 这一章值得读者花钱吗| 说不出哪里值得 |
| 是在创作还是在填字 | 把剧情件梗概复述成机器报文 |
| 有没有逻辑或账目漏洞？读者会读完还是跳过 | 靠战术思维写，写不出读者停留 |
| P2 精雕（不是可选项）：改它能不能让文章更好 | 说不出为什么更好即白做 |

---

## §0.2 结果呈现约定

- **只报结果与异常**（强制）：给负责人的汇报只写三样——① **结果**（做了什么／交付物是什么）② **异常**（发现的问题·冲突·与预期不符·查出的风险）③ **需要他决策的问题**。不报写作依据、不报"逐项均无异常"的检查报告、不复述规范与流程；检查报告只在**查出异常时**呈现（异常＋位置＋建议）。
- 不擅自 commit 改动

## §1 项目文件地图

> 路径分两处：不带说明的都在**这本书的目录**里；标了「项目根」的在全书共用的项目根里（本库＝项目根·书目录可在本库之外）。

| 简称 | 实体 |
|:--|:--|
| 偏好档 | \`章节创作偏好.json\`（项目根·全书共用一份） |
| 世界观 | \`世界观.json\`世界观设定|
| 伏笔账 | \`章节创作/第N章伏笔.json\`一章一份·建书与建章时种； |
| 书目（多书） | \`可视化/数据/书目.json\`（项目根·一本书一个目录） |
| 流程模板件 | \`可视化/流程模板.json\`（项目根·建书与建章的九步与落档八件事的来源） |
| 资产库 | \`资产库/<库>/<区>/<实体本名>.json\`（项目根·五库三区·一物一档·v2 事实档形状·通用模板在 \`资产库/角色库/候选/资产模板.json\`·只有 \`已入文/\` 进故事图谱） |
| 章节相关文件 | \`章节创作/第N章{骨架|剧情|正文|流程|状态|伏笔|批注}.json\` |
| 剧情件 | \`章节创作/第N章剧情.json\`（逐拍规格·台本·本章要点 \`brief\`） |
| 正文件 | \`章节创作/第N章正文.json\`（正文文字本体·段落 \`pid\`） |
| 状态件 | \`章节创作/第N章状态.json\`（断点令牌 \`·未闭合·审查与验收·告警） |

## §2 能力层

### 创作流程 skill

| 别名 | skill |
|:--|:--|
| 小说创作流程 | \`.agents/skills/novel-writing/SKILL.md\`（项目根） |

#### 剧情设计 skill

| 别名 | skill |
|:--|:--|
| 剧情设计方法 | \`.agents/skills/plot-design-method/SKILL.md\`（项目根） |

#### 章节写作 skill

| 别名 | skill |
| 小说创作与全链路审计（执笔） | \`.agents/skills/novel-writing-techniques/SKILL.md\`（项目根） |
| 去AI痕迹与原生文风对齐（执笔） | \`.agents/skills/novel-natural-prose-polish/SKILL.md\`（项目根） |

### 工具层
| 工具 | 说明 |
|:---|:---|
| exa 语义检索 | 找原文片段与写法的首选引擎（\`advanced_search engine=exa\`） |
| web_search | 内置引擎入口：确认有没有／是什么、找书名与站点、按时间窗检索（\`advanced_search\` 带 \`timeRange\`） |
---
`;

/** 按书名取这一本的锚点正文（占位换名）。 */
export function agentsTemplateOf(title: string): string {
    return agentsTemplate.split(titleToken).join(title);
}

/** 落 `<书目录>/AGENTS.md`：建书那一笔在种子件之后调；已有就不覆盖（旧书的锚点是 AI 写过的）。 */
export async function writeBookAgentsMd(ctx: ServerContext, bookDir: string, title: string): Promise<void> {
    const targetAbs = ctx.handle.absOfBook(`${bookDir}/AGENTS.md`);
    if (existsSync(targetAbs)) {
        ctx.logger.info('这本书已有 AGENTS.md，建书不覆盖', { path: ctx.handle.relOf(targetAbs) });
        return;
    }
    mkdirSync(path.dirname(targetAbs), { recursive: true });
    await atomicWriteLf(targetAbs, agentsTemplateOf(title));
}
