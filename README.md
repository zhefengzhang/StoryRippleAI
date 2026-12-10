# StoryRippleAI 书沁AI小说创作插件

小说创作平台：一个跑在本机的长篇小说创作工作台（目前产品形态 DeepSeek Harness 第三方插件）。

小说创作者可在同一套界面里走完「世界观 → 骨架 → 正文 → 验收 → 入档 → 剧情」的整条流程，
AI 会话与创作事实分开放：平台管数据件与判定，AI 会话只管生成内容，写回一律带指纹与备份。

## 创作插件预览

### 工作台 · 创作流程

一章一条线索，按十一歩推进；章轨上每一枚点标出这一章走到哪一步，未完成的事务如实标「未做」。

![工作台创作流程](docs/preview/01-workbench-flow.webp)

### 工作台 · 正文

正文面按段排布，每段带独立验收状态；划词即起批注，右侧 AI 会话按批注定点改稿。

![工作台正文与批注](docs/preview/02-workbench-prose.webp)

### 改稿抽屉 · 词级 diff

就地改稿，左框写、右侧实时给词级 diff：删段标红、增段绿底，改动一眼可辨。

![改稿抽屉词级 diff](docs/preview/03-edit-diff.webp)

### 阅读屏 · 排版可调

只读正文的阅读屏，字号、行距、每行字数、字体、首行缩进与配色都在「Aa」里调，与写作面互不干扰。

![阅读屏排版](docs/preview/04-read-typeset.webp)

### 故事图谱 · 实体邻域

人物、组织、场景、道具与伏笔连成一张图，按名字/别名检索、按章看邻域，写新章前先查前文事实。

![故事图谱](docs/preview/05-story-graph.webp)

### 创作事实 · 偏好

负责人的口味与判定单独成档，建书时注入通用偏好模板，题材专属部分由作者按书增补。

![创作事实偏好](docs/preview/06-prefs.webp)

### 有效性佐证 · AI 痕迹检测

用本平台写出的章节段落，在第三方检测平台上「人工特征占比 100%」——语言表达、思维逻辑与细节把握都符合人类创作习惯。这是本平台写作效果的直接数据，而非主观描述。

![AI 痕迹检测结果](docs/preview/07-ai-detection.webp)

## 装

两种方式，选一种。

### 一、双击安装（推荐·Windows / macOS）

到 [Releases](https://github.com/zhefengzhang/StoryRippleAI/releases) 下这四个文件，放同一个文件夹：

```text
install-windows.bat      Windows 双击
install-macos.command    macOS 双击
INSTALL.txt              安装说明
dsh-novel-creator-*.tgz  插件包
```

双击对应系统的脚本。它会自检插件包、`dsh` 命令与 DSH 版本（要求 >= 0.2.0-rc.1），
不对就停下来告诉你原因。

### 二、命令行

```bash
# 装（tgz 可从 Releases 下，或 clone 后取 release/ 里那份）
dsh plugin --profile web add /path/to/dsh-novel-creator-0.2.0-rc2.tgz
# 重启 dsh web
```

`dsh plugin add` 会自动把这个插件登记进该 profile 的 `bundles`，不用手改 `package.json`。

### 装完之后

首次启动会在 `~/.dsh/novel-platform/` 建数据根目录并拉起本地服务（默认 `127.0.0.1:8766`），
dsh 前端会话区出现「小说创作平台」标签即表示装成。

包内 `README.md` 讲环境变量、升级与卸载；创作流程怎么走，装好后在页面里。

## 本仓库结构

| 目录                 | 是什么                                               |
| :------------------- | :--------------------------------------------------- |
| `packages/contracts` | 契约与端点表（唯一事实源；`schemas/` 由它生成）      |
| `packages/runtime`   | 纯函数层：数据件读写、规划器、指纹、StoryGraph       |
| `packages/server`    | HTTP 服务与各功能域                                  |
| `packages/ui`        | 前端（样式全 TS 化，vanilla-extract）                |
| `apps/plugin`        | DSH 插件两半：宿主半（拉服务）与浏览器半（注册标签） |
| `templates/`         | 建书时注入书目录的创作侧文档与技能                   |
| `docs/preview/`      | 上面那七张预览图                                     |

## 开发

```bash
npm install
npm run build        # 七条出码流水线
npm run ci           # eslint / prettier / tsc / build / arch / schemas
npm run verify       # 提交前快路（按改动面选跑）
npm run release      # 出发布包 tgz（dsh 插件）
```

## 分支

- `master`＝当前主线（新架构）
- `legacy-v0.1.0`＝旧架构，只作历史参考

## 许可证

[Apache License 2.0](LICENSE)（Copyright 2026 zhefengzhang）
