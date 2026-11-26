# 调研：书籍侧项目自动建 DSH 工作区 ＋ 平台侧会话面板（新建／归档／选 agent 预设）

> 只调研，未动任何进程：8766 平台服务（PID 3432）与 3080 DSH 宿主（PID 10424）都在原样跑，没出码、没重载插件。
> 代码是现状的唯一来源；这份写的是「能不能做、走哪条路、改动面在哪、坑在哪」。

---

## 0. 一句话结论

两条都不需要新机制，DSH 侧现成的三面（`workspaces.create` / `sessions.create` / `workspaces.archiveSession`）＋ 一份现成的 agent 预设清单（`remote.agentPresets.list`）就够；缺的全在**平台这一侧的接线**：一条新协议、一处上报字段、面板上三枚钮。
需求一另有一个必须先定的口径：**谁去建**（页面即时建 / 插件宿主半补齐 / 手动补钮）——建书之后页面是整页重载的，页面自己发那一笔会被重载吃掉。

---

## 1. 现状实测（2026-11-29 取盘）

| 项                 | 读数                                                                                                                                                                                                                                                                                    | 复测法                             |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------- |
| 平台服务           | 8766 在跑（PID 3432·`dist/server.mjs --project D:/Work/Git/小说创作 --port 8766 --ui-dist dist`）                                                                                                                                                                                       | `netstat -ano \| grep :8766`       |
| DSH 宿主           | 3080 在跑（PID 10424·`node --import tsx/esm apps/cli/src/bin.ts web`）·插件 `dsh-novel-creator` = `link:D:/Work/Git/novel-platform/apps/plugin`                                                                                                                                         | `~/.dsh/profiles/web/package.json` |
| 宿主工作区         | `~/.dsh/storages/workspace.json`：6 个区（`novel-platform`／`deepseek-harness`／`小说创作`／`超能力风云录2`／`water-ring`／`novel-test`）                                                                                                                                               | 读该件 `global.workspaceIds`       |
| 平台里的区名单     | `可视化/数据/会话分区.json`：56 条会话／32 条已归档／`workspaces` 6 条带 `wsPath`                                                                                                                                                                                                       | 同上                               |
| 需求一的缺口       | 当前书《全球超能危机》`dir = D:/Work/Git/全球超能危机`（`平台登记.json` 的 `books[]`）**不在工作区名单里**（名单里有《超能力风云录2》那本·怎么上去的看不出来·现成的只有手动加这一条路）                                                                                                 | 两份件对一下                       |
| DSH 侧接口是否现成 | 已出码的 client 半里就有：`packages/api/workspace-controller/lib/client.js` 有 `async create(input)`／`archiveSession(sessionId, options)`；`packages/api/session-controller/lib/client.js` 的 create 带 `agentPreset`；`packages/api/remotes/lib/client.js` 有 `agentPresets` 命名空间 | grep 那三份 lib                    |

---

## 2. DSH 侧可用的三面（都已在跑的这份宿主里）

**插件浏览器半拿得到宿主面**：`apps/plugin/src/state.ts` 存的那份 `hostCtx()`，已经在用 `ctx.get('sessions')`／`ctx.get('workspaces')`／`ctx.get('conversation')`／`ctx.get('remote')`（[host.ts:35-53](../apps/plugin/src/host.ts)、[:170-189](../apps/plugin/src/host.ts)、[:371-389](../apps/plugin/src/host.ts)）。工作区快照读的就是 `ctx.get('workspaces').list.getSnapshot().items`——现场证据就是登记件里那 6 条带 `wsPath` 的区名单是插件报上来的。

