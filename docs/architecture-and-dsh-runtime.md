# 平台架构与 DSH 客户端插件运行环境（现状说明）

> 这份写「现在是什么」：进程拓扑、代码分层与依赖方向、契约与数据、出码与发布、服务端运行环境、插件要适配的 DSH 宿主环境。
> 单一事实仍在别处：待做与裁定＝`任务计划.md`；派单口径＝`派单手册.md`；流程真源＝`templates/流程模板.json`；端点与切片形状＝`packages/contracts/src/`。
> 数字取盘口径写在括号里，复测方法同括号。日期：2026-12。

---

## 1. 一页拓扑

```
DSH 宿主（Node ≥ 22·profile＝~/.dsh/profiles/web）
 ├─ 宿主半  apps/plugin/index.js（ESM·node22）        ← 随 dsh 启动：探 8766 → 没人才拉起服务；退出收子进程
 ├─ 浏览器半 apps/plugin/client.js（IIFE·classic script）← 会话区标签「小说创作平台」（conversation.view）
 │        └─ <iframe> 嵌平台页面 http://127.0.0.1:8766/?embed=1&parent=<父源>
 │
 └─ 平台服务  dist/server.mjs（单文件 ESM·除 node:* 外无依赖·默认 127.0.0.1:8766）
          ├─ 页面 dist/index.html + dist/app/{ui.js,ui.css} + dist/vendor/contracts.js
          ├─ 数据件读写（书目录 + 数据家）
          └─ 事件留痕 <数据家>/tmp/事件/*.jsonl

数据与住处（发布态）
  数据家  ~/.dsh/novel-platform/     平台登记.json ＋ tmp/{平台数据,事件,备份} ＋ 两份日志
  书目录  任意绝对路径（登记里按 `books[].dir` 指）  章节创作/ 资产库/ 可视化/ 世界观.json 创作产物契约.md AGENTS.md tools/
  插件安装目录 node_modules/... 只放代码与 `platform/`（出码物）＋`templates/`——升级会抹，数据不放这里
开发态
  登记件在平台仓根（`平台登记.json`·不进版本库）；插件用 link 挂进 profile：
    "dsh-novel-creator": "link:D:/Work/Git/novel-platform/apps/plugin"
```

---

## 2. 代码分层与依赖方向

包（workspace：`packages/*`、`apps/*`）：

| 包                   | 角色                                               | 允许的跨包入口（`scripts/ci-arch.mts` 的 `allowedRows`·与《架构设计计划》§五 一字不差） |
| :------------------- | :------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| `packages/contracts` | 契约单一事实：端点、切片、数据件形状、枚举         | `@contracts`                                                                            |
| `packages/runtime`   | 读盘／领域计划／装配（无 HTTP、无 DOM）            | `@contracts` `@runtime`                                                                 |
| `packages/server`    | HTTP 路由、守卫、静态托管、功能域 register         | `@contracts` `@runtime` `@server`                                                       |
| `packages/ui`        | 页面（原生 H5·无框架·自带 React shim）             | `@contracts` `@ui`                                                                      |
| `apps/platform`      | 服务入口壳                                         | 四个包入口                                                                              |
| `apps/plugin`        | DSH 插件两份                                       | 只 `@contracts`                                                                         |
| `scripts/*.mts`      | 开发侧工具（出码、闸门、迁移、发布）不参与出码产物 | 四个包入口                                                                              |

`runtime` 内部四层方向（同一道闸门判红）：`core` 谁都不引；`domain` 只引 `core`；`data` 引 `core/domain/infra`；`infra` 只引 `core`。

反膨胀口径：单文件软 400／硬 600 行（`.css` 软 600／硬 900）；第三方 import 必须在对应包 `package.json` 的 `dependencies` 里声明（精确版本、不用 `^`／`~`），闸门按「已声明即放行」判。当前 warn 7 条构成见 `任务计划.md` §2。

---

## 3. 契约与数据

