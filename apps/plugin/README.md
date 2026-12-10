# dsh-novel-creator — 小说创作平台（DSH 第三方插件·发布包）

版本 `0.2.0-rc2`·开源插件（tgz 直装·不发 npm、不上 dshmarket）。

这一份只讲装、升级、卸与环境变量；建书之后那一套创作流程在页面上走（顶栏「工作台」→「＋ 新章」）。

这一份是小说创作平台的**会话侧插件**：宿主半随 dsh 启动自动拉起平台本地服务（默认 `127.0.0.1:8766`），
浏览器半在会话区注册标签「小说创作平台」（内嵌平台页面）。平台服务是包内自带的出码单件（`platform/dist/server.mjs`·
除 Node 外无依赖），不需要平台仓、不需要 `npm install`。

**数据家＝`~/.dsh/novel-platform/`**：`平台登记.json` 与平台账（`tmp/平台数据·事件·备份`）都在这下面。
插件安装目录（node_modules）会被升级抹掉——数据不放那里，升级包不动数据。

## 安装（目标设备）

前提：设备上已装 DSH web（宿主 Node ≥ 22），跑过一次（有 `~/.dsh/profiles/web`）。

1. 取包：到 [Releases](https://github.com/zhefengzhang/StoryRippleAI/releases) 下 `dsh-novel-creator-0.2.0-rc2.tgz`（仓里 `release/` 目录也有同一份）。
2. 装进 profile（两条路任选）：
    - 官方 CLI（推荐）：`dsh plugin --profile web add <tgz 路径>`
      —— 它会自动把这个插件登记进该 profile 的 `bundles`，不用手改 `package.json`。
    - 手动：`cd ~/.dsh/profiles/web` → `pnpm add <tgz 路径>` → 打开该目录 `package.json`，
      在 `dsh.profile.bundles` 数组里加一行 `"dsh-novel-creator"`（已有就不加）
3. 重启 dsh web。**首启**插件会自动在数据家生成 `平台登记.json`（书目从空开始）并拉起服务；
   会话区出现标签「小说创作平台」即装成。
4. 标签里点「新建作品」建书（可指定书目录在本机哪里），之后十一歩创作流程都在页面上走。

## 环境变量（都可选·写给 dsh web 进程）

| 变量                           | 作用                                                   |
| :----------------------------- | :----------------------------------------------------- |
| `DSH_PLOTFLOW_DIR`             | 换登记件住处（默认：数据家；开发仓 link 态自动认仓根） |
| `DSH_PLOTFLOW_PORT`            | 换端口（默认 8766；被别的服务占了换这里）              |
| `DSH_PLOTFLOW_PLATFORM`        | 换出码目录（默认：包内 `platform/`）                   |
| `DSH_PLOTFLOW_NO_AUTOSTART=1`  | 不自动拉起服务（自己起时用）                           |
| `DSH_PLOTFLOW_FRAME_ANCESTORS` | 放宽嵌页 CSP 源（默认只放本机各端口）                  |

排障：宿主半每一步都往数据家 `tmp/插件宿主半.log` 追一行；服务日志在数据家 `tmp/可视化服务.log`。

## 升级 / 卸载

- 升级：新 tgz 重跑上面第 2 步（数据家不动）；重启即换新版。
- 卸载：`dsh plugin --profile web remove dsh-novel-creator`（或手动：bundles 摘行＋`pnpm remove dsh-novel-creator`）＋重启。
  创作数据要留就先备份数据家与书目录；要清干净就删 `~/.dsh/novel-platform/`。

## 0.2.0-rc2 已知局限

- 服务只绑 `127.0.0.1`：从别的机器远程开 DSH 网页版时，嵌页连的是**浏览器那台机**的 `127.0.0.1:8766`——连不上。
  可在标签右上角「重连」改成服务所在机的地址（需自行放宽 `--host` 与 `frame-ancestors`·alpha 未做默认支持）。
- 只在 Windows 实测过；macOS / Linux 待自测设备验证。
- 会话里划选起批注那套（`dsh-session-comment`）不在本包，另起任务；平台页面内的批注屏不受影响。

## 许可证

Apache License 2.0·全文见包根 `LICENSE`。