| 要做什么                                 | 用哪个面                                                                                                  | 出处                                                                                                                                 |
| :--------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| 把一个已存在的目录登记成工作区           | `ctx.get('workspaces').create({ path })` → `WorkspaceView`                                                | `../../deepseek-harness/packages/api/workspace-controller/src/client/service.ts:55`（实现 :130）                                     |
| 同上（宿主侧直连）                       | `ctx.get('workspaceRegistry').create(path, title?)`                                                       | `../../deepseek-harness/packages/workspace/workspace/src/index.ts:238`（服务名 :195）                                                |
| 在某个工作区里建一条会话、带 agent 预设  | `ctx.get('sessions').create({ workspaceId, agentPreset })`                                                | `../../deepseek-harness/packages/api/session-controller/src/client/contract/sessions.ts:88`（实现 `client/sessions/manager.ts:508`） |
| 归档／取消归档一条会话                   | `ctx.get('workspaces').archiveSession(sid, { stopActivity })`／`unarchiveSession(sid)`                    | `client/service.ts:87`、`:92`；域侧 `packages/workspace/workspace/src/index.ts:365`、`:399`                                          |
| 读 agent 预设清单                        | `ctx.get('remote').agentPresets.list()` → `{presets:[{id,isDefault,name?,description?,broken?}]}`         | `../../deepseek-harness/packages/preset/agent-preset-registry/src/types.ts:6-25`                                                     |
| （可选）建完顺手把草稿塞进输入框／跳过去 | `ctx.get('uiWorkspace')`：`startSession(ws, {agentPreset, prompt})`／`openSession(sid)`／`archiveSession` | `../../deepseek-harness/packages/client/ui-workspace/src/client/navigation.ts:39-132`                                                |

要点：

- **建区是幂等的**：`resolveByPath` 先查、`createCanonical` 再按 path 去重（`packages/api/workspace-controller/src/commands.ts:48-52`、`packages/workspace/workspace/src/index.ts:510-513`）。重复点不会出两个区。
- **区必须指向一个已存在的目录**：`create()` 里 `stat(...).isDirectory()` 不过就抛错（`workspace/src/index.ts:239-241`）。建书链在写种子件时已 `mkdirSync(..., {recursive:true})`（[book/register.ts:257](../packages/server/src/features/book/register.ts)），顺序天然是「先有目录、再建区」。
- **会话挂区靠 `workspaceId`，不靠 cwd**：只带 `cwd` 的建法会落在「未分组」桶里；带 `workspaceId` 时宿主按区路径推 cwd 并 `attachSession`（`packages/api/session-controller/src/commands.ts:117`）。
- **预设只在会话「还没开过口」时可换**：`agent-preset/locked`＝会话已有对话就拒（`agent-preset-registry/src/index.ts:348-367`）。所以预设必须在**建的那一刻**给。
- **归档会被正在跑的活拦住**：不带 `stopActivity` 时抛 `workspace/session-active`（`workspace/src/index.ts:373-378`）。
- **先例就在本机**：`dsh-session-messaging` 这个宿主半插件正是 `ctx.get('workspaceRegistry')` ＋ 网关 `session/create({workspaceId, agentPreset})`（`../../dsh-session-messaging/src/index.ts:95`、`src/tools.ts:505-518`）。这条路不是新路子。
- 权限不是障碍：浏览器那条连接是 owner principal（`packages/client/connection/src/rpc-host.ts:71-94`），`remoteAccess` 不会挡工作区／会话的写。

---

## 3. 需求一：建书 → 自动建对应工作区

### 3.1 现在这条链长什么样

建书＝顶栏书胶囊的「新建作品」卡片 → `POST /api/book`（[features/book/register.ts:203-311](../packages/server/src/features/book/register.ts)）：种首章五件＋世界观＋`AGENTS.md`＋偏好与资产脚手架 → 复制对标书 → 写 `平台登记.json`（`books[]` 追加、`cur` 指过去）→ 句柄 `openBook` ＋ 监听重挂。`dir` 是**父目录**，书目录＝`<父>/<书名>`；项目外的绝对路径也放行（§6 第 10 条）。
页面收尾是 **整页重载**：[bookSwitch.ts:65-72](../packages/ui/src/shell/bookSwitch.ts) `createdBook()` → `location.assign('/desk?nb=…')`。

绝对路径页面自己算得出：`GET /api/project` 的 `root` 就是 `handle.rootAbs`（[project/register.ts:16](../packages/server/src/features/project/register.ts)）＋ 书行的 `dir`（项目外时 `dir` 本身就是绝对路径）。**不加字段也能拼**；要更稳就在书行上带一个 `dirAbs`（契约加法·带默认值·不升版）。

### 3.2 三条触发路（各自的代价）

