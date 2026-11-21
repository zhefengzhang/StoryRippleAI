/** `runtime` 的唯一出口（§五：对外只暴露这一扇门）。
 *  使用时机：服务端与 CLI 只 import `@runtime`，不得伸手进 `@runtime/data/...` 这类内部路径（`ci:arch` 判红）。
 *  限制：门内四层的方向由 `ci:arch` 守（`data→domain/infra`、`domain→core`、`infra→core`、都→`contracts`）；
 *        服务端从这扇门只取三样：守卫要用的底座（指纹·日志·白名单）、用例、投影结果类型。
 *        一层一个具名入口，不用 `index.ts`（§7.4）。 */
export * from './core/core';
export * from './data/data';
export * from './domain/domain';
export * from './infra/infra';
