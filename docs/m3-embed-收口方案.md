# M3 · `shell/embed` 收口方案

> 本文只写**现状与做法**，不写变更理由（那归 git）。
> 对象：`packages/ui/src/shell/embed.ts`（315 行）+ `shell/embedProxy.ts`（206 行），合计 521 行。
> 与插件那一侧（`apps/plugin/src/`，1752 行）的接口不变——两侧消息名的对账脚本见 `tmp/m3/protocol-align.mts`。

## 1 现状

`embed.ts` 一个文件里塞了五件事：

| #   | 职责                                                                                           | 大致行数 | 判据里怎么用                                                              |
| :-- | :--------------------------------------------------------------------------------------------- | -------: | :------------------------------------------------------------------------ |
| 1   | **协议常量与形状**：`pageSrc`／`pluginSrc`、`EmbedTarget`、`FlowAskItem`、`FlowEvent` 联合类型 |      ~55 | 两侧共用的「契约」，插件那一侧有一份镜像（`apps/plugin/src/protocol.ts`） |
| 2   | **URL 认源**：`?embed=1` + `?parent=` + `window.parent !== window`                             |      ~12 | 判据①（iframe 握手的前提）                                                |
| 3   | **收信路由**：`onMessage` 按 `type` 分派 12 种 `flow:*`，含源校验                              |     ~120 | 判据①②④                                                                   |
| 4   | **发信出口**：`ready`／`announce`／`ask`／`sessync`，含补发梯子                                |      ~40 | 判据②                                                                     |
| 5   | **深链映射**：`locateTarget()` 把插件给的 `target`／`beatId`／`paraId` 折成 `EmbedTarget`      |      ~22 | 判据④（`flow:locate`）                                                    |

`embedProxy.ts` 是第六件事：**代发白名单**（6 个键）+ 每个键的入参逐字段校验 + 现取锁。它已经与协议层分开，但两件共用同一批「从 `unknown` 里取字符串」的工具函数，各写了一份。

## 2 问题

1. **协议常量散在 `embed.ts` 里**，插件侧的镜像在 `apps/plugin/src/protocol.ts`，两边靠人眼对。这一轮我加了 `tmp/m3/protocol-align.mts` 做对账（18 个消息名一一对上），但它是临时脚本，不进仓。
2. **`onMessage` 是一个 120 行的 `if` 链**，每条分支各自 `textOf` 取字段。加一种消息就要改这一处，且分支的字段名没有类型约束（`body['askId']` 这类下标访问）。
3. **两个文件各有一份取值工具**（`textOf` vs `asText`/`asTextOr`），语义还不一样：一个「取不到给空串」，一个「取不到就抛」。同一个字段两边各判一次时容易判出不同结果。

## 3 做法

拆成三件，职责按「谁认识谁」划：

| 新文件                    | 收什么                                                                                                                                                 | 行数估计 |
| :------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------- | -------: |
| `shell/embed/protocol.ts` | 协议常量、`EmbedTarget`/`FlowAskItem`/`FlowEvent` 形状、`flow:*` 消息名清单、**双向解析器**（`parseFromPlugin(raw)` / `buildToPlugin(kind, payload)`） |     ~140 |
| `shell/embed/channel.ts`  | 认源（URL 与 `window.parent`）、收信循环、发信出口、补发梯子                                                                                           |     ~110 |
| `shell/embed/proxy.ts`    | 现在的 `embedProxy.ts` 原样搬，改用 `protocol.ts` 的取值工具                                                                                           |     ~190 |

`shell/embed.ts` 保留为一个 30 行的装配件：`createEmbed()` 把三者接起来，导出面（`Embed` 接口）一字不变——`ui.ts`／`aiRail.ts`／`railRouter.ts` 的 import 都不用改。

### 3.1 `protocol.ts` 的解析器形状

现在：

```ts
if (type === 'flow:ask:sent' || type === 'flow:ask:fail') {
    deps.onFlow({
        type: type === 'flow:ask:sent' ? 'ask:sent' : 'ask:fail',
        askId: textOf(body['askId']),
        sid: textOf(body['sid']),
        reason: type === 'flow:ask:fail' ? textOf(body['reason']) : '',
    });
    return;
}
```

收口后：

```ts
// protocol.ts
export function parseFromPlugin(raw: unknown): FromPlugin | null {
    // 逐 kind 一个 case，字段取不到＝null（整条丢），不在这里做业务
}

// channel.ts
const event = parseFromPlugin(body);
if (event === null) return;
deps.onFlow(event);   // FromPlugin 与 FlowEvent 同构
```

好处：**字段名与类型在一处**，加一种消息只改 `protocol.ts`；`channel.ts` 不再认识任何 `flow:*` 字符串。

### 3.2 协议对账做成闸门

把 `tmp/m3/protocol-align.mts` 的逻辑收进 `scripts/ci-arch-embed.mts`，由 `ci:arch` 调：

- 从 `packages/ui/src/shell/embed/protocol.ts` 抠出消息名清单（一个 `const flowKinds = [...] as const`）；
- 从 `apps/plugin/src/protocol.ts` 抠出插件侧认得的清单；
- 两边做集合比对，缺一个就 **error**。

这条闸门解决的问题是：插件与页面是两个独立的产物，改一边忘了另一边，只有真机嵌进去点一下才会发现（而且是静默失败——消息被 `parseFlowMessage` 丢掉，不报错）。

## 4 判据

| 项         | 怎么验                                                                                                                                    |
| :--------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| 行为不变   | 33 屏基线差 ≤1%；隔离实例跑 `verify-m3`（握手）／`verify-flow-api`（代发）／`verify-flip`（浮层）／`verify-dismiss`（点外收）四条脚本全过 |
| 协议对账   | 新增闸门在现有代码上 0 误报；故意删插件侧一个消息名 → 报 error                                                                            |
| 导出面不变 | `ui.ts`／`aiRail.ts`／`aiRailAsk.ts`／`runtime/router.ts` 的 import 一行不改                                                              |
| 行数       | `embed.ts` ≤40 行；`embed/` 三个文件各 ≤200 行                                                                                            |

## 5 不做

- **不改协议本身**：消息名、字段名、字段类型一概不动。这一轮只搬位置与收紧类型。
- **不给插件侧加类型依赖**：插件不 import 平台的 `@contracts`（它要能独立装进 DSH），两侧仍是两份镜像 + 一道对账闸门。
- **不动 `flow:api` 的白名单**：6 个键与逐字段校验原样保留。

## 6 顺序

1. 先抽 `protocol.ts`（纯搬运 + 类型收紧），跑一遍四条隔离实例脚本 → 行为应无变化。
2. 再抽 `channel.ts`，`embed.ts` 缩成装配件。
3. `embedProxy.ts` → `embed/proxy.ts`，改为共用取值工具。
4. 加 `ci-arch-embed.mts` 闸门，与 `ci:arch` 接上。

任一步出问题都能单独回退（四步各自一个提交）。
