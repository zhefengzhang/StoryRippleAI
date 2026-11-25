/** 契约层出口（最内层·环境无关·无 I/O·无框架）：实体身份、数据件形状、切片与数据件登记、端点契约表。
 *  使用时机：服务端校验入参与出参并按表注册路由；页面解析响应（`requestApi` 由本表推导类型）；
 *            离线脚本读同一份数据件；`schemas/` 由本层的 schema 生成。
 *  限制：本层不得出现业务规则与任何 I/O，也不得出现 `node:` 前缀的 import（`ci:arch` 判）；
 *        形状 schema 不内嵌 transform——`z.toJSONSchema()` 把 transform 判为不可表示类型（§8.3）；
 *        品牌类型只由出口函数颁发，别处不得用 `as` 造品牌；一层一个具名入口，不用 `index.ts`（§7.4）。 */
export * from './ids';
export * from './slices';
export * from './sliceTypes';
export * from './events';
export * from './review';
export * from './prose';
export * from './design';
export * from './notes';
export * from './flow';
export * from './stateFile';
export * from './skeletonFile';
export * from './sessionsFile';
export * from './delivlog';
export * from './prefsFile';
export * from './booksFile';
export * from './sessreqFile';
export * from './assetFile';
export * from './docBlocks';
export * from './assetJson';
export * from './storyGraph';
export * from './factSections';
export * from './assetCreate';
export * from './assetRetype';
export * from './factDocWrite';
export * from './libraryJson';
export * from './foreshadowFile';
export * from './skills';
export * from './libraryFile';
export * from './factsWrites';
export * from './project';
export * from './apiViews';
export * from './chapterStatus';
export * from './api';
export * from './catalog';