- **端点 53 条**（复测：`grep -ho "route: '/api/[^']*'," packages/contracts/src/api*Rows.ts | wc -l`）。契约在 `packages/contracts/src/api*.ts`，服务端每个端点必须有处理器登记（`checkContractHandlers`）。
- **切片 17 个 sliceKey**（`packages/contracts/src/slices.ts`：project／books／chapters／chapterstatus／skeleton／beats／prose／check／flow／state／notes／sessions／sessreq／assets／foreshadow／prefs／library）。页面只经 `store.load` 取切片，不自己拼读盘。
- **对照件 171 份**（`schemas/`·`npm run ci:schemas` 对平；跑法见仓根 `AGENTS.md`：要把临时目录指到仓内）。
- **写回守卫**：每笔写回带 `rev`＝载入时拿到的实体指纹；不符回 409 并把现值回给页面，页面弹冲突条＋「仍要强写」（`force`）。改正文会顺带抹掉该段判定（`planProseWrite` 的 `reviewCleared`）。
- **留痕**：写回口每一笔尝试落 `<数据家>/tmp/事件/写回.jsonl`；投递落 `可视化/事件/投递.jsonl`（页面侧）。界面报错必须显性，禁静默。
- **流程件模型**：每章一份 `章节创作/第N章流程.json`（十三歩 × 事务 × 落档清单）；真源＝`templates/流程模板.json`（`schemaVersion` 5），建书建章按它种；步序改了跑 `scripts/migrate-flow-steps.mts`（按步名与事务标题对齐·可反复跑·旧件归档 `tmp/备份/流程重种/`）。

---

## 4. 页面壳与面板

- **面板登记表是唯一登记处**：`packages/ui/src/register.ts`（加一屏只在这里加一行）。当前 12 个已登记、3 个 `hideFromNav`（`prose`／`beats`／`sessions`），顶栏可见 9 个。顶栏导航由这张表生成。
- **面板之间不得互相 import**，跨面板只走切片与事件（`checkPanelRegistrations` 判红）；`unmount()` 必须注销自己的订阅与定时器。
- **台面四面**＝工作台一屏内切（深链 `?w=desk&face=flow|skel|beat|prose`）；`?c=<章名>` 定章。骨架面只有一页（选定之前是评审页、选定之后是那份的详情页），不再有子视图深链。
- **认章分工**：`PanelModule.chapterLocal` 为真的屏（工作台·剧情·正文·批注·阅读）自己订阅 `chapter.onChanged` 就地重取，壳不拆屏（拆屏会空一帧＝换章闪）。
- **样式**：`packages/ui/src/styles/` 27 件按 `scripts/styleOrder.mts` 拼成一份 `dist/app/ui.css`（出码与闸门共用这一张顺序表）。其中 `legacy-*`／`shell-legacy-*` 五件是逐字节移植件，不改一个字节。
- **字号作用域（E 案）**：顶栏字号档只设一个乘子 `--fsstep`；`data-fs-scope="content"` 决定谁跟——壳装配给每屏内容根 `#body` 挂、文档抽屉 `#det` 挂，外壳（顶栏／左栏／章条／右栏／屏头）不挂；标尺在每个作用域边界重算（不叠乘）。机制与闸门见 `docs/font-scale-plan.md`。

---

## 5. 出码与发布

**七条流水线**（`scripts/build.mts`·先全出到 `dist.tmp/`，七条都成才整片换 `dist/`）：

1. `dist/vendor/contracts.js`——契约连 zod 打成单件（浏览器用·importmap 指它）。
2. `dist/app/`——页面按切片分包（ESM·browser）。
3. `dist/server.mjs`——服务端＋`runtime` 打成单文件 ESM（`node:*` external·`target: node22`）。
4. `apps/plugin/index.js`（宿主半·**ESM**·platform node）与 `apps/plugin/client.js`（浏览器半·**IIFE／classic script**·platform browser）。两份落包目录里、不进版本库。
5. `dist/tools/`——书侧 StoryGraph CLI 命令壳＋引擎单件（471 KB 自包含·建书与启动时注入 `<书目录>/tools/`）。
6. `dist/init-home.mjs`——发布首启初始化（自包含·直连 contracts·外部设备没 esbuild 也能跑）。
7. 静态拷贝：`index.html` 与 CSS 原样拷（CSS 按 `styleOrder.mts` 拼）。

**发布包**（`npm run release` → `release/dsh-novel-creator-0.1.0-alpha1.tgz`·方案＝`docs/release-package-plan.md`）：

```
dsh-novel-creator/
  package.json  发布 manifest（name＝装载名·private:true·files/exports/dsh 字段）
  cordis.patch.yml
  index.js / client.js
  platform/  package.json(name=novel-platform) + dist/ + init-home.mjs
  templates/ 流程模板·AGENTS·创作产物契约·故事图谱使用方法·skills
  README.md
```

服务端从 `platform/dist/server.mjs` 起时的回找链现成：`findUiDist` 认 `dist/index.html`；`findPlatformRoot`／`readPlatformVersion` 认 `platform/package.json`。

---

## 6. 平台服务的运行环境

