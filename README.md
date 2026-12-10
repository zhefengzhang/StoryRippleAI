# StoryRippleAI

小说创作平台：一个跑在本机的长篇小说创作工作台（DSH 第三方插件）。

作者在同一套界面里走完「世界观 → 骨架 → 正文 → 验收 → 入档 → 剧情」的整条流程，
AI 会话与创作事实分开放：平台管数据件与判定，会话只管生成，写回一律带指纹与备份。

## 装

发布包在仓里：`release/dsh-novel-creator-<版本>.tgz`

```bash
# 1. 取包（clone 后就在 release/ 目录，也可在 GitHub 页面直接下）
# 2. 装进 DSH profile
cd ~/.dsh/profiles/web
pnpm add /path/to/dsh-novel-creator-0.2.0-rc1.tgz
#    然后在同目录 package.json 的 dsh.profile.bundles 里加 "dsh-novel-creator"
# 3. 重启 dsh web
```

首启会在 `~/.dsh/novel-platform/` 建数据家并拉起本地服务（默认 `127.0.0.1:8766`），
会话区出现「小说创作平台」标签即装成。

包内 `README.md` 讲安装、环境变量、升级与卸载；创作流程怎么走，装好后在页面里。

## 仓结构

| 目录                 | 是什么                                               |
| :------------------- | :--------------------------------------------------- |
| `packages/contracts` | 契约与端点表（唯一事实源；`schemas/` 由它生成）      |
| `packages/runtime`   | 纯函数层：数据件读写、规划器、指纹、StoryGraph       |
| `packages/server`    | HTTP 服务与各功能域                                  |
| `packages/ui`        | 前端（样式全 TS 化，vanilla-extract）                |
| `apps/plugin`        | DSH 插件两半：宿主半（拉服务）与浏览器半（注册标签） |
| `templates/`         | 建书时注入书目录的创作侧文档与技能                   |
| `release/`           | 发布包 tgz（入仓；组装目录不入）                     |

## 开发

```bash
npm install
npm run build        # 七条出码流水线
npm run ci           # eslint / prettier / tsc / build / arch / schemas
npm run verify       # 提交前快路（按改动面选跑）
npm run release      # 出发布包 tgz
```

本地起服务（`--project` 必须是平台根，不是书目录）：

```bash
node dist/server.mjs --project "D:/Work/Git/StoryRippleAI" --port 8767 --ui-dist dist/app
```

工作约定、坑点与待做台账见 `AGENTS.md`、`交接-技术经验与坑点.md`、`任务计划.md`。

## 分支

- `master`＝当前主线（新架构）
- `legacy-v0.1.0`＝旧架构，只作历史参考
