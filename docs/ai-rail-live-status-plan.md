# AI 会话窗口：接收方现场状态（B 案）

> 模块：右栏 AI 会话窗（`packages/ui/src/shell/aiRail*`）＋ 会话侧插件投递链（`apps/plugin/src/delivery.ts`）。
> 状态：已落 `b36493f`（含上一笔对话流接回本机的修复）·待负责人真机验收。假父页探针 `tmp/live-status-check.mjs` 十项断言过（截图 `tmp/live-status-during.png`·指示行亮着的当拍）。

## 1. 要解决的问题

从平台「交给 AI」发一笔之后，到它回话之前，对话栏只有「已送到」一句话——接收方是已经在跑、正在想、正在调工具还是在写回话，平台侧完全看不见。

现状链路与缺口：

- 页面 `flow:ask` → 插件 `deliverAsk` → 宿主收下单 → 插件 `watchReplies` 盯那条会话的事件窗口。
- `watchReplies` 的 `scan()` 只认两种事件：`assistant/message`（完整回件）与 `turn/end`（这一轮结束）。其余过程事件全被丢弃。

## 2. 事件源（宿主事件窗口·已实测存在）

插件 `retainSession` 拿到的 `binding.eventSource` 就是宿主对话界面消费的同一份窗口（`MutableSessionEventSource`），含持久事件与客户端瞬态流式行（`assistant/live-chunk`）。本功能用到的词表与载荷（宿主仓 `packages/core/session/src/types.ts` `SessionEventMap`）：

| 事件                   | 载荷                                                                           | 折成平台侧的什么                                             |
| ---------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `turn/start`           | `{turn}`                                                                       | 它开始处理了                                                 |
| `step/start`           | `{turn, step}`                                                                 | 它在想（第 N 步）                                            |
| `tool/call`            | `{turn, step, callId, name, arguments}`                                        | 它在调用「X」                                                |
| `assistant/live-chunk` | `{attemptId, turn, step, chunk}`·`chunk.type` 有 `text-delta` 等               | 它正在写回话（该 attempt 第一笔 `text-delta` 触发·一次为限） |
| `turn/end`             | `{turn, reason}`·`reason.kind`＝completed／aborted／blocked／error／max-tokens | 这一轮收尾·没出文本时把原因说出来                            |

## 3. 协议（插件 → 页面·`src:'dsh-novel-creator'`）

新增一条、扩一条：

- `flow:live`＝`{sid, state, turn, step, name}`·`state` ∈ `start`／`thinking`／`tool`／`writing`／`idle`（`idle`＝清掉指示）。插件按 sid 记最近一份（`liveLast`），页面重连（`flow:ready`）时与回件一起补投——盯梢活在插件侧，跨页面刷新不丢。
- `flow:reply:end` 扩带 `reason`（`reason.kind`）与 `why`（error 时的消息）·老页面不认这两个字段也不出错。
- 盯梢收摊（90 秒闲置／一刻钟到点／会话没开起来）时补发一次 `flow:live idle`，页面不留挂死的指示。
- 插件版本跳 `v3.2`（`flow:live` 从这一版起）；页面按 `bridgeVer()` 已有判据，旧插件不报新事件、页面停在现有四态，不出错。

## 4. 页面显示

- 对话流末尾挂一条**流级指示行**（`.ch-live`）：不挂在某一口气泡上——一轮里回件可能先落、后面还在调工具，挂气泡上会把归属做拧。按 sid 一条，瞬态、不进本机存（`chatStore` 不动）。
- 文案（全部创作侧的话）：`它开始处理了…`／`它在想（第N步）…`／`它在调用「<工具名>」…`／`它在写回话…`。工具名带一张常见映射表（执行命令／读文件／搜内容／找文件／改文件／搜网页／查代码结构／看界面／列计划…），认不出的显原名。
- `turn/end` 没出文本时，「说不清」那行按 `reason.kind` 说人话：被取消／在等批准／它出了错（带消息）／输出到上限／这一轮没出文本。
- 样式进新件 `packages/ui/src/styles/chatLive.css`（拼接表末位追加·逐字节移植件不动一个字节）：小字＋呼吸点动画，`prefers-reduced-motion` 下停动画。

## 5. 改动清单

| 处   | 件                                                         | 内容                                                                                                                                   |
| ---- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 插件 | `apps/plugin/src/delivery.ts`                              | `scan()` 扩四类事件→`setLive`／`clearLive`；`liveLast` 表；`replayReplies` 连 live 一起补投；`release()` 补 idle；`turn/end` 带 reason |
| 插件 | `apps/plugin/src/protocol.ts`                              | `pluginVer` → `v3.2`                                                                                                                   |
| 页面 | `packages/ui/src/shell/embed.ts`                           | 收 `flow:live`；`FlowEvent` 加 `live`、`replyEnd` 扩 `reason`/`why`                                                                    |
| 页面 | `packages/ui/src/shell/aiRailChat.ts`                      | `liveBySid` 表＋`setLive`／`clearLive`；`.ch-live` 指示行；`noteTurnEnd` 按 kind 出文案                                                |
| 页面 | `packages/ui/src/shell/aiRailAsk.ts`                       | `onFlow` 接 `live` 与扩后的 `replyEnd`                                                                                                 |
| 样式 | `packages/ui/src/styles/chatLive.css`＋`scripts/build.mts` | 新件＋拼接表末位                                                                                                                       |

## 6. 边界与已知限制

- **归属歧义**：事件窗口按会话不按 askId。绑定会话同时在 DSH 界面上被手动发消息时，现场状态会把那一轮也算到平台这一笔头上（现有回件归属本来就是「按投递顺序落」·这一条随 B 拉长窗口）。彻底干净要在宿主契约上带关联号——超出本期。
- 指示行只到 `turn/end`／盯梢收摊为止；回件落栏不清指示（一轮里回件之后可能还有步骤）。
- 刷新中途：接回来的那一笔若还在等（`noack`），插件补投 live 后指示行照常挂上。

## 7. 验证口径

- 静态闸门：`npm run ci` 退出码 0；`node --check apps/plugin/index.js apps/plugin/client.js`。
- 探针（负责人本次指令授权·结果只作开发自查不作「已修好」结论）：假父页按序推 `flow:live` 五态与带 reason 的 `flow:reply:end`，核对指示行文案、清掉时机、刷新后补投；无头截图呈负责人眼验。
- 真机验收（负责人）：发一笔 → 看指示行随它的实际动作变化 → 它回话后指示行到 `turn/end` 消失 → 中途刷新指示还在。