| 项       | 现状                                                                                                                                                                                             |
| :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 运行时   | Node ≥ 22（`engines`）；产物除 `node:*` 外零依赖（zod 已打进 vendor）                                                                                                                            |
| 启动     | `node dist/server.mjs --project <登记件住处> --port <端口>`（默认 8766·`--host` 决定同源名单与 CSP）                                                                                             |
| 绑定     | 默认只 `127.0.0.1`（远程开 DSH 网页版时嵌页连不上·alpha 不处理）                                                                                                                                 |
| 同源守卫 | `allowedOrigins` 在**启动时**由 `--host`／`--port` 现算，不从请求头推（`packages/server/src/context.ts`·`http/guards.ts`）；不在名单里的写回直接拒——这就是插件不能直发平台、只能请页面代发的原因 |
| CSP      | `frame-ancestors` 默认只放本机各端口；`DSH_PLOTFLOW_FRAME_ANCESTORS` 可放宽                                                                                                                      |
| 缓存     | 页面与静态件一律 `no-store`（数据件是工作现场·不留中间态）；ETag／304 只给非页面资源                                                                                                             |
| 静态出口 | 白名单：只发 `index.html`／`app/**`／`vendor/**` 与 8 个扩展名（`server.mjs` 与 map 实测 404）                                                                                                   |
| 资源戳   | 壳页引资源带 `?v=<出码时刻 base36>`，`app/*` 与 importmap 里 `vendor/contracts.js` 同戳                                                                                                          |
| 重启口径 | 编译期常量（`stepNames` 兜底名单、`flowSeedValue` 的 `schemaVersion`）在 `dist/server.mjs` 里——改这些要重启进程；页面侧与「现读盘的模板件」刷新即生效                                            |

---

## 7. DSH 客户端插件运行环境（插件与服务端都要照这一节适配）

**宿主形态**：DSH 是 Cordis 系宿主，插件＝profile 里的一个 bundle。装载三件套：

1. `~/.dsh/profiles/web/package.json` 的 `dependencies` 里有这个包（开发态用 `link:`，发布态 `pnpm add <tgz>`）。
2. 同文件 `dsh.profile.bundles` 数组里有装载名 `"dsh-novel-creator"`。
3. 包 `package.json` 的 **`name` 必须等于装载名**——宿主的 client-modules 从解析到的文件往上找包根，只认 `name` 与装载名一致的那一份 manifest（不一致＝当这包没有浏览器半，标签整个出不来）。

**manifest 字段**（`apps/plugin/package.json`）：

```json
"main": "./index.js",
"exports": { ".": "./index.js", "./client": "./client.js", "./package.json": "./package.json", "./cordis.patch.yml": "./cordis.patch.yml" },
"files": ["package.json","cordis.patch.yml","index.js","client.js"],
"dsh": { "bundle": { "patch": "./cordis.patch.yml" }, "client": { "platform": "web", "immediately": true, "inject": [] } }
```

**两份产物的装载契约**：

- 宿主半：ESM·`platform: node`·`target node22`·`node:*` external。导出 `name`／`inject: []`，随 dsh 启动执行。职责只有拉服务：探 `/api/health` → 没人应答就 `spawn node <出码目录>/dist/server.mjs --project <登记件住处> --port 8766`；挂在**宿主进程退出**上收子进程（不是 cordis effect）；子进程意外退出按 60 秒一次、最多补两次；另有 45 秒心跳探端口（端口被抢／外部杀掉也能补，上限 40 次）。
- 浏览器半：**IIFE／classic script**，宿主经 `window.__ModuleLoader__.load({id, factory})` 装载；React 与 react-dom 从宿主的 `require` 拿（本包不带 react 依赖），因此源码里不能出现 ESM 运行期语义。
- 两份都必须落在**包目录内**：Node 不许 `main`／`exports` 指到包外（`../../dist/...` 直接 `ERR_INVALID_PACKAGE_TARGET`）。所以 link 给宿主前必须先 `npm run build`。

**宿主槽位（本插件只用一条）**：`conversation.view`＝会话区标签「小说创作平台」（内嵌平台页）。`conversation.input.dock` 与 `conversation.input.left` 归独立插件 **`dsh-session-comment`**（划选批注、待带入 dock、批注栏、落点叠加层、协议块折叠、发送位）——两仓分工见 `任务计划.md` §2「插件分工」。

**页面 ↔ 插件协议**（`packages/ui/src/shell/embed.ts`·两侧只走 `postMessage`）：

