/** 插件侧半的入口（P5＝插件 TS 化时填实现）。`package.json` 的 `main`／`exports` 指向本文件，
 *  所以这里先落一个真空导出，不让包壳指向不存在的文件（D-20）。
 *  使用时机：P5 把旧仓 `插件/dsh-novel-creator/client.js`（会话区「剧情流向」标签＋划选批注·
 *  上报会话清单 `POST /api/sessions`）迁成这里的 TS 实现。本期没有任何东西 import 它。 */
export const pluginEntry = 'apps/plugin';
