/** `runtime/data` 的具名入口：仓储与读器（按登记选载体）＋登记索引；切片缓存与变更流在这一层长出（P3）。
 *  限制：这里只调 `domain` 的规则与用例，不写复杂业务规则（§六）；可用 `node:fs`，但只有服务端与 CLI 引得到这一层。 */
export * from './registry';
export * from './jsonStore';
export * from './assetIndex';
export * from './bookIndex';
export * from './watcher';
export * from './mdIndex';
export * from './storyGraphIndex';
export * from './graphChapterDocs';