| 路               | 怎么触发                                                                                                                                             | 好处                                                               | 代价                                                                                                     |
| :--------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| **A 页面即时**   | 重载握手完（页面发 `flow:ready`、插件回 `flow:hello` 之后）页面发 `flow:ws:ensure {path}` → 插件 `workspaces.create` → 回 `flow:ws:done {ok,reason}` | 当场看得见成没成；只动这一本；与现有 `flow:sessions:sync` 一个形状 | 页面单独开（不嵌在会话标签里）时没有插件桥，那一笔发不出去；插件旧版不回话要超时说原因（现成套路：8 秒） |
| **B 宿主半补齐** | 插件宿主半（node）本来就在探 8766；顺手 `GET /api/books` 并 `workspaceRegistry.create(dir)`                                                          | 与标签开没开无关，能补历史欠账（含《全球超能危机》这一本）         | 会给每本书都建区（含 §6 第 9 条那两本测试书）；留痕与「谁建的区」要说得清；宿主半改动要重载插件才生效    |
| **D 面板手动补** | 会话面板／书库菜单里一枚「给这本书建工作区」                                                                                                         | 完全由人决定，最省争议                                             | 不会「自动」——需求一句是「自动创建」                                                                     |

**建议：A 为主 ＋ D 作补（历史欠账与单独开页时的那一口）**；B 若要，只补**当前书**、不遍历全部书。

### 3.3 坑（都要在派单文里写死）

1. **路径口径**：DSH 存的是 canonical 反斜杠形（`realpathNormalize` 会解软链、并可能改盘符大小写），平台登记里存的是正斜杠形（[planBookCreate.ts:264-269](../packages/runtime/src/domain/books/planBookCreate.ts) 明写「一律归成正斜杠」）。比对与「这本书有没有区」必须走同一把尺——[railGroups.ts:28-30](../packages/ui/src/shell/railGroups.ts) 的 `normRoot()` 是现成的（反斜杠→正斜杠＋去尾斜杠），但**它不处理软链与大小写**：认「有没有」按归一路径比，认「区 id」一律以插件回报的那份为准，别自己拼。
2. **区名**：`create` 不给 title 就取目录名（`defaultWorkspaceTitle`）＝书名 slug（可能与书名不完全一致，如带 `-` 与截断）。要不要显式传书名＝一个口径（建议传书名，中文区名更好认）。
3. **删书要不要摘区**：`workspaces.delete(id)` 只摘登记、不动目录与会话（`client/service.ts:73`）。平台删书是把整本目录归档进 `tmp/备份/删除/`（可撤销）。摘了之后人把目录放回来，区就没了；不摘则 DSH 侧显示 `missing-dir`。**见 §6 拍板点 4**。
4. **改名／被移出后旧 `ws`**：已拍口径是「下一次上报自然摘掉」（§6 第 11 条），这一条不用重开。
5. **建区失败要说人话**：目录不在／没权限／宿主不在这台机上——`WorkspaceCreateError` 带 `rpcError.code`，面板那行照旧「没建上：<原因>」，禁静默。

---

## 4. 需求二：面板上对绑定好的工作区新建／归档会话＋选 agent 预设

### 4.1 面板现在有什么

[railSettings.ts:186-330](../packages/ui/src/shell/railSettings.ts)：面板顶部两枚钮（「获取工作区」`scope:'wsOnly'`、「刷新工作区会话」`scope:'ws'`）＋工作区选择器（选中即自动拉那一区）＋选中那区的未归档会话列表（点一行＝绑·[bind() :343-362](../packages/ui/src/shell/railSettings.ts)）。分组纯读数在 [railGroups.ts](../packages/ui/src/shell/railGroups.ts)。
上报链：页面 `flow:sessions:sync {scope, ws}`（[embed.ts:81](../packages/ui/src/shell/embed.ts)）→ 插件 `reportSessions`（[writes.ts:228-295](../apps/plugin/src/writes.ts)）→ `apiCall('POST /api/sessions', …)`（[bridge.ts:40](../apps/plugin/src/bridge.ts) 经嵌页代发·**锁由页面现取**：[embedProxy.ts:186-201](../packages/ui/src/shell/embedProxy.ts)）→ 回 `flow:sessions` ＋ `flow:sessions:done`。
另一处同族界面：被 `hideFromNav` 藏的会话屏 [sessionsPanel.ts](../packages/ui/src/sessions/sessionsPanel.ts)（绑／归拢批注）——同一批动作要不要在这屏也有一份，是一个口径。

