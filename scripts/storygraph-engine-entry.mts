/** 书侧 StoryGraph CLI 的引擎入口（出码第六条流水线：`dist/tools/storygraph-engine.mjs`·建书时随命令壳一起注入书目录）。
 *  使用时机：`scripts/build.mts` 的 `bookCliOptions` 拿它当入口；`tools/storygraph.mjs` 在书目录里跑时 import 这份产物。
 *  口径：**只出这四个具名导出**——命令壳用得到的全部就是它们，`export *` 会把整个 `runtime`（连同写盘管道、
 *        扫盘 watcher、写回留痕）一起带进来，白白多一百多 KB，也让「CLI 只读」这条边界说不清。
 *        与 `GET /api/graph` 打的是同一份实现（`queryGraph`／`buildGraph`），不另写第二份读盘逻辑。
 *  限制：这份产物必须自包含（`node:*` 之外无外部依赖）——书目录里没有 `node_modules`，
 *        也不能回头读平台仓，否则 AI 创作会话只被允许访问本书目录时就跑不起来。 */
export { applyCurrentBook, loadStoryGraphInputs, openProject, queryGraph } from '@runtime';
