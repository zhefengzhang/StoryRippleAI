# AGENTS.md：novel-platform 平台仓记忆锚点

> 用途：在**平台仓**里干活的会话开局先读这一份。这里只放平台仓自己的操作记忆（命令怎么跑、哪些坑踩过）。
> 建书时注入给每本书的那一份是 `templates/AGENTS.md`（创作侧的口径与文件地图）——两份各管各的，不要互相抄。
> 硬约束、现状实测、待做台账在 `任务计划.md`；怎么派单在 `派单手册.md`。

## 命令记忆

- **`npm run ci:schemas`（也就是 `npm run ci` 的最后一道）要把临时目录指到仓内再跑**。它先用 esbuild 出一份契约单件、再拿它跟 `schemas/` 对照件比，默认落点＝系统临时目录（`%TEMP%`）；在受限沙箱里那儿写不进去，报的是
  `Failed to write to output file: …\novel-contracts-XXXX\contracts.mjs: Access is denied.`
  ——**那是沙箱拦写，不是契约对不上**，别去改契约或对照件。跑法：

    ```bash
    TMP=./tmp/citmp TMPDIR=./tmp/citmp TEMP=./tmp/citmp npm run ci:schemas
    ```

    过的时候读数是 `ci:schemas 对平通过：<N> 份对照件与契约一致`（N 随端点与 schema 增减·2026-12 现值 171）。

- **改到编译期常量要重启服务**：`packages/contracts/src/flow.ts` 的 `stepNames` 兜底名单、`planBookCreate.ts` 里 `flowSeedValue` 的 `schemaVersion` 这类都编进 `dist/server.mjs`。页面侧（`dist/app/`）与「现读盘的模板件」（`templates/流程模板.json`）刷新即生效，不用重启。