### 4.2 要加的四段（改动面）

1. **协议两条新 kinds**（页面→插件、插件→页面各一回）：
    - `flow:sess:create {ws, agentPreset, title?, text?}` → 插件 `ctx.get('workspaces').list.getSnapshot().items` 按区名／`wsPath` 找到 `workspaceId` → `ctx.get('sessions').create({workspaceId, agentPreset})` → 立刻 `POST /api/sessions`（只报这一条·见坑 a）→ 回 `flow:sess:created {sid, title, ws, agentPreset, ok, reason}`。
    - `flow:sess:archive {sid, stop?}` → 插件 `ctx.get('workspaces').archiveSession(sid, {stopActivity: stop})` → 再报一遍该区清单 → 回 `flow:sess:archived {sid, ok, reason}`。
      认不得的键照旧当场报错，不静默（[protocol.ts:106](../apps/plugin/src/protocol.ts) 那张表加两行、[flowView.ts:79-182](../apps/plugin/src/flowView.ts) 加两个分支、[embed.ts:149-230](../packages/ui/src/shell/embed.ts) 收两路）。
2. **预设清单进登记件**：上报体里多带一份 `presets`（`{id,name,description,isDefault,broken}`），落 `会话分区.json`，`sessions` 切片带出来，面板的下拉读它——与 `workspaces` 名单同一条链，**页面不自己读宿主**（判 3）。契约：[sessionsFile.ts:29-44](../packages/contracts/src/sessionsFile.ts) 加一档 + `planSessionReport.workspaceList()` 旁边加一份 presets 归一（截长·上限·没带就留旧值），`npm run schemas` 跟着重生成。
3. **面板三枚钮**：「＋ 新会话」（旁边一枚预设下拉：清单里 `broken` 的置灰带原因、`isDefault` 标「默认」）；会话行上一枚「归档」；已归档那一片（`slice.rows` 里 `archived:true`）上一枚「取消归档」。样式走现成的 `.ar-set-*`（上一批的口径是**不新增样式件**）。
4. **闸门与回显**：没嵌（没插件桥）／没选区 → 钮置灰＋hint 写明原因（与「交给 AI」那两道闸门同一口径·§3 `43cd4e7`）；等的时候转；成／败与原因都落 `POST /api/delivlog` 一行（`kind` 带 `page-` 前缀），与投递同一份诊断件。

### 4.3 坑（这几条会决定做得对不对）

- **a. 新建的会话是「空白」，插件现在不上报它。** [host.ts:307-315](../apps/plugin/src/host.ts) 过滤了 `row.blank`，而 `planSessionBind` 对不在登记件里的 sid 明确拒（[planSessionBind.ts:47-54](../packages/runtime/src/domain/sessions/planSessionBind.ts)）——**建完当场就绑不上**。要么建完立刻单独报这一条（新增一种 scope），要么放宽过滤带上空白会话（行上加 `blank` 标记，界面写「还没发过消息」）。建议前者＋行上带 `blank`。
- **b. 建完不要跳。** `uiWorkspace.startSession/openSession` 会换主视图——人正看着的平台标签会被顶掉。后台建用 `sessions.create`（不导航）。要「跳过去」就给一枚显性的「去这条会话」钮，见 §6 拍板点 2。
- **c. 归档正在跑的会话会被拒**（`workspace/session-active`）。界面按平台现成的二次确认口径（第一下变「确认停掉并归档?」·第二下带 `stopActivity`·同 [bookPop.ts:81-94](../packages/ui/src/shell/bookPop.ts) 那套路）。
- **d. 归档的正是平台绑定那条**：要顺手解绑（`POST /api/sessions/bind` 空 sid），否则「交给」指到一条已归档会话上，发出去只会得到「点名的会话不在宿主目录里」。
- **e. 预设改不了第二次**：会话一旦开过口就 `agent-preset/locked`。所以「选预设」只在新建那一下有效；界面上别说成「随时可换」。
- **f. 预设清单可能为空或带 `broken`**：清单空＝下拉只留「宿主默认」；`broken` 那几条置灰并把 `broken` 那句原样摆上（那是宿主给的原因，不猜）。
- **g. 版本错配要认**：插件改了要重载宿主才生效（§3 已记过：页面刷新看不到变化不代表没改对）。页面侧要有兜底话术——插件 8 秒没回这一笔就写明「插件是旧版或没重载」（现成先例：刷新会话清单那一钮）。
- **h. 并发**：新建／归档都改 `会话分区.json`，锁＝这份件的现值指纹（判 2）。插件那几笔经页面代发、页面现取 `rev`；两处同时点要走 `conflictBar` 那套 409 处理。