- URL 认 `?embed=1` 与 `?parent=<编码后的父源>`；只向那一个父源发，`ev.origin !== parent` 一律拒；消息体带 `src:'plotflow'`（插件侧源名 `dsh-novel-creator`）。
- 页面收：`flow:hello`／`flow:key`／`flow:sessions`／`flow:sessions:done`／`flow:locate`／`flow:ask:sent`／`flow:ask:fail`／`flow:reply`／`flow:reply:end`／`flow:live`（接收方现场状态·插件 v3.2 起）／`flow:api`。
- 页面发：`flow:ready`／`flow:ask`（右栏「交给 AI」点名投给绑定会话·带 refs＋那句话）／`flow:sessions:sync`。
- **`flow:api`＝插件要读要写的东西交给页面代发**（`shell/embedProxy.ts` 一张认得的键表）：插件在宿主页里直发平台属跨站，会被同源守卫拒；锁（`rev`／行上 `h`）由页面现取，插件不带。
- 投递只走**能唤醒会话**的两条路（网关 RPC 或装载会话后用它的 `prompt`）；界面那条 `conversation.send` 只把消息塞收件箱，冷会话永远不动——取不到面就如实报错，不改道。
- 页面地址存浏览器 localStorage 键 `dsh-novel-creator:base`，嵌页右上角「重连」可改。

**环境变量（写给 dsh web 进程·全可选）**：

| 变量                           | 作用                                               |
| :----------------------------- | :------------------------------------------------- |
| `DSH_PLOTFLOW_DIR`             | 登记件住处（默认数据家；开发仓 link 态自动认仓根） |
| `DSH_PLOTFLOW_PORT`            | 换端口（默认 8766）                                |
| `DSH_PLOTFLOW_PLATFORM`        | 换出码目录（默认包内 `platform/`）                 |
| `DSH_PLOTFLOW_NO_AUTOSTART=1`  | 不自动拉起服务                                     |
| `DSH_PLOTFLOW_FRAME_ANCESTORS` | 放宽嵌页 CSP 源                                    |

**日志与留痕位置**（都不落安装目录·升级会抹）：`<登记件住处>/tmp/插件宿主半.log`、`<...>/tmp/可视化服务.log`、`<...>/tmp/事件/写回.jsonl`。

**首启**：哪都没有登记件 → 宿主半在数据家跑包内 `init-home.mjs` 生成 `平台登记.json`（书目从空开始·`flowTemplate` 指**包内** `templates/流程模板.json`）→ 再起服务。

---

## 8. 换宿主版本时要复查的适配点

1. `__ModuleLoader__.load({id, factory})` 的形状与 `require` 能拿到哪些模块（React／react-dom 版本·本包的 React shim 在 `apps/plugin/src/react.ts`）。
2. 槽位服务（`SlotsService`）的注册／卸载签名——卸载必须把监听、定时器、代发等待全拆干净。
3. 会话面获取：网关 RPC 与 `usingSession`／`retainSession` 的可用性（投递只认这两条）。
4. `conversation.view` 槽是否仍支持内嵌外部源（决定 CSP `frame-ancestors` 与「只绑 127.0.0.1」这条局限）。
5. profile 的 `dsh.profile.bundles` 与 `dsh.bundle.patch` 装载口径是否仍照 `cordis.patch.yml` 的 `insert` 形态。
6. 服务端同源名单：宿主页面所在源必须在 `allowedOrigins` 里（否则 `flow:api` 代发之外的一切写回都会被拒）。
7. Node 版本（宿主与平台服务都要 ≥22）与 `target: node22` 出码。

---

## 9. 〔待裁定〕与已知不一致

- **`scripts/build.mts` 头注释与实际不符**：写着插件两份「都走 ESM」，实际浏览器半是 `format: 'iife'`（`pluginClientOptions`·`client.ts` 的注释是对的）。改注释即可，属文档级修正。〔待裁定要不要顺手改〕
- 顶栏「梗概字号」那档（`--detsyn`）在新形态里没有落点，暂不接。
- 远程访问形态（服务只绑 127.0.0.1）与跨平台（只 Windows 实测）在 alpha 不处理，记录在 `apps/plugin/README.md` §alpha 已知局限。
- `dsh-session-comment` 不在本仓、另起任务；它依赖的宿主槽位与本协议无关。
- 台账 §2 的几项实测数字（HEAD、源文件 332、端点 53、面板 12）是 2026-11-24 取盘，现已漂移（源文件 348·样式件 27 件），按台账规矩下次复测时刷。
