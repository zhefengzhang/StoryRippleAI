# 发布打包计划（外部设备·第三方插件）

> 负责人 2026-12 裁定：数据家＝`~/.dsh/novel-platform/`；通道＝**发布包随仓托管**（tgz 放仓内 `release/`·`git clone` 或页面直接下；不发 npm、不上 dshmarket）；包内**不放说明文档**（说明留在仓里 `docs/发布包使用说明.md`）；`dsh-session-comment` 另起任务（不在本计划内）；版本＝`0.2.0-rc1`。

## 1. 发布包布局

`npm run release` 组装 `release/dsh-novel-creator/` 并 `npm pack` 出 `release/dsh-novel-creator-0.2.0-rc1.tgz`。**这个 tgz 入仓**（`.gitignore` 只放 `release/*.tgz` 进·组装目录仍忽略）——包随仓托管，`git clone` 就能拿到。装进外部设备的 profile（`~/.dsh/profiles/web/node_modules/dsh-novel-creator/`）后长这样：

```
dsh-novel-creator/
  package.json        发布 manifest（name＝装载名·version 0.2.0-rc1·files/exports/dsh 字段）
  cordis.patch.yml    补丁行照旧（insert id novel-creator）
  index.js            宿主半（出码产物）
  client.js           浏览器半（出码产物）
  platform/
    package.json      {"name":"novel-platform","version":"0.2.0-rc1"}（服务端版本与仓根回认的落点）
    dist/             出码物整拷：server.mjs·index.html·app/·vendor/·tools/
    init-home.mjs     首启初始化（第七条出码流水线·自包含·直连 contracts）
  templates/          流程模板·AGENTS·契约·图谱用法·skills（登记 flowTemplate 指这里）
  README.md           内部自测的安装／卸载／环境变量
```

服务端从 `platform/dist/server.mjs` 跑时现成的回找链不用改：`findUiDist` 认 `dist/index.html`；`findPlatformRoot`／`readPlatformVersion` 认 `platform/package.json`（name＝`novel-platform`）。

## 2. 宿主半解析规则（`apps/plugin/src/index.ts`）

- **平台出码目录 `platformDir()`**：`DSH_PLOTFLOW_PLATFORM` → 包内 `./platform`（有 `dist/server.mjs`）→ 开发仓根（本插件往上两级·link 开发态照旧）。写死的 `D:/Work/Git/novel-platform` 兜底删掉。
- **登记件所在 `projectDir()`**：`DSH_PLOTFLOW_DIR` → 开发仓根（有 `平台登记.json`）→ 数据家 `~/.dsh/novel-platform`（有 `平台登记.json`）→ 都没有＝首启：在数据家跑 `init-home.mjs` 生成登记件，再以数据家起服务。
- **留痕与日志**（`插件宿主半.log`／`可视化服务.log`）落**登记件住处的 `tmp/`**，不落安装目录（node_modules 升级即被抹）。

## 3. 数据家与首启初始化

- 数据家＝`<用户目录>/.dsh/novel-platform/`：`平台登记.json`＋`tmp/平台数据·事件·备份` 都在这下面（升级插件包不动数据）。
- 生成的登记件：平台账三行与 `events`／`backup` 按数据家绝对路径写（`init-project.mts --platform-home` 同一口径）；`flowTemplate` 指**包内** `templates/流程模板.json`（模板随包走·不埋数据家）——`renderProjectFile` 加 `templatesDir` 覆盖参数。
- 出码拆件：登记生成逻辑从 `scripts/init-project.mts` 拆到共用件 `scripts/projectInit.mts`；`init-project.mts`（开发 CLI·走 `loadContracts`）行为不变；新入口 `scripts/init-home.mts`（`--home <数据家> --templates <模板目录>`·直接 import `@contracts`）经第七条流水线打成自包含 `dist/init-home.mjs`（`node:*` 之外无依赖·外部设备没有 esbuild 也能跑）。
- 书目从空开始（`cur:''`·`books:[]`）——外部设备建书走页面「新建作品」（Q 段已可指定目录）。

## 4. 打包脚本（`scripts/release-package.mts`·`npm run release`）

1. 先查 `apps/plugin/{index,client}.js` 与 `dist/` 在位（不在＝提示先 `npm run build`）。
2. 组装 `release/dsh-novel-creator/`：插件两份＋cordis.patch.yml＋发布 manifest（版本单一来源＝`apps/plugin/package.json`）＋`platform/`（dist 整拷＋最小 package.json＋init-home.mjs）＋`templates/`＋README。
3. `npm pack` 出 tgz。发布 manifest 保持 `private:true`（防误发 npm）。tgz 留在 `release/` 并由 `.gitignore` 放行入仓。

## 5. 安装／卸载（口径写进包内 README）

- 装：tgz 拷到目标机 → 在 `~/.dsh/profiles/web` `pnpm add <tgz 路径>` → `dsh.profile.bundles` 加 `"dsh-novel-creator"` → 重启 dsh web。首启自动建数据家并拉起 8766；标签「小说创作平台」出现即成。
- 环境变量：`DSH_PLOTFLOW_DIR`（换登记件住处）／`DSH_PLOTFLOW_PORT`（换端口）／`DSH_PLOTFLOW_PLATFORM`（换出码目录）／`DSH_PLOTFLOW_NO_AUTOSTART=1`（不自动起）／`DSH_PLOTFLOW_FRAME_ANCESTORS`（放宽嵌页源）。
- 卸：bundles 摘行＋`pnpm remove dsh-novel-creator`＋按需删数据家（先备份 `tmp/备份`）。
- 已知局限（alpha 不处理·留记录）：服务只绑 127.0.0.1——远程浏览器开 DSH 网页版时嵌页连不上，可在客户端半右上角「重连」改地址；跨平台只按 Windows 实测过，macOS/Linux 待自测设备验证。

## 6. 验收

- 仓库闸门：`npm run ci` 退出码 0（`ci:arch` warn 不涨·`build.mts` 超软上限就把新流水线配置拆独立件·照 `bookCli.mts` 先例）。
- 出码：`npm run build` 七条全出（新增 `dist/init-home.mjs`）。
- 打包冒烟（`tmp/` 探针·不进版本库）：`npm run release` → `node release/.../platform/init-home.mjs --home tmp/release-home --templates release/.../templates` 出登记件 → `node release/.../platform/dist/server.mjs --project tmp/release-home --port 8799` 起服务 → `GET /api/health`／`GET /api/project` 回件正常。
- 真机（负责人判）：tgz 装到自测设备 → 首启 → 标签出现 → 建书 → 十一歩跑通 → 升级包不冲数据。

## 7. 范围外（各归各的任务）

- `dsh-session-comment` 插件的发布：另起任务（负责人 2026-12 定）。
- npm 发布与 dshmarket 收录：目前走 GitHub Releases 托管 tgz，npm／dshmarket 暂不上。
- 跨平台审计与远程访问形态：alpha 不挡·记录在 §5 局限。
