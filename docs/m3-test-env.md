# M3 实测环境：隔离的 DSH 实例

> 目的：在**不碰负责人正在用的 3080 那套环境**的前提下，把平台页嵌进 DSH 会话标签里跑 M3 那六条判据。
> 这份文件只写现状与操作，不写变更理由（那归 git）。

## 隔离到哪几样

| 东西         | 正式环境                                         | 隔离环境                                         |
| :----------- | :----------------------------------------------- | :----------------------------------------------- |
| DSH 主页目录 | `~/.dsh`                                         | `~/.dsh-m3/`                                     |
| profile      | `~/.dsh/profiles/web`                            | `~/.dsh-m3/profiles/web`（从随附模板全新起一份） |
| 端口         | 3080                                             | **3081**                                         |
| 平台服务     | 8766（主仓）                                     | **8767**（`novel-platform-arch` 架构分支）       |
| 插件产物     | `D:/Work/Git/novel-platform/apps/plugin`（主仓） | 同左（只读引用，不改）                           |

两套环境各有各的 `DSH_HOME`，会话、插件设置、localStorage（按 origin 分）都分开。

## 起隔离实例

```bash
DSH_HOME=~/.dsh-m3 dsh --profile web --from-default-profile web --port 3081 --no-open
```

`--from-default-profile web` 用随附模板重建一份干净 profile（不带正式环境那 60 多个插件）。
隔离环境里只装本仓的插件：

```bash
DSH_HOME=~/.dsh-m3 dsh plugin --profile web add D:/Work/Git/novel-platform-arch/apps/plugin
```

## 让插件把页面指到 8767

插件默认落 `http://127.0.0.1:8766/desk`（`apps/plugin/src/protocol.ts` 的 `defaultBase`）。
隔离环境里改这一条有两个办法，取其一：

1. **改插件产物**（不动源码）：`apps/plugin/client.js` 里把 `8766` 替成 `8767`。
2. **走页面上的设置**：插件会话区那一条有地址输入框，值存 `localStorage['dsh-novel-creator:base']`。
   隔离环境是新的 origin，起手就是默认值，第一次要在界面上填一次。

## 跑哪几条判据

| 判据                                  | 怎么量                                                                       | 谁跑             |
| :------------------------------------ | :--------------------------------------------------------------------------- | :--------------- |
| iframe 握手（`flow:ready` 双向通）    | 隔离实例里开会话 → 打开「小说创作平台」标签 → 页面里 `window.__EMBED__` 读数 | 我（无头浏览器） |
| `flow:api` 代发                       | 页面上点一次写回（如翻伏笔状态）→ 看回执与盘上件                             | 我               |
| 5 档字号全区生效且外壳不动            | 顶栏 A＋/A− 逐档量外壳与内容区字号                                           | 我               |
| 抽屉嵌套不叠乘                        | 连开两层抽屉量 `--fs-scale` 计算值                                           | 我               |
| `Popover + Anchor` 在 iframe 边缘翻转 | 贴着右缘开浮层量 rect 是否翻到内侧                                           | 我               |
| 拖拽跟手                              | 拖右栏／抽屉握把，量位移与指针位移之差                                       | 我               |

## 已知前提

- 平台服务必须先起在 8767（`node dist/server.mjs`，工作目录 `D:/Work/Git/novel-platform-arch`）。
- 隔离环境首次启动会写 `~/.dsh-m3/`，那份目录不进版本库（本文件也不引用它的绝对路径之外的东西）。
- 隔离实例只用 3081，**不要**把它指到 3080 那套的 profile 目录。