---

## 5. 端到端串起来（两条需求合起来的样子）

建书 → 书目录落盘 → 插件建同名工作区（幂等）→ 下一次上报把区名单带进登记件 → 面板默认选中「当前书那一本的工作区」（按 `dir` ↔ `wsPath` 归一比对）→ 选预设 → 「＋ 新会话」→ 插件建会话并回报 → 页面自动绑上 → 「交给 AI」照旧点名投递。
这条链上每一环都有现成的失败话术，没有一环需要新机制。

---

## 6. 待裁决（四处·都不卡住前面的准备）

1. **谁去建工作区**：A 页面即时（重载握手后发那一笔）／B 插件宿主半轮询补齐／C A＋面板手动「补建」钮／D 只手动。**建议 C**（即时＋补欠账），B 若做只补当前书。
2. **新建会话之后**：A 只建不跳（后台建、平台里绑上）／B 建完即跳到那条会话（平台标签被顶掉）／C 不跳、给一枚「去这条会话」／D 建完直接把草稿文本塞进去等人发。**建议 A＋C**（D 要另开草稿注入这一路，现成面是 `uiWorkspace.startSession` 的 `prompt`，但它带导航）。
3. **归档撞上正在跑的会话**：A 拒、让人先去 DSH 停／B 自动带 `stopActivity` 停掉再归档／C 二次确认后停。**建议 C**（与删书那两下同形）。
4. **删书要不要顺手摘掉这本书的 DSH 工作区登记**：A 不动（DSH 侧显 `missing-dir`）／B 顺手摘／C 二次确认后摘。**建议 A**（平台删书是归档可撤销，摘登记会把可撤销性打掉一半）。

另两处我按现成先例落、不再单独问：预设清单走上报进登记件（与 `workspaces` 同一条链）；新建的空白会话单独报一条。〔待裁决〕

---

## 7. 工作量与切法（按 §1 硬约束的口径估）

| 段                      | 面                                                                                   | 量级                                  |
| :---------------------- | :----------------------------------------------------------------------------------- | :------------------------------------ |
| 1 需求一·A＋C           | 协议 1 条＋插件 1 个分支＋面板 1 枚补建钮＋书行 `dirAbs`（契约加法）                 | 半天                                  |
| 2 需求二·预设清单       | 契约（上报体＋切片＋`schemas/` 重生成）＋插件 `remote.agentPresets.list()`＋面板下拉 | 半天                                  |
| 3 需求二·新建会话       | 协议＋插件 `sessions.create`＋空白会话回报＋面板钮＋自动绑                           | 1 天                                  |
| 4 需求二·归档／取消归档 | 协议＋插件 `archiveSession`＋二次确认＋解绑联动                                      | 半天                                  |
| 合计                    | —                                                                                    | **约 2.5—3 天**（不含负责人真机验收） |

切法建议按 1→2→3→4 串行（1 与 2 不同文件、可并行；3 依赖 2 的下拉与 1 的「当前书那一区」）。

## 8. 生效条件（这次没做、也不该现在做）

- 平台侧改动要出码＋换 8766 进程；插件侧两份产物在 `apps/plugin/{client,index}.js`，**要重载 DSH 宿主里的插件**才生效（页面刷新不算）。
- 本轮按负责人要求没碰这两个进程；派单开工前要先约一个可换进程的窗口。
- 另注：`netstat` 里还挂着一条别的会话留下的脚本（`npm run build` → `taskkill 8766` → 重起），开工前先确认没有第二个会话在同时换进程。
